import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileArchive,
  Globe2,
  LoaderCircle,
  Maximize2,
  Minimize2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { CustomButton } from '../../components/CustomButton';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { Toggle } from '../../components/ui/controls';
import { useOS } from '../../context/OSContext';
import { cn } from '../../utils/cn';
import { formatPreviewSize } from './htmlPreviewModel';
import {
  buildPreviewBundle,
  parseZipArchive,
  type PreviewArchive,
  type PreviewAssetBundle,
} from './htmlPreviewBuilder';

export function HtmlPreviewApp() {
  const { notify } = useOS();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const previewStageRef = useRef<HTMLDivElement>(null);
  const previewBundleRef = useRef<PreviewAssetBundle | null>(null);
  const mounted = useRef(true);
  const [archive, setArchive] = useState<PreviewArchive | null>(null);
  const [entryPath, setEntryPath] = useState('');
  const [previewDocument, setPreviewDocument] = useState('');
  const [previewVersion, setPreviewVersion] = useState(0);
  const [allowNetwork, setAllowNetwork] = useState(false);
  const [loading, setLoading] = useState(false);
  const [building, setBuilding] = useState(false);
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      previewBundleRef.current = null;
    };
  }, []);

  useEffect(() => {
    const syncFullscreenState = () => setPreviewFullscreen(document.fullscreenElement === previewStageRef.current);
    document.addEventListener('fullscreenchange', syncFullscreenState);
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
  }, []);

  useEffect(() => {
    const handleAssetRequest = (event: MessageEvent) => {
      const bundle = previewBundleRef.current;
      const target = previewFrameRef.current?.contentWindow;
      if (!bundle || !target || event.source !== target) return;

      const message = event.data as { type?: unknown; nonce?: unknown } | null;
      if (message?.type !== 'zip-preview-request-assets' || message.nonce !== bundle.nonce) return;

      try {
        target.postMessage({ type: 'zip-preview-assets', nonce: bundle.nonce, assets: bundle.assets }, '*');
      } catch {
        setError('Could not load archive files into preview.');
      }
    };

    window.addEventListener('message', handleAssetRequest);
    return () => window.removeEventListener('message', handleAssetRequest);
  }, []);

  const togglePreviewFullscreen = async () => {
    const stage = previewStageRef.current;
    if (!stage) return;

    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      notify({ title: 'Fullscreen blocked', tone: 'danger' });
    }
  };

  const loadArchive = async (file: File) => {
    if (loading || building) return;
    previewBundleRef.current = null;
    setPreviewDocument('');
    setArchive(null);
    setEntryPath('');
    setError('');
    setLoading(true);
    try {
      const parsed = await parseZipArchive(file);
      if (!mounted.current) return;
      setArchive(parsed.archive);
      setEntryPath(parsed.defaultEntry);
    } catch (loadError) {
      if (!mounted.current) return;
      const message = loadError instanceof Error ? loadError.message : 'Could not open ZIP.';
      setError(message);
      notify({ title: 'Could not open ZIP', description: message, tone: 'danger' });
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (file) void loadArchive(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) void loadArchive(file);
  };

  const buildPreview = async () => {
    if (!archive || !entryPath || building) return;
    previewBundleRef.current = null;
    setError('');
    setBuilding(true);

    try {
      const result = await buildPreviewBundle(archive, entryPath, allowNetwork, () => !mounted.current);
      if (!result || !mounted.current) return;
      previewBundleRef.current = result.bundle;
      setPreviewDocument(result.document);
    } catch (previewError) {
      previewBundleRef.current = null;
      if (!mounted.current) return;
      const message = previewError instanceof Error ? previewError.message : 'Preview failed.';
      setError(message);
      notify({ title: 'Preview failed', description: message, tone: 'danger' });
    } finally {
      if (mounted.current) setBuilding(false);
    }
  };

  const resetArchive = () => {
    previewBundleRef.current = null;
    setArchive(null);
    setEntryPath('');
    setPreviewDocument('');
    setError('');
    setAllowNetwork(false);
    fileInputRef.current?.focus();
  };

  const leavePreview = () => {
    previewBundleRef.current = null;
    setPreviewDocument('');
  };

  const handleDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  return (
    <ScreenShell title="HTML Preview" icon={<Code2 className="size-[18px]" />}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".zip,application/zip"
        aria-label="Choose ZIP file"
        className="sr-only"
        onChange={handleFileChange}
      />

      {previewDocument ? (
        <section className="space-y-3">
          <div className="card flex items-center gap-2.5 p-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="size-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold text-ink">{archive?.name}</p>
              <p className="truncate text-[11px] text-ink3">{entryPath}</p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewVersion((version) => version + 1)}
              aria-label="Reload preview"
              className="tap grid size-9 shrink-0 place-items-center rounded-xl bg-surface3 text-ink2 hover:text-ink"
            >
              <RefreshCw className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => void togglePreviewFullscreen()}
              aria-label={previewFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="tap grid size-9 shrink-0 place-items-center rounded-xl bg-surface3 text-ink2 hover:text-ink"
            >
              {previewFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
            <button
              type="button"
              onClick={leavePreview}
              aria-label="Close preview"
              className="tap grid size-9 shrink-0 place-items-center rounded-xl bg-surface3 text-ink2 hover:text-red-400"
            >
              <X className="size-4" />
            </button>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-[12px] text-ink">
              {error}
            </div>
          )}

          <div
            ref={previewStageRef}
            className={cn(
              'relative overflow-hidden rounded-2xl border border-hairline bg-white',
              previewFullscreen && 'flex h-[100dvh] w-screen flex-col rounded-none border-0 bg-black',
            )}
          >
            <iframe
              key={previewVersion}
              ref={previewFrameRef}
              title={`Preview of ${entryPath}`}
              sandbox="allow-scripts allow-forms"
              allow="fullscreen"
              referrerPolicy="no-referrer"
              srcDoc={previewDocument}
              className={cn(
                'block w-full bg-white',
                previewFullscreen ? 'h-full min-h-0 flex-1' : 'h-[68vh] min-h-[420px]',
              )}
            />
            {previewFullscreen && (
              <button
                type="button"
                onClick={() => void togglePreviewFullscreen()}
                aria-label="Exit fullscreen"
                className="absolute right-3 top-3 z-50 grid size-11 place-items-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-sm"
              >
                <Minimize2 className="size-5" />
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          {!archive ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={handleDropzoneKeyDown}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              aria-label="Choose ZIP file"
              className={cn(
                'card flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3.5 border-dashed p-8 text-center transition-colors hover:border-accent/50',
                loading && 'pointer-events-none opacity-65',
              )}
            >
              <span className="grid size-14 place-items-center rounded-2xl bg-accentsoft text-accent">
                {loading ? <LoaderCircle className="size-7 animate-spin" /> : <Upload className="size-7" />}
              </span>
              <div>
                <h2 className="text-[16px] font-bold text-ink">{loading ? 'Reading ZIP…' : 'Choose web app ZIP'}</h2>
                <p className="mt-1 text-[12px] text-ink3">.zip with index.html</p>
              </div>
            </div>
          ) : (
            <section className="card space-y-4 p-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-accentsoft text-accent">
                  <FileArchive className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-[14px] font-bold text-ink">{archive.name}</h2>
                  <p className="text-[11.5px] text-ink3 tabular-nums">
                    {archive.entries.size.toLocaleString()} files · {formatPreviewSize(archive.totalSize)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetArchive}
                  disabled={building}
                  aria-label="Clear ZIP"
                  className="tap grid size-8 shrink-0 place-items-center rounded-xl bg-surface3 text-ink3 hover:text-red-400 disabled:opacity-40"
                >
                  <X className="size-4" />
                </button>
              </div>

              <label className="block space-y-1.5 text-[12px] font-semibold text-ink2">
                <span>Entry page</span>
                <select
                  value={entryPath}
                  onChange={(event) => setEntryPath(event.target.value)}
                  className="h-11 w-full rounded-xl border border-hairline bg-surface3/70 px-3 text-[13px] text-ink outline-none focus:border-accent"
                >
                  {archive.htmlPaths.map((path) => (
                    <option key={path} value={path}>
                      {path}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface3/50 px-3.5 py-2.5">
                <span className="text-[13px] font-semibold text-ink">Allow HTTPS requests</span>
                <Toggle label="Allow HTTPS requests" checked={allowNetwork} onChange={setAllowNetwork} />
              </div>

              <CustomButton
                fullWidth
                size="lg"
                onClick={() => void buildPreview()}
                disabled={!entryPath || building}
                leadingIcon={building ? <LoaderCircle className="size-4 animate-spin" /> : <Globe2 className="size-4" />}
              >
                {building ? 'Preparing…' : 'Preview'}
              </CustomButton>
            </section>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5 text-[12.5px] text-ink">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-400" />
              <p>{error}</p>
            </div>
          )}
        </>
      )}
    </ScreenShell>
  );
}
