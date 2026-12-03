import {
  Check,
  Delete,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import {
  COMPLEXITY_META,
  OP_LIST,
  type MathPracticeSettings,
  type MathQuestion,
} from '../mathPracticeTypes';

export interface AnswerFeedback {
  status: 'correct' | 'wrong';
  expected: number;
}

export interface MathPlayScreenProps {
  settings: MathPracticeSettings;
  question: MathQuestion;
  index: number;
  total: number;
  correctCount: number;
  runStreak: number;
  remainingSec: number | null;
  inputValue: string;
  choices: number[];
  feedback: AnswerFeedback | null;
  paused: boolean;
  onAppendKey: (key: string) => void;
  onBackspace: () => void;
  onClearInput: () => void;
  onToggleSign: () => void;
  onSubmitKeypad: () => void;
  onSelectChoice: (choice: number) => void;
  onToggleSound: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExitToSetup: () => void;
}

const OP_NAME_BY_ID = Object.fromEntries(OP_LIST.map((o) => [o.id, o.name]));

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MathPlayScreen({
  settings,
  question,
  index,
  total,
  correctCount,
  runStreak,
  remainingSec,
  inputValue,
  choices,
  feedback,
  paused,
  onAppendKey,
  onBackspace,
  onClearInput,
  onToggleSign,
  onSubmitKeypad,
  onSelectChoice,
  onToggleSound,
  onPause,
  onResume,
  onRestart,
  onExitToSetup,
}: MathPlayScreenProps) {
  const { frame } = useResponsive();
  const progressPct = total > 0 ? Math.min(100, ((index + 1) / total) * 100) : 0;
  const locked = feedback !== null || paused;

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-surface text-ink">
      {/* Compact Android Top Practice HUD */}
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/94 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 tabular-nums">
            <span className="text-[15px] font-bold text-ink">
              {index + 1} / {total}
            </span>
            <span className="text-[12.5px] font-semibold text-emerald-600 dark:text-emerald-400">
              ✓ {correctCount}
            </span>
            {runStreak > 0 && (
              <span className="flex items-center gap-0.5 text-[12.5px] font-semibold text-amber-600 dark:text-amber-400">
                <Flame className="size-3.5" aria-hidden="true" />
                {runStreak}
              </span>
            )}
            {remainingSec !== null && (
              <span
                className={cn(
                  'flex items-center gap-1 text-[12.5px] font-bold',
                  remainingSec <= 15 ? 'text-rose-400' : 'text-ink2',
                )}
              >
                <Timer className="size-3.5" aria-hidden="true" />
                {formatTime(remainingSec)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="tap grid size-10 place-items-center rounded-xl bg-surface2 text-ink2 transition-colors hover:text-ink"
            >
              {settings.soundEnabled ? (
                <Volume2 className="size-4.5" aria-hidden="true" />
              ) : (
                <VolumeX className="size-4.5 text-ink3" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause practice"
              className="tap grid size-10 place-items-center rounded-xl bg-surface2 text-ink2 transition-colors hover:text-ink"
            >
              <Pause className="size-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Linear Material progress track */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface3">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Play Stage */}
      <main className="flex min-h-0 flex-1 flex-col justify-between px-4 pb-4 pt-4">
        {/* Question Display Surface */}
        <section
          aria-live="polite"
          className={cn(
            'flex flex-1 flex-col items-center justify-center rounded-[28px] border px-5 py-6 text-center transition-colors',
            feedback?.status === 'correct'
              ? 'border-emerald-500/50 bg-emerald-500/10'
              : feedback?.status === 'wrong'
                ? 'border-rose-500/50 bg-rose-500/10'
                : 'border-hairline bg-surface2',
          )}
        >
          <p className="text-[12px] font-semibold text-ink3">
            {OP_NAME_BY_ID[question.op]} ·{' '}
            <span className={COMPLEXITY_META[question.complexity].colorClass}>
              {COMPLEXITY_META[question.complexity].label}
            </span>
          </p>

          {question.promptHint && (
            <p className="mt-1 text-[12.5px] font-medium text-ink2">{question.promptHint}</p>
          )}

          <p className="mt-3 text-[34px] font-bold leading-tight tracking-tight text-ink tabular-nums sm:text-[38px]">
            {question.expression}
          </p>

          {/* Answer Input Display (Keypad mode) */}
          {settings.inputMode === 'keypad' && (
            <div className="mt-5 flex min-h-[54px] w-full max-w-[240px] items-center justify-center rounded-2xl border border-hairline bg-surface px-4">
              <span
                className={cn(
                  'text-[26px] font-bold tracking-wide tabular-nums',
                  inputValue ? 'text-ink' : 'text-ink3/55',
                )}
              >
                {inputValue || '?'}
              </span>
            </div>
          )}

          {/* Feedback Line */}
          <div className="mt-3 min-h-[22px]">
            {feedback?.status === 'correct' && (
              <p className="flex items-center justify-center gap-1.5 text-[13.5px] font-bold text-emerald-600 dark:text-emerald-400">
                <Check className="size-4" aria-hidden="true" />
                Correct!
              </p>
            )}
            {feedback?.status === 'wrong' && (
              <p className="flex items-center justify-center gap-1.5 text-[13.5px] font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                <X className="size-4" aria-hidden="true" />
                Answer: {feedback.expected}
              </p>
            )}
          </div>
        </section>

        {/* Bottom Android Input Zone */}
        <section className="mt-4 shrink-0">
          {settings.inputMode === 'keypad' ? (
            <div
              role="group"
              aria-label="Android numeric keypad"
              className="grid grid-cols-4 gap-2"
            >
              {['1', '2', '3'].map((digit) => (
                <KeypadKey key={digit} label={digit} disabled={locked} onClick={() => onAppendKey(digit)} />
              ))}
              <KeypadKey
                label="Backspace"
                icon={<Delete className="size-5" aria-hidden="true" />}
                tone="muted"
                disabled={locked}
                onClick={onBackspace}
              />

              {['4', '5', '6'].map((digit) => (
                <KeypadKey key={digit} label={digit} disabled={locked} onClick={() => onAppendKey(digit)} />
              ))}
              <KeypadKey label="C" tone="muted" disabled={locked} onClick={onClearInput} />

              {['7', '8', '9'].map((digit) => (
                <KeypadKey key={digit} label={digit} disabled={locked} onClick={() => onAppendKey(digit)} />
              ))}
              <KeypadKey
                label="±"
                tone="muted"
                disabled={locked}
                onClick={onToggleSign}
              />

              <KeypadKey
                label="."
                tone="muted"
                disabled={locked}
                onClick={() => onAppendKey('.')}
              />
              <KeypadKey label="0" disabled={locked} onClick={() => onAppendKey('0')} />
              <button
                type="button"
                disabled={locked || inputValue.trim() === '' || inputValue === '-' || inputValue === '.' || inputValue === '-.' || !Number.isFinite(Number(inputValue))}
                onClick={onSubmitKeypad}
                className="tap col-span-2 flex min-h-[52px] items-center justify-center gap-2 rounded-[18px] bg-accent text-[15px] font-bold text-white shadow-md shadow-accent/25 transition-all hover:brightness-110 disabled:opacity-45"
              >
                <Check className="size-5" aria-hidden="true" />
                Check
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {choices.map((val) => {
                const isAnswer = feedback !== null && val === feedback.expected;
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={locked}
                    onClick={() => onSelectChoice(val)}
                    className={cn(
                      'tap min-h-[64px] rounded-[22px] border text-[22px] font-bold tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-accent',
                      isAnswer
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                        : 'border-hairline bg-surface2 text-ink hover:bg-surface3',
                    )}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Pause Overlay */}
      {paused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="math-pause-title"
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 px-5 backdrop-blur-sm"
        >
          <div className="w-full max-w-[310px] rounded-[28px] border border-hairline bg-surface2 p-6 shadow-2xl">
            <h2 id="math-pause-title" className="text-[19px] font-bold text-ink">
              Practice paused
            </h2>
            <p className="mt-1 text-[13px] text-ink2 tabular-nums">
              Question {index + 1} of {total} · {correctCount} correct
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="tap flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[14.5px] font-bold text-white"
              >
                <Play className="size-4 fill-current" aria-hidden="true" />
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="tap flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-surface3 text-[14px] font-semibold text-ink"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                New Set
              </button>
              <button
                type="button"
                onClick={onExitToSetup}
                className="tap flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-hairline bg-surface text-[14px] font-semibold text-ink2"
              >
                <Settings2 className="size-4" aria-hidden="true" />
                Change Setup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface KeypadKeyProps {
  label: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'muted';
  disabled: boolean;
  onClick: () => void;
}

function KeypadKey({ label, icon, tone = 'default', disabled, onClick }: KeypadKeyProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'tap flex min-h-[52px] items-center justify-center rounded-[18px] border border-hairline text-[20px] font-bold tabular-nums transition-colors disabled:opacity-45',
        tone === 'muted'
          ? 'bg-surface3 text-ink2 hover:text-ink'
          : 'bg-surface2 text-ink hover:bg-surface3',
      )}
    >
      {icon ?? label}
    </button>
  );
}
