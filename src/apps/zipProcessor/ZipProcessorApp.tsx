import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileArchive,
  Download,
  FileJson,
  FileText,
  Check,
  Settings2,
  X,
  FileCode,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';
import JSZip from 'jszip';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { CustomButton } from '../../components/CustomButton';
import { useOS } from '../../context/OSContext';
import { cn } from '../../utils/cn';
import {
  buildZipOutput,
  isBinaryZipPath,
  isExcludedByDefault,
  outputExtension,
  shouldSelectByDefault,
  type ExportFormat,
} from './zipProcessorModel';

interface ExtractedFile {
  name: string;
  content: string;
  selected: boolean;
  size: number;
  isBinary: boolean;
  excludedByDefault: boolean;
}

interface OutputOption {
  format: ExportFormat;
  title: string;
  icon: LucideIcon;
}

const OUTPUT_OPTIONS: OutputOption[] = [
  { format: 'markdown', title: 'Markdown bundle', icon: FileText },
  { format: 'json', title: 'JSON object', icon: FileJson },
  { format: 'nameParagraphs', title: 'File names (paragraphs)', icon: FileText },
  { format: 'markdownNameList', title: 'File names (Markdown list)', icon: FileCode },
  { format: 'structure', title: 'Full ZIP tree', icon: FileArchive },
  { format: 'fullPaths', title: 'Relative paths', icon: FileCode },
];

function looksLikeBinary(bytes: Uint8Array): boolean {
  const sample = bytes.subarray(0, Math.min(bytes.length, 8192));
  for (const byte of sample) {
    if (byte === 0 || byte < 7 || (byte > 13 && byte < 32)) return true;
  }
  return false;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function uncompressedSize(file: JSZip.JSZipObject): number | undefined {
  return (file as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
}

export function ZipProcessorApp() {
  const { notify } = useOS();
  const [files, setFiles] = useState<ExtractedFile[]>([]);
  const [archivePaths, setArchivePaths] = useState<string[]>([]);
  const [archiveName, setArchiveName] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectionConfirmed, setSelectionConfirmed] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const hasArchive = archiveName.length > 0;
  const selectedFiles = useMemo(() => files.filter((file) => file.selected), [files]);
  const output = useMemo(
    () => (selectedFormat ? buildZipOutput(files, selectedFormat, archivePaths, archiveName) : ''),
    [files, selectedFormat, archivePaths, archiveName],
  );

  const processZip = async (file: File) => {
    if (!/\.zip$/iu.test(file.name)) {
      notify({ title: 'Select a .zip file', tone: 'danger' });
      return;
    }

    setLoading(true);
    try {
      const zip = new JSZip();
      const loadedZip = await zip.loadAsync(file);
      const entries = Object.entries(loadedZip.files);
      const structure = entries.map(([path, entry]) => (entry.dir && !path.endsWith('/') ? `${path}/` : path));
      const extracted = await Promise.all(
        entries.map(async ([path, entry]) => {
          if (entry.dir) return null;

          let size = uncompressedSize(entry) ?? 0;
          let isBinary = isBinaryZipPath(path);
          let content = '';
          if (isBinary) {
            content = `[Binary file · ${formatSize(size)}]`;
          } else {
            const bytes = await entry.async('uint8array');
            size = bytes.byteLength;
            try {
              if (looksLikeBinary(bytes)) throw new Error('Binary data');
              content = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
            } catch {
              isBinary = true;
              content = `[Binary file · ${formatSize(size)}]`;
            }
          }
          const excludedByDefault = isExcludedByDefault(path, isBinary);
          return {
            name: path,
            content,
            size,
            isBinary,
            excludedByDefault,
            selected: shouldSelectByDefault(path, isBinary),
          } satisfies ExtractedFile;
        }),
      );
      const fileEntries = extracted
        .filter((entry): entry is ExtractedFile => entry !== null)
        .sort((a, b) => a.name.localeCompare(b.name));

      setFiles(fileEntries);
      setArchivePaths(structure);
      setArchiveName(file.name);
      setSelectionConfirmed(false);
      setSelectedFormat(null);
      setDrawerOpen(true);
    } catch {
      setFiles([]);
      setArchivePaths([]);
      setArchiveName('');
      setDrawerOpen(false);
      notify({ title: 'Could not read ZIP', tone: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const target = event.currentTarget;
    const file = target.files?.[0];
    target.value = '';
    if (file) void processZip(file);
  };

  const toggleFile = (name: string) => {
    setFiles((current) => current.map((file) => (file.name === name ? { ...file, selected: !file.selected } : file)));
  };

  const toggleAll = (select: boolean) => {
    setFiles((current) => current.map((file) => ({ ...file, selected: select })));
  };

  const restoreDefaultSelection = () => {
    setFiles((current) => current.map((file) => ({ ...file, selected: !file.excludedByDefault })));
  };

  const confirmSelection = () => {
    setSelectionConfirmed(true);
    setSelectedFormat(null);
    setDrawerOpen(false);
  };

  const startNewArchive = () => {
    setFiles([]);
    setArchivePaths([]);
    setArchiveName('');
    setSelectionConfirmed(false);
    setSelectedFormat(null);
    setDrawerOpen(false);
  };

  const downloadOutput = () => {
    if (!selectedFormat || !output) return;
    const extension = outputExtension(selectedFormat);
    const baseName = archiveName
      .replace(/\.zip$/iu, '')
      .replace(/[<>:"/\\|?*\u0000-\u001f]+/gu, '-')
      .trim() || 'zip-export';
    const blob = new Blob([output], {
      type: selectedFormat === 'json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${baseName}-${selectedFormat}.${extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify({ title: 'Export downloaded', description: anchor.download, tone: 'success' });
  };

  return (
    <ScreenShell title="ZIP Processor" icon={<FileArchive className="size-[18px]" />}>
      {!hasArchive ? (
        <div className="relative">
          <input
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            onChange={handleFileUpload}
            disabled={loading}
            aria-label="Choose a ZIP archive"
            className="absolute inset-0 z-10 w-full cursor-pointer opacity-0 disabled:cursor-wait"
          />
          <div
            className={cn(
              'card flex min-h-[220px] flex-col items-center justify-center gap-3.5 border-dashed p-8 text-center transition-colors',
              loading ? 'opacity-50' : 'hover:border-accent/50',
            )}
          >
            <div className="grid size-14 place-items-center rounded-2xl bg-accentsoft text-accent">
              <FileArchive className={cn('size-7', loading && 'animate-spin')} />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-ink">{loading ? 'Reading ZIP…' : 'Choose ZIP archive'}</h2>
              <p className="mt-1 text-[12px] text-ink3">.zip</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <section className="card space-y-3.5 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-accentsoft text-accent">
                  <FileArchive className="size-5" />
                </div>
                <h2 className="min-w-0 truncate text-[14.5px] font-bold text-ink">{archiveName}</h2>
              </div>
              <button
                type="button"
                onClick={startNewArchive}
                aria-label="Clear ZIP"
                className="tap grid size-8 shrink-0 place-items-center rounded-xl bg-surface3 text-ink3 hover:text-red-400"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-surface3/60 px-3 py-2.5">
                <p className="text-[18px] font-bold tabular-nums text-ink">
                  {selectedFiles.length}
                  <span className="text-[13px] font-medium text-ink3"> / {files.length}</span>
                </p>
                <p className="text-[11px] text-ink3">Selected</p>
              </div>
              <div className="rounded-xl bg-surface3/60 px-3 py-2.5">
                <p className="text-[18px] font-bold tabular-nums text-ink">{archivePaths.length}</p>
                <p className="text-[11px] text-ink3">Entries</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="tap flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-accentsoft px-4 text-[13px] font-semibold text-accent"
            >
              <Settings2 className="size-4" /> Select files
            </button>
          </section>

          {!selectionConfirmed ? (
            <CustomButton fullWidth size="lg" onClick={() => setDrawerOpen(true)}>
              Review files
            </CustomButton>
          ) : selectedFormat ? (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-hairline px-3.5 py-2.5">
                <h2 className="truncate text-[13.5px] font-bold text-ink">
                  {OUTPUT_OPTIONS.find((option) => option.format === selectedFormat)?.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedFormat(null)}
                  className="tap rounded-lg px-2.5 py-1 text-[12px] font-semibold text-accent hover:bg-accentsoft"
                >
                  Change
                </button>
              </div>
              <pre className="max-h-[50vh] min-h-36 overflow-auto whitespace-pre-wrap break-words bg-surface3/60 p-3.5 font-mono text-[11px] leading-relaxed text-ink">
                {output || 'No content.'}
              </pre>
              <div className="border-t border-hairline p-3.5">
                <CustomButton fullWidth onClick={downloadOutput} disabled={!output} leadingIcon={<Download className="size-4" />}>
                  Download
                </CustomButton>
              </div>
            </section>
          ) : (
            <section className="space-y-2">
              <h2 className="px-0.5 text-[12px] font-bold uppercase tracking-wider text-ink3">Export format</h2>
              <div className="grid gap-2">
                {OUTPUT_OPTIONS.map((option) => {
                  const OptionIcon = option.icon;
                  const disabled = option.format !== 'structure' && selectedFiles.length === 0;
                  return (
                    <button
                      key={option.format}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedFormat(option.format)}
                      className={cn(
                        'tap flex w-full items-center gap-3 rounded-2xl border border-hairline bg-surface2 px-3.5 py-3 text-left transition-colors',
                        disabled ? 'cursor-not-allowed opacity-45' : 'hover:border-accent/40',
                      )}
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accentsoft text-accent">
                        <OptionIcon className="size-[17px]" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink">
                        {option.title}
                      </span>
                      <span className="shrink-0 text-[10.5px] font-bold uppercase text-ink3">
                        {outputExtension(option.format)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      <AnimatePresence>
        {drawerOpen && hasArchive && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
            />
            <motion.section
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              aria-label="Select ZIP files"
              className="fixed inset-x-0 bottom-0 z-[70] flex max-h-[86vh] flex-col rounded-t-[28px] border-t border-hairline bg-surface shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline px-4 py-3.5">
                <div>
                  <h2 className="text-[16px] font-bold text-ink">Select files</h2>
                  <p className="text-[11.5px] text-ink3 tabular-nums">
                    {selectedFiles.length} / {files.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close"
                  className="tap grid size-9 place-items-center rounded-full bg-surface2 text-ink2"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-4 border-b border-hairline bg-surface2 px-4 py-2.5">
                <button type="button" onClick={() => toggleAll(true)} className="text-[12px] font-semibold text-accent">
                  All
                </button>
                <button type="button" onClick={() => toggleAll(false)} className="text-[12px] font-semibold text-ink3">
                  None
                </button>
                <button type="button" onClick={restoreDefaultSelection} className="text-[12px] font-semibold text-ink3">
                  Defaults
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 py-2.5">
                {files.length === 0 ? (
                  <p className="p-6 text-center text-[13px] text-ink3">No files found.</p>
                ) : (
                  files.map((file) => (
                    <button
                      key={file.name}
                      type="button"
                      aria-pressed={file.selected}
                      onClick={() => toggleFile(file.name)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors',
                        file.selected ? 'border-accent/25 bg-accentsoft/60' : 'border-transparent hover:bg-surface2',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            'grid size-8 shrink-0 place-items-center rounded-xl',
                            file.selected ? 'bg-accent text-white' : 'bg-surface3 text-ink3',
                          )}
                        >
                          <FileCode className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold text-ink" title={file.name}>
                            {file.name}
                          </span>
                          <span className="block text-[10.5px] text-ink3">
                            {formatSize(file.size)} · {file.isBinary ? 'Binary' : file.excludedByDefault ? 'Skipped' : 'Text'}
                          </span>
                        </span>
                      </span>
                      <span
                        className={cn(
                          'grid size-5 shrink-0 place-items-center rounded-full border-2',
                          file.selected ? 'border-accent bg-accent text-white' : 'border-hairline text-transparent',
                        )}
                      >
                        {file.selected && <Check className="size-3" strokeWidth={3.5} />}
                      </span>
                    </button>
                  ))
                )}
              </div>

              <div className="shrink-0 border-t border-hairline p-4 pb-6">
                <CustomButton fullWidth size="lg" onClick={confirmSelection} leadingIcon={<CheckCircle2 className="size-4" />}>
                  Done ({selectedFiles.length})
                </CustomButton>
              </div>
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </ScreenShell>
  );
}
