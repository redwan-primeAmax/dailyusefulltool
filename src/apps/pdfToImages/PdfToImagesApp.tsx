import { useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileArchive,
  FileImage,
  FileText,
  X,
} from 'lucide-react';
import JSZip from 'jszip';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { CustomButton } from '../../components/CustomButton';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { useOS } from '../../context/OSContext';
import { cn } from '../../utils/cn';
import {
  createZipFilename,
  getSafeRenderScale,
  pageImageFilename,
  sortPageImages,
  type PageImageBlob,
  type PdfImageFormat,
} from './pdfToImagesModel';

async function loadPdfJs() {
  const [pdfjsLib, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjsLib;
}

const FORMAT_CHOICES: { id: PdfImageFormat; label: string }[] = [
  { id: 'png', label: 'PNG' },
  { id: 'jpeg', label: 'JPEG' },
];

const SCALE_CHOICES = [
  { scale: 1, label: '1× Fast' },
  { scale: 1.5, label: '1.5× Balanced' },
  { scale: 2, label: '2× High' },
] as const;

type ProcessStage = 'idle' | 'loading' | 'rendering' | 'zipping' | 'complete';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function canvasToBlob(canvas: HTMLCanvasElement, format: PdfImageFormat): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode image.'))),
      format === 'png' ? 'image/png' : 'image/jpeg',
      format === 'jpeg' ? 0.92 : undefined,
    );
  });
}

function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/password|encrypted/i.test(message)) return 'Password-protected PDF is not supported.';
  if (/worker/i.test(message)) return 'PDF worker failed to start. Reload and try again.';
  return 'Could not process this PDF.';
}

export function PdfToImagesApp() {
  const { notify } = useOS();
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<PdfImageFormat>('png');
  const [scale, setScale] = useState<number>(1);
  const [processing, setProcessing] = useState(false);
  const [stage, setStage] = useState<ProcessStage>('idle');
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [zipBlob, setZipBlob] = useState<Blob | null>(null);
  const [zipFilename, setZipFilename] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const selectedFile = input.files?.[0] ?? null;
    input.value = '';
    if (!selectedFile) return;

    if (selectedFile.type !== 'application/pdf' && !/\.pdf$/iu.test(selectedFile.name)) {
      setFile(null);
      setError('Select a PDF file.');
      setZipBlob(null);
      setZipFilename('');
      setPageCount(0);
      setProgress(0);
      setProgressLabel('');
      setStage('idle');
      return;
    }

    setFile(selectedFile);
    setError('');
    setZipBlob(null);
    setZipFilename('');
    setPageCount(0);
    setProgress(0);
    setProgressLabel('');
    setStage('idle');
  };

  const processPdf = async () => {
    if (!file || processing) return;
    setProcessing(true);
    setError('');
    setZipBlob(null);
    setPageCount(0);
    setProgress(0);
    setProgressLabel('Loading PDF…');
    setStage('loading');

    let pdfDocument: PDFDocumentProxy | null = null;
    const canvas = document.createElement('canvas');
    const pageImages: PageImageBlob[] = [];

    try {
      const [sourceBuffer, pdfjsLib] = await Promise.all([file.arrayBuffer(), loadPdfJs()]);
      const source = new Uint8Array(sourceBuffer);
      pdfDocument = await pdfjsLib.getDocument({ data: source, isEvalSupported: false }).promise;
      const totalPages = pdfDocument.numPages;
      if (totalPages < 1) throw new Error('The PDF has no pages.');
      setPageCount(totalPages);
      setStage('rendering');

      for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
        setProgressLabel(`Page ${pageNumber} / ${totalPages}`);
        const page = await pdfDocument.getPage(pageNumber);
        try {
          const baseViewport = page.getViewport({ scale: 1 });
          const safeScale = getSafeRenderScale(baseViewport.width, baseViewport.height, scale);
          const viewport = page.getViewport({ scale: safeScale });
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          const context = canvas.getContext('2d', { alpha: false });
          if (!context) throw new Error('Canvas unavailable.');
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({ canvas, viewport, background: '#ffffff' }).promise;
          const blob = await canvasToBlob(canvas, format);
          pageImages.push({
            pageNumber,
            filename: pageImageFilename(pageNumber, totalPages, format),
            blob,
          });
        } finally {
          page.cleanup();
          canvas.width = 0;
          canvas.height = 0;
        }
        setProgress(Math.floor((pageNumber / totalPages) * 85));
      }

      await pdfDocument.destroy();
      pdfDocument = null;
      setStage('zipping');
      setProgressLabel('Creating ZIP…');
      const zip = new JSZip();
      for (const image of sortPageImages(pageImages)) {
        zip.file(image.filename, image.blob, { compression: 'STORE' });
      }

      const generatedZip = await zip.generateAsync(
        { type: 'blob', compression: 'STORE', streamFiles: true },
        (metadata) => {
          setProgress(85 + Math.floor((metadata.percent / 100) * 15));
        },
      );
      const outputName = createZipFilename(file.name);
      setZipBlob(generatedZip);
      setZipFilename(outputName);
      setProgress(100);
      setProgressLabel(`${totalPages} pages converted`);
      setStage('complete');
      notify({
        title: 'PDF converted',
        description: `${totalPages} ${format.toUpperCase()} images ready`,
        tone: 'success',
      });
    } catch (conversionError) {
      const message = safeErrorMessage(conversionError);
      setError(message);
      setStage('idle');
      setProgressLabel('');
      notify({ title: 'Conversion failed', description: message, tone: 'danger' });
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      if (pdfDocument) await pdfDocument.destroy().catch(() => undefined);
      setProcessing(false);
    }
  };

  const downloadZip = () => {
    if (!zipBlob || !zipFilename) return;
    const url = URL.createObjectURL(zipBlob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = zipFilename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify({ title: 'Download started', description: zipFilename, tone: 'success' });
  };

  const clearSelection = () => {
    setFile(null);
    setZipBlob(null);
    setZipFilename('');
    setPageCount(0);
    setProgress(0);
    setProgressLabel('');
    setError('');
    setStage('idle');
  };

  const isBusy = processing || stage === 'loading' || stage === 'rendering' || stage === 'zipping';

  return (
    <ScreenShell title="PDF to Images" icon={<FileImage className="size-[18px]" />}>
      <section className="card space-y-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-bold text-ink">PDF file</h2>
          {file && !isBusy && (
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Clear PDF"
              className="tap grid size-8 place-items-center rounded-xl bg-surface3 text-ink3 hover:text-red-400"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <label
          className={cn(
            'flex min-h-[82px] cursor-pointer items-center gap-3 rounded-2xl border border-dashed px-3.5 py-3 transition-colors',
            file ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-hairline bg-surface3/50 hover:border-accent/50',
            isBusy && 'pointer-events-none opacity-60',
          )}
        >
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            disabled={isBusy}
            className="sr-only"
            aria-label="Choose PDF file"
          />
          <span
            className={cn(
              'grid size-10 shrink-0 place-items-center rounded-xl',
              file ? 'bg-emerald-500/15 text-emerald-500' : 'bg-accentsoft text-accent',
            )}
          >
            {file ? <FileText className="size-5" /> : <FileArchive className="size-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-semibold text-ink">
              {file ? file.name : 'Choose PDF'}
            </span>
            <span className="mt-0.5 block text-[11.5px] text-ink3">
              {file ? `${formatFileSize(file.size)}${pageCount ? ` · ${pageCount} pages` : ''}` : '.pdf'}
            </span>
          </span>
          <span className="shrink-0 rounded-xl bg-surface2 px-3 py-1.5 text-[11.5px] font-semibold text-ink2 border border-hairline">
            Browse
          </span>
        </label>

        <div>
          <p className="mb-2 text-[12px] font-semibold text-ink2">Format</p>
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-surface3 p-1">
            {FORMAT_CHOICES.map((choice) => {
              const active = format === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  aria-pressed={active}
                  disabled={isBusy}
                  onClick={() => setFormat(choice.id)}
                  className={cn(
                    'tap min-h-[38px] rounded-xl text-[12.5px] font-semibold transition-colors disabled:opacity-50',
                    active ? 'bg-surface2 text-ink shadow-sm' : 'text-ink3 hover:text-ink2',
                  )}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[12px] font-semibold text-ink2">Quality</p>
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-surface3 p-1">
            {SCALE_CHOICES.map((choice) => {
              const active = scale === choice.scale;
              return (
                <button
                  key={choice.scale}
                  type="button"
                  aria-pressed={active}
                  disabled={isBusy}
                  onClick={() => setScale(choice.scale)}
                  className={cn(
                    'tap min-h-[38px] rounded-xl text-[12px] font-semibold transition-colors disabled:opacity-50',
                    active ? 'bg-surface2 text-ink shadow-sm' : 'text-ink3 hover:text-ink2',
                  )}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>

        <CustomButton
          fullWidth
          size="lg"
          disabled={!file || isBusy}
          onClick={() => void processPdf()}
          leadingIcon={
            isBusy ? (
              <motion.span
                className="inline-block size-4 rounded-full border-2 border-white/35 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <FileImage className="size-4" />
            )
          }
        >
          {isBusy ? 'Converting…' : 'Convert to ZIP'}
        </CustomButton>
      </section>

      {isBusy && (
        <section className="card p-4" aria-live="polite">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="truncate text-[12.5px] font-semibold text-ink">{progressLabel}</p>
            <p className="shrink-0 text-[13px] font-bold tabular-nums text-accent">{progress}%</p>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-surface3"
            role="progressbar"
            aria-label="PDF conversion progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <motion.div
              className="h-full rounded-full bg-accent"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.2 }}
            />
          </div>
        </section>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5" role="alert">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-400" />
          <p className="text-[12.5px] text-ink">{error}</p>
        </div>
      )}

      {stage === 'complete' && zipBlob && (
        <section className="card space-y-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold text-ink">{zipFilename}</p>
              <p className="text-[11.5px] text-ink3 tabular-nums">
                {pageCount} pages · {formatFileSize(zipBlob.size)} · {format.toUpperCase()}
              </p>
            </div>
          </div>
          <CustomButton fullWidth onClick={downloadZip} leadingIcon={<Download className="size-4" />}>
            Download ZIP
          </CustomButton>
        </section>
      )}
    </ScreenShell>
  );
}
