import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Download, FileText, Package, ShieldCheck } from 'lucide-react';
import JSZip from 'jszip';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { Card } from '../../components/ui/Card';
import { CustomButton } from '../../components/CustomButton';
import { Modal } from '../../components/Modal';
import { useOS } from '../../context/OSContext';
import { DOC_FILES, byteSize, formatBytes, validateAccess } from './docs';

type Phase = 'idle' | 'verifying' | 'packing' | 'done';

export function TriverApp() {
  const { notify, openScreen } = useOS();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');

  const totalBytes = useMemo(
    () => DOC_FILES.reduce((sum, doc) => sum + byteSize(doc.content), 0),
    [],
  );

  const openModal = () => {
    setName('');
    setError('');
    setModalOpen(true);
  };

  /** Builds the archive and triggers an explicit, user-initiated download. */
  const buildAndDownload = async () => {
    setPhase('packing');
    try {
      const zip = new JSZip();
      zip.file(
        'README.md',
        `# Web OS Documentation Bundle\n\nExported: ${new Date().toLocaleString()}\nFiles: ${DOC_FILES.length}\n\n${DOC_FILES.map((d) => `- ${d.path}`).join('\n')}\n`,
      );
      for (const doc of DOC_FILES) zip.file(doc.path, doc.content);

      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `webos-docs-${new Date().toISOString().slice(0, 10)}.zip`;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setPhase('done');
      setModalOpen(false);
      notify({
        title: 'Documentation exported',
        description: `${DOC_FILES.length} files · ${formatBytes(totalBytes)}`,
        tone: 'success',
      });
    } catch (err) {
      setPhase('idle');
      notify({ title: 'Export failed', description: String(err), tone: 'danger' });
    }
  };

  const submit = () => {
    setPhase('verifying');
    if (!validateAccess(name)) {
      setError('Access denied.');
      setPhase('idle');
      return;
    }
    setError('');
    void buildAndDownload();
  };

  return (
    <ScreenShell
      title="Triver"
      subtitle={`${DOC_FILES.length} docs · ${formatBytes(totalBytes)}`}
      icon={<Package className="size-[19px]" />}
      onOpenSettings={() => openScreen('triver', 'settings')}
      contentClassName="space-y-3.5"
    >
      <CustomButton
        fullWidth
        size="lg"
        onClick={openModal}
        loading={phase === 'packing'}
        leadingIcon={phase === 'packing' ? undefined : <Download className="size-[18px]" />}
      >
        {phase === 'packing' ? 'Packaging…' : 'Export ZIP'}
      </CustomButton>

      <Card title="Files">
        <ul className="divide-y divide-hairline">
          {DOC_FILES.map((doc) => (
            <li key={doc.path} className="flex items-center gap-3 px-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface3 text-ink3">
                <FileText className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-ink">{doc.title}</p>
                <p className="truncate text-[10.5px] text-ink3">{doc.path}</p>
              </div>
              <span className="shrink-0 text-[11px] font-semibold tabular-nums text-ink3">
                {formatBytes(byteSize(doc.content))}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Access modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        sheet
        title="Verify access"
        footer={
          <>
            <CustomButton variant="ghost" fullWidth onClick={() => setModalOpen(false)}>
              Cancel
            </CustomButton>
            <CustomButton
              fullWidth
              onClick={submit}
              loading={phase === 'packing'}
              leadingIcon={phase === 'packing' ? undefined : <ShieldCheck className="size-4" />}
            >
              Download
            </CustomButton>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink3">
              Authorised name
            </span>
            <input
              type="text"
              name="triver-access-name"
              id="triver-access-name"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              data-1p-ignore="true"
              data-lpignore="true"
              data-form-type="other"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Enter name"
              className="w-full rounded-2xl border border-hairline bg-surface3/60 px-4 py-3 text-[15px] font-semibold tracking-wide text-ink outline-none focus:border-accent/60"
            />
          </label>

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 rounded-xl bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-500"
              >
                <AlertCircle className="size-4 shrink-0" /> {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </Modal>
    </ScreenShell>
  );
}
