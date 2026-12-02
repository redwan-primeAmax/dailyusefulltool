import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, RotateCcw, Wifi } from 'lucide-react';
import { ConfirmDialog } from '../../../components/Modal';
import { CustomButton } from '../../../components/CustomButton';
import type { ExamTrackerSettings } from '../../../types';
import { GEMINI_MODEL } from '../examModel';
import { testGeminiConnection } from '../geminiService';
import { ErrorReport } from '../components/ErrorReport';

interface Props {
  settings: ExamTrackerSettings;
  onUpdateApiKey: (key: string) => void;
  onReset: () => void;
}

export function ExamSettingsPage({ settings, onUpdateApiKey, onReset }: Props) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testMessage, setTestMessage] = useState('');
  const [testError, setTestError] = useState<string[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);

  const runConnectionTest = async () => {
    if (!settings.geminiApiKey.trim()) {
      setTestError(['Enter a Gemini API key first.']);
      setTestMessage('');
      return;
    }
    setIsTesting(true);
    setTestError([]);
    setTestMessage('');
    try {
      await testGeminiConnection(settings.geminiApiKey);
      setTestMessage('Connection successful.');
    } catch (error) {
      setTestError([error instanceof Error ? error.message : 'Connection failed.']);
    } finally {
      setIsTesting(false);
    }
  };

  const resetTracker = () => {
    onReset();
    setConfirmReset(false);
    setTestError([]);
    setTestMessage('Exam Tracker reset.');
  };

  return (
    <main className="space-y-4 px-4 pb-6">
      {testMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-[13px] font-medium text-ink" role="status">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
          <span>{testMessage}</span>
        </div>
      )}
      <ErrorReport title="Connection error" errors={testError} context="Gemini API" />

      <section className="card space-y-4 p-4">
        <div>
          <label htmlFor="gemini-api-key" className="mb-1.5 block text-[12px] font-semibold text-ink2">
            Gemini API key
          </label>
          <div className="relative">
            <input
              id="gemini-api-key"
              type={showApiKey ? 'text' : 'password'}
              name="geminiApiKey"
              value={settings.geminiApiKey}
              onChange={(event) => {
                onUpdateApiKey(event.target.value);
                setTestMessage('');
                setTestError([]);
              }}
              maxLength={300}
              autoComplete="new-password"
              data-1p-ignore="true"
              data-lpignore="true"
              data-form-type="other"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Paste API key"
              className="h-11 w-full rounded-xl border border-hairline bg-surface3/60 px-3.5 pr-11 font-mono text-[13px] text-ink outline-none placeholder:font-sans placeholder:text-ink3 focus:border-accent"
            />
            <button
              type="button"
              onClick={() => setShowApiKey((visible) => !visible)}
              aria-label={showApiKey ? 'Hide key' : 'Show key'}
              className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-lg text-ink3 hover:text-ink"
            >
              {showApiKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-hairline bg-surface3/50 px-3.5 py-2.5">
          <span className="text-[12px] font-semibold text-ink3">Model</span>
          <span className="font-mono text-[12.5px] font-semibold text-ink">{GEMINI_MODEL}</span>
        </div>

        <CustomButton
          fullWidth
          variant="tonal"
          disabled={isTesting || !settings.geminiApiKey.trim()}
          onClick={() => void runConnectionTest()}
          leadingIcon={<Wifi className="size-4" />}
        >
          {isTesting ? 'Testing…' : 'Test connection'}
        </CustomButton>
      </section>

      <section className="card flex items-center justify-between gap-4 p-4">
        <span className="text-[13.5px] font-semibold text-ink">Reset Exam Tracker</span>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="tap inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-red-500/10 px-3 text-[12px] font-semibold text-red-400"
        >
          <RotateCcw className="size-3.5" /> Reset
        </button>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Exam Tracker?"
        description="Removes all subjects, progress, and saved API key."
        confirmLabel="Reset"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={resetTracker}
        onCancel={() => setConfirmReset(false)}
      />
    </main>
  );
}
