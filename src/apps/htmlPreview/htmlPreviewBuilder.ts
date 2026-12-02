import JSZip from 'jszip';
import { createAssetBridgeScript, createPreviewHydrationShell } from './assetBridge';
import {
  chooseDefaultEntrypoint,
  formatPreviewSize,
  MAX_ARCHIVE_ENTRIES,
  MAX_UNCOMPRESSED_SIZE_BYTES,
  MAX_ZIP_SIZE_BYTES,
  mimeTypeForPath,
  normalizeArchivePath,
  resolveArchivePagePath,
  resolveArchivePath,
  resolveSameOriginArchiveReference,
} from './htmlPreviewModel';

export interface ArchiveEntry {
  path: string;
  zipFile: JSZip.JSZipObject;
  size: number;
}

export interface PreviewArchive {
  name: string;
  entries: Map<string, ArchiveEntry>;
  htmlPaths: string[];
  totalSize: number;
}

export interface PreviewAssetBundle {
  nonce: string;
  assets: Array<[string, Blob]>;
}

function getUncompressedSize(file: JSZip.JSZipObject): number {
  const size = (file as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
  return typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : 0;
}

function isExternalReference(reference: string): boolean {
  return /^(?:[a-z][a-z\d+.-]*:|\/\/)/iu.test(reference.trim());
}

function getSuffix(reference: string): string {
  const suffixIndex = reference.search(/[?#]/u);
  return suffixIndex >= 0 ? reference.slice(suffixIndex) : '';
}

function getPreviewHostBasePath(pathname: string): string {
  if (pathname.endsWith('/')) return pathname;
  return pathname.slice(0, pathname.lastIndexOf('/') + 1) || '/';
}

function sameOriginArchiveReference(reference: string): string | null {
  if (typeof window === 'undefined') return null;
  return resolveSameOriginArchiveReference(reference, window.location.href);
}

function mapReference(
  reference: string,
  fromPath: string,
  rawUrls: Map<string, string>,
  cssUrlForPath: (path: string, ancestors?: Set<string>) => string | undefined,
  cssAncestors?: Set<string>,
): string | null {
  const trimmed = reference.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#') || isExternalReference(trimmed)) return trimmed;

  const path = resolveArchivePath(trimmed, fromPath);
  if (!path) return null;
  const url = /\.css$/iu.test(path) ? cssUrlForPath(path, cssAncestors) : rawUrls.get(path);
  return url ? `${url}${getSuffix(trimmed)}` : null;
}

function mapPageReference(
  reference: string,
  fromPath: string,
  availablePaths: ReadonlySet<string>,
  defaultEntryPath: string,
  pageUrls: ReadonlyMap<string, string>,
  rawUrls: Map<string, string>,
  cssUrlForPath: (path: string, ancestors?: Set<string>) => string | undefined,
): string | null {
  const trimmed = reference.trim();
  if (!trimmed) {
    const currentPageUrl = pageUrls.get(fromPath);
    return currentPageUrl ?? mapReference(reference, fromPath, rawUrls, cssUrlForPath);
  }
  if (trimmed.startsWith('#')) return trimmed;
  const sameOriginReference = sameOriginArchiveReference(trimmed);
  if (isExternalReference(trimmed) && sameOriginReference === null) return trimmed;
  const archiveReference = sameOriginReference ?? trimmed;

  const pagePath = resolveArchivePagePath(archiveReference, fromPath, availablePaths, defaultEntryPath);
  if (!pagePath) return null;
  const pageUrl = pageUrls.get(pagePath);
  if (pageUrl) return `${pageUrl}${getSuffix(archiveReference)}`;
  return mapReference(archiveReference, fromPath, rawUrls, cssUrlForPath);
}

function rewriteNavigationLiterals(source: string): string {
  const replaceTarget = (_match: string, _prefix: string, _quote: string, target: string) =>
    `window.__zipPreviewNavigate(${JSON.stringify(target)})`;
  let rewritten = source.replace(
    /(\b(?:(?:window|document)\s*\.\s*)?location\s*\.\s*href\s*=\s*)(["'`])([^"'`]+)\2/gu,
    replaceTarget,
  );
  rewritten = rewritten.replace(
    /(\b(?:(?:window|document)\s*\.\s*)?location\s*\.\s*(?:assign|replace)\s*\(\s*)(["'`])([^"'`]+)\2/gu,
    replaceTarget,
  );
  rewritten = rewritten.replace(
    /(\b(?:(?:window|document)\s*\.\s*)?location\s*=\s*)(["'`])([^"'`]+)\2/gu,
    replaceTarget,
  );
  return rewritten;
}

function rewriteCss(
  source: string,
  fromPath: string,
  rawUrls: Map<string, string>,
  cssUrlForPath: (path: string, ancestors?: Set<string>) => string | undefined,
  ancestors: Set<string>,
): string {
  const rewriteImport = (match: string, _quote: string, quotedPath: string, media: string) => {
    const url = mapReference(quotedPath, fromPath, rawUrls, cssUrlForPath, ancestors);
    return url ? `@import url("${url}")${media};` : match;
  };

  let result = source.replace(/@import\s+(?:url\(\s*)?(["'])([^"']+)\1\s*\)?([^;]*);/giu, rewriteImport);
  result = result.replace(/@import\s+url\(\s*([^'"\s)]+)\s*\)([^;]*);/giu, (match, urlPath: string, media: string) => {
    const url = mapReference(urlPath, fromPath, rawUrls, cssUrlForPath, ancestors);
    return url ? `@import url("${url}")${media};` : match;
  });
  return result.replace(/url\(\s*(?:(["'])(.*?)\1|([^)]*?))\s*\)/giu, (match, _quote: string, quoted: string, bare: string) => {
    const reference = (quoted ?? bare ?? '').trim();
    const url = mapReference(reference, fromPath, rawUrls, cssUrlForPath, ancestors);
    return url ? `url("${url}")` : match;
  });
}

function findModulePath(path: string, entries: Map<string, ArchiveEntry>): string | null {
  const candidates = /\.[a-z\d]+$/iu.test(path)
    ? [path]
    : [path, `${path}.js`, `${path}.mjs`, `${path}/index.js`, `${path}/index.mjs`];
  return candidates.find((candidate) => entries.has(candidate)) ?? null;
}

function buildCsp(allowNetwork: boolean): string {
  const network = allowNetwork ? ' https:' : '';
  return [
    "default-src 'none'",
    `script-src 'unsafe-inline' 'unsafe-eval' blob: data:${network}`,
    `style-src 'unsafe-inline' blob: data:${network}`,
    `img-src blob: data:${network}`,
    `media-src blob: data:${network}`,
    `font-src blob: data:${network}`,
    `connect-src blob: data:${network}`,
    `frame-src blob: data:${network}`,
    `worker-src blob: data:${network}`,
    `form-action 'self' blob: data:${network}`,
    "object-src 'none'",
    'base-uri blob:',
  ].join('; ');
}

export async function parseZipArchive(file: File): Promise<{ archive: PreviewArchive; defaultEntry: string }> {
  if (!/\.zip$/iu.test(file.name)) {
    throw new Error('Choose a .zip archive.');
  }
  if (file.size > MAX_ZIP_SIZE_BYTES) {
    throw new Error(`ZIP exceeds ${formatPreviewSize(MAX_ZIP_SIZE_BYTES)} limit.`);
  }

  const zip = await new JSZip().loadAsync(file);
  const allEntries = Object.values(zip.files).filter((zipFile) => !zipFile.dir);
  if (allEntries.length > MAX_ARCHIVE_ENTRIES) {
    throw new Error(`Archive exceeds ${MAX_ARCHIVE_ENTRIES.toLocaleString()} files.`);
  }

  const entries = new Map<string, ArchiveEntry>();
  let totalSize = 0;
  for (const zipFile of allEntries) {
    const path = normalizeArchivePath(zipFile.name);
    if (!path || entries.has(path)) continue;
    const size = getUncompressedSize(zipFile);
    totalSize += size;
    if (totalSize > MAX_UNCOMPRESSED_SIZE_BYTES) {
      throw new Error(`Extracted size exceeds ${formatPreviewSize(MAX_UNCOMPRESSED_SIZE_BYTES)}.`);
    }
    entries.set(path, { path, zipFile, size });
  }

  const htmlPaths = [...entries.keys()]
    .filter((path) => /\.html?$/iu.test(path))
    .sort((a, b) => a.localeCompare(b));
  if (htmlPaths.length === 0) {
    throw new Error('No HTML page found in ZIP.');
  }

  return {
    archive: { name: file.name, entries, htmlPaths, totalSize },
    defaultEntry: chooseDefaultEntrypoint(htmlPaths),
  };
}

export async function buildPreviewBundle(
  previewArchive: PreviewArchive,
  entryPath: string,
  allowNetwork: boolean,
  isCancelled: () => boolean,
): Promise<{ bundle: PreviewAssetBundle; document: string } | null> {
  const bundleNonce = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const assetBlobs = new Map<string, Blob>();
  let assetIndex = 0;
  const registerAsset = (blob: Blob): string => {
    const token = `zipasset://preview-${bundleNonce}/asset/${String(++assetIndex).padStart(8, '0')}/`;
    assetBlobs.set(token, blob);
    return token;
  };
  const rawUrls = new Map<string, string>();
  let actualSize = 0;
  for (const file of previewArchive.entries.values()) {
    const content = await file.zipFile.async('blob');
    if (isCancelled()) return null;
    actualSize += content.size;
    if (actualSize > MAX_UNCOMPRESSED_SIZE_BYTES) {
      throw new Error(`Extracted size exceeds ${formatPreviewSize(MAX_UNCOMPRESSED_SIZE_BYTES)}.`);
    }
    const typedContent = content.slice(0, content.size, mimeTypeForPath(file.path));
    rawUrls.set(file.path, registerAsset(typedContent));
  }

  const textSources = new Map<string, string>();
  for (const file of previewArchive.entries.values()) {
    if (!/\.(?:html?|css|m?js|cjs)$/iu.test(file.path)) continue;
    textSources.set(file.path, await file.zipFile.async('string'));
    if (isCancelled()) return null;
  }

  const processedCssUrls = new Map<string, string>();
  function cssUrlForPath(path: string, ancestors = new Set<string>()): string | undefined {
    const existing = processedCssUrls.get(path);
    if (existing) return existing;
    if (ancestors.has(path)) return rawUrls.get(path);
    const source = textSources.get(path);
    if (source === undefined) return undefined;

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(path);
    const css = rewriteCss(source, path, rawUrls, cssUrlForPath, nextAncestors);
    const url = registerAsset(new Blob([css], { type: 'text/css; charset=utf-8' }));
    processedCssUrls.set(path, url);
    return url;
  }

  const processedModuleUrls = new Map<string, string>();
  function rewriteModuleSource(source: string, fromPath: string, ancestors: Set<string>): string {
    const rewriteImport = (specifier: string): string => {
      if (isExternalReference(specifier) || !/^(?:\.\.?\/|\/)/u.test(specifier)) return specifier;
      const resolvedPath = resolveArchivePath(specifier, fromPath);
      if (!resolvedPath) return specifier;
      const targetPath = findModulePath(resolvedPath, previewArchive.entries);
      if (!targetPath) return specifier;
      if (/\.(?:m?js|cjs)$/iu.test(targetPath)) return moduleUrlForPath(targetPath, ancestors);
      return rawUrls.get(targetPath) ?? specifier;
    };

    let rewritten = source.replace(
      /(\b(?:import|export)\s+(?:[^'"]*?\s+from\s*)?)(["'])([^'"]+)\2/gu,
      (_match, before: string, quote: string, specifier: string) => `${before}${quote}${rewriteImport(specifier)}${quote}`,
    );
    rewritten = rewritten.replace(
      /(\bimport\s*\(\s*)(["'])([^'"]+)\2(\s*\))/gu,
      (_match, before: string, quote: string, specifier: string, after: string) => `${before}${quote}${rewriteImport(specifier)}${quote}${after}`,
    );
    return rewriteNavigationLiterals(rewritten);
  }

  function moduleUrlForPath(path: string, ancestors = new Set<string>()): string {
    const existing = processedModuleUrls.get(path);
    if (existing) return existing;
    if (ancestors.has(path)) return rawUrls.get(path) ?? '';
    const source = textSources.get(path);
    if (source === undefined) return rawUrls.get(path) ?? '';

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(path);
    const rewritten = rewriteModuleSource(source, path, nextAncestors);
    const url = registerAsset(new Blob([rewritten], { type: 'text/javascript; charset=utf-8' }));
    processedModuleUrls.set(path, url);
    return url;
  }

  const availablePaths = new Set(previewArchive.entries.keys());
  const pageUrls = new Map<string, string>();
  for (const path of previewArchive.htmlPaths) {
    const url = rawUrls.get(path);
    if (url) pageUrls.set(path, url);
  }

  const processedClassicUrls = new Map<string, string>();
  function classicScriptUrlForPath(path: string): string {
    const existing = processedClassicUrls.get(path);
    if (existing) return existing;
    const source = textSources.get(path);
    if (source === undefined) return rawUrls.get(path) ?? '';
    const rewritten = rewriteNavigationLiterals(source);
    const url = registerAsset(new Blob([rewritten], { type: 'text/javascript; charset=utf-8' }));
    processedClassicUrls.set(path, url);
    return url;
  }

  const csp = buildCsp(allowNetwork);
  const previewHostUrl = new URL(window.location.href);
  const previewHostBasePath = getPreviewHostBasePath(previewHostUrl.pathname);
  let appDocument = '';

  for (const pagePath of previewArchive.htmlPaths) {
    const htmlSource = textSources.get(pagePath);
    const pageToken = pageUrls.get(pagePath);
    if (htmlSource === undefined || !pageToken) continue;

    const parsed = new DOMParser().parseFromString(htmlSource, 'text/html');
    parsed.querySelectorAll('base').forEach((base) => base.remove());
    parsed.querySelectorAll('meta[http-equiv]').forEach((meta) => {
      const policy = meta.getAttribute('http-equiv')?.trim().toLowerCase();
      if (policy === 'content-security-policy' || policy === 'content-security-policy-report-only') meta.remove();
    });

    parsed.querySelectorAll('script[type="importmap"]').forEach((script) => {
      try {
        const importMap = JSON.parse(script.textContent ?? '') as { imports?: Record<string, string> };
        if (importMap.imports) {
          for (const [specifier, target] of Object.entries(importMap.imports)) {
            if (!target.endsWith('/')) {
              const mapped = mapReference(target, pagePath, rawUrls, cssUrlForPath);
              if (mapped) importMap.imports[specifier] = mapped;
            }
          }
          script.textContent = JSON.stringify(importMap);
        }
      } catch {
        // Malformed import maps are handled by the sandbox browser.
      }
    });

    parsed.querySelectorAll('script[src]').forEach((script) => {
      const source = script.getAttribute('src') ?? '';
      if (isExternalReference(source)) return;
      const path = resolveArchivePath(source, pagePath);
      if (!path || !previewArchive.entries.has(path)) {
        script.removeAttribute('src');
        script.textContent = '';
        return;
      }
      const isModule = script.getAttribute('type')?.trim().toLowerCase() === 'module';
      script.setAttribute('src', isModule ? moduleUrlForPath(path) : classicScriptUrlForPath(path));
      script.removeAttribute('crossorigin');
      script.removeAttribute('integrity');
    });

    parsed.querySelectorAll('script[type="module"]:not([src])').forEach((script) => {
      const source = script.textContent ?? '';
      if (!source.trim()) return;
      const rewritten = rewriteModuleSource(source, pagePath, new Set([pagePath]));
      script.setAttribute('src', registerAsset(new Blob([rewritten], { type: 'text/javascript; charset=utf-8' })));
      script.textContent = '';
    });

    parsed.querySelectorAll('script:not([src]):not([type="importmap"])').forEach((script) => {
      const type = script.getAttribute('type')?.trim().toLowerCase() ?? '';
      if (type === 'module' || (type && !/^(?:text|application)\/(?:java|ecma)script$/u.test(type))) return;
      script.textContent = rewriteNavigationLiterals(script.textContent ?? '');
    });
    parsed.querySelectorAll('*').forEach((element) => {
      for (const attribute of Array.from(element.attributes)) {
        if (/^on[a-z]+$/iu.test(attribute.name)) {
          element.setAttribute(attribute.name, rewriteNavigationLiterals(attribute.value));
        }
      }
    });

    parsed.querySelectorAll('link[href]').forEach((link) => {
      const href = link.getAttribute('href') ?? '';
      if (isExternalReference(href) || href.startsWith('#')) return;
      const path = resolveArchivePath(href, pagePath);
      if (!path) {
        link.removeAttribute('href');
        return;
      }
      const isStylesheet = (link.getAttribute('rel') ?? '').toLowerCase().split(/\s+/u).includes('stylesheet');
      const url = isStylesheet ? cssUrlForPath(path) : rawUrls.get(path);
      if (url) {
        link.setAttribute('href', `${url}${getSuffix(href)}`);
        link.removeAttribute('crossorigin');
        link.removeAttribute('integrity');
      } else link.removeAttribute('href');
    });

    parsed
      .querySelectorAll('img[src], audio[src], video[src], source[src], track[src], embed[src], iframe[src], input[src], a[href], area[href], form[action], video[poster], object[data]')
      .forEach((element) => {
        if (element.tagName === 'A' || element.tagName === 'AREA') {
          const current = element.getAttribute('href') ?? '';
          const url = mapPageReference(current, pagePath, availablePaths, entryPath, pageUrls, rawUrls, cssUrlForPath);
          if (url) {
            element.setAttribute('href', url);
            element.removeAttribute('crossorigin');
            element.removeAttribute('integrity');
          } else element.removeAttribute('href');
          element.setAttribute('target', '_self');
          return;
        }

        for (const attribute of ['src', 'href', 'action', 'poster', 'data']) {
          const current = element.getAttribute(attribute);
          if (current === null || (attribute === 'href' && element.tagName === 'LINK')) continue;
          if (isExternalReference(current) || current.startsWith('#')) continue;
          const url = mapReference(current, pagePath, rawUrls, cssUrlForPath);
          if (url) {
            element.setAttribute(attribute, url);
            element.removeAttribute('crossorigin');
            element.removeAttribute('integrity');
          } else element.removeAttribute(attribute);
        }
      });

    parsed.querySelectorAll('[srcset]').forEach((element) => {
      const srcset = element.getAttribute('srcset') ?? '';
      if (/^data:/iu.test(srcset.trim())) return;
      const rewritten = srcset
        .split(',')
        .map((candidate) => {
          const [reference, ...descriptor] = candidate.trim().split(/\s+/u);
          if (!reference) return candidate;
          const url = mapReference(reference, pagePath, rawUrls, cssUrlForPath);
          return url ? [url, ...descriptor].join(' ') : '';
        })
        .filter(Boolean)
        .join(', ');
      if (rewritten) element.setAttribute('srcset', rewritten);
      else element.removeAttribute('srcset');
    });

    parsed.querySelectorAll('style').forEach((style) => {
      style.textContent = rewriteCss(style.textContent ?? '', pagePath, rawUrls, cssUrlForPath, new Set());
    });
    parsed.querySelectorAll('[style]').forEach((element) => {
      const style = element.getAttribute('style');
      if (style) element.setAttribute('style', rewriteCss(style, pagePath, rawUrls, cssUrlForPath, new Set()));
    });

    const cspMeta = parsed.createElement('meta');
    cspMeta.httpEquiv = 'Content-Security-Policy';
    cspMeta.content = csp;
    parsed.head.prepend(cspMeta);

    const referrer = parsed.createElement('meta');
    referrer.name = 'referrer';
    referrer.content = 'no-referrer';
    parsed.head.append(referrer);

    if (!parsed.querySelector('meta[name="viewport"]')) {
      const viewport = parsed.createElement('meta');
      viewport.name = 'viewport';
      viewport.content = 'width=device-width, initial-scale=1';
      parsed.head.append(viewport);
    }

    for (const path of textSources.keys()) {
      if (/\.css$/iu.test(path)) cssUrlForPath(path);
    }
    const runtimeAssetUrls = new Map(rawUrls);
    processedCssUrls.forEach((url, path) => runtimeAssetUrls.set(path, url));
    processedClassicUrls.forEach((url, path) => runtimeAssetUrls.set(path, url));
    processedModuleUrls.forEach((url, path) => runtimeAssetUrls.set(path, url));

    const assetBridge = parsed.createElement('script');
    assetBridge.textContent = createAssetBridgeScript(
      runtimeAssetUrls,
      pagePath,
      entryPath,
      previewHostUrl.origin,
      previewHostBasePath,
    );
    const firstPageScript = parsed.head.querySelector('script');
    if (firstPageScript) firstPageScript.before(assetBridge);
    else parsed.head.append(assetBridge);

    if (!parsed.title) parsed.title = pagePath.split('/').pop() ?? previewArchive.name;

    const pageDocument = `<!doctype html>\n${parsed.documentElement.outerHTML}`;
    const pageShell = createPreviewHydrationShell(pageDocument, bundleNonce, csp);
    assetBlobs.set(pageToken, new Blob([pageShell], { type: 'text/html; charset=utf-8' }));

    if (pagePath === entryPath) {
      const safeBase = parsed.createElement('base');
      safeBase.setAttribute('href', pageToken);
      parsed.head.prepend(safeBase);
      appDocument = `<!doctype html>\n${parsed.documentElement.outerHTML}`;
    }
  }

  if (!appDocument) throw new Error('Selected HTML page could not be prepared.');
  return {
    bundle: { nonce: bundleNonce, assets: [...assetBlobs.entries()] },
    document: createPreviewHydrationShell(appDocument, bundleNonce, csp),
  };
}
