import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Toggle } from '../../../components/ui/controls';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import {
  COMPLEXITY_META,
  OP_LIST,
  type InputMode,
  type MathComplexity,
  type MathOpId,
  type MathPracticeSettings,
  type OpConfig,
  type TimerPreset,
} from '../mathPracticeTypes';

const COMPLEXITIES: readonly MathComplexity[] = ['easy', 'medium', 'hard', 'extreme'];
const QUESTION_COUNTS = [10, 15, 20, 30] as const;
const TIMER_OPTIONS: { value: TimerPreset; label: string }[] = [
  { value: 0, label: 'Untimed' },
  { value: 60, label: '60s' },
  { value: 120, label: '2m' },
  { value: 180, label: '3m' },
];
const INPUT_OPTIONS: { value: InputMode; label: string }[] = [
  { value: 'keypad', label: 'Android Keypad' },
  { value: 'choices', label: '4 Choices' },
];

export interface MathStartScreenProps {
  settings: MathPracticeSettings;
  onUpdate: (patch: Partial<MathPracticeSettings>) => void;
  onStart: () => void;
}

export function MathStartScreen({ settings, onUpdate, onStart }: MathStartScreenProps) {
  const { frame } = useResponsive();
  const [expandedOp, setExpandedOp] = useState<MathOpId | null>('addition');

  const enabledCount = OP_LIST.filter((op) => settings.ops[op.id].enabled).length;

  const updateOp = (opId: MathOpId, patch: Partial<OpConfig>) => {
    const current = settings.ops[opId];
    // Prevent disabling the very last enabled operation
    if (patch.enabled === false && current.enabled && enabledCount <= 1) {
      return;
    }
    const nextOps: Record<MathOpId, OpConfig> = {
      ...settings.ops,
      [opId]: { ...current, ...patch },
    };
    onUpdate({ ops: nextOps });
    if (patch.enabled === true) {
      setExpandedOp(opId);
    }
  };

  const applyComplexityToAll = (complexity: MathComplexity) => {
    const nextOps = { ...settings.ops };
    for (const op of OP_LIST) {
      nextOps[op.id] = { ...nextOps[op.id], complexity };
    }
    onUpdate({ ops: nextOps });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      {/* Android Material 3 Top App Bar */}
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/94 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[20px] font-bold tracking-tight text-ink">Math Practice</h1>
          <div className="flex items-center gap-1.5 text-amber-500">
            <Flame className="size-4.5" aria-hidden="true" />
            <span className="text-[14px] font-bold tabular-nums">{settings.streak}d</span>
          </div>
        </div>
      </header>

      {/* Scrollable Android Configuration Body */}
      <main className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6 pt-4">
        {/* Compact Stats Overview Card */}
        <section
          aria-label="Practice stats"
          className="grid grid-cols-3 divide-x divide-hairline rounded-[24px] border border-hairline bg-surface2 py-3.5 text-center tabular-nums"
        >
          <div>
            <p className="text-[20px] font-bold text-ink">{settings.streak}</p>
            <p className="text-[11px] text-ink3">Day streak</p>
          </div>
          <div>
            <p className="text-[20px] font-bold text-ink">{settings.totalSolved}</p>
            <p className="text-[11px] text-ink3">Solved</p>
          </div>
          <div>
            <p className="text-[20px] font-bold text-ink">{settings.bestAccuracy}%</p>
            <p className="text-[11px] text-ink3">Best score</p>
          </div>
        </section>

        {/* Quick Global Complexity Preset */}
        <section
          aria-labelledby="math-quick-complexity"
          className="rounded-[24px] border border-hairline bg-surface2 p-4"
        >
          <h2 id="math-quick-complexity" className="text-[14px] font-bold text-ink">
            Complexity preset
          </h2>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {COMPLEXITIES.map((level) => {
              const allMatch = OP_LIST.filter((o) => settings.ops[o.id].enabled).every(
                (o) => settings.ops[o.id].complexity === level,
              );
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => applyComplexityToAll(level)}
                  className={cn(
                    'tap min-h-[40px] rounded-2xl text-[12.5px] font-semibold transition-colors',
                    allMatch
                      ? 'bg-accent text-white shadow-sm'
                      : 'bg-surface3 text-ink2 hover:text-ink',
                  )}
                >
                  {COMPLEXITY_META[level].label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Per-Operation Config Cards */}
        <section aria-labelledby="math-ops-heading" className="space-y-2.5">
          <div className="flex items-baseline justify-between px-1">
            <h2 id="math-ops-heading" className="text-[14.5px] font-bold text-ink">
              Operations
            </h2>
            <span className="text-[12px] text-ink3 tabular-nums">
              {enabledCount} active
            </span>
          </div>

          {OP_LIST.map((op) => {
            const cfg = settings.ops[op.id];
            const isExpanded = expandedOp === op.id;
            const summaryText = op.hasTwoDigits
              ? `${cfg.digitsA}d ${op.symbol} ${cfg.digitsB}d · ${COMPLEXITY_META[cfg.complexity].label}`
              : `${cfg.digitsA}d · ${COMPLEXITY_META[cfg.complexity].label}`;

            return (
              <div
                key={op.id}
                className={cn(
                  'overflow-hidden rounded-[22px] border transition-colors',
                  cfg.enabled
                    ? 'border-hairline bg-surface2'
                    : 'border-hairline/60 bg-surface2/55',
                )}
              >
                {/* Operation Header Row */}
                <div className="flex items-center gap-3 px-3.5 py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedOp(isExpanded ? null : op.id)}
                    aria-expanded={isExpanded}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className={cn(
                        'grid size-10 shrink-0 place-items-center rounded-2xl text-[16px] font-bold tabular-nums',
                        cfg.enabled
                          ? 'bg-accentsoft text-accent'
                          : 'bg-surface3 text-ink3',
                      )}
                    >
                      {op.symbol}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-[14.5px] font-semibold', cfg.enabled ? 'text-ink' : 'text-ink2')}>
                        {op.name}
                      </p>
                      <p className="truncate text-[12px] text-ink3 tabular-nums">
                        {cfg.enabled ? summaryText : 'Off'}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="size-4 shrink-0 text-ink3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="size-4 shrink-0 text-ink3" aria-hidden="true" />
                    )}
                  </button>

                  <Toggle
                    label={`Enable ${op.name}`}
                    checked={cfg.enabled}
                    onChange={(enabled) => updateOp(op.id, { enabled })}
                  />
                </div>

                {/* Expanded Per-Operation Digit & Complexity Controls */}
                {isExpanded && (
                  <div className="space-y-3.5 border-t border-hairline bg-surface/45 px-4 py-3.5">
                    {/* Complexity level for this specific operation */}
                    <div>
                      <div className="mb-1.5 flex items-baseline justify-between gap-2">
                        <span className="text-[12px] font-semibold text-ink2">
                          Number complexity
                        </span>
                        <span
                          className={cn(
                            'text-[11.5px] font-semibold tabular-nums',
                            COMPLEXITY_META[cfg.complexity].colorClass,
                          )}
                        >
                          e.g. {op.exampleHint[cfg.complexity]}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {COMPLEXITIES.map((level) => {
                          const active = cfg.complexity === level;
                          return (
                            <button
                              key={level}
                              type="button"
                              onClick={() => updateOp(op.id, { complexity: level, enabled: true })}
                              className={cn(
                                'tap min-h-[38px] rounded-xl text-[12px] font-semibold transition-colors',
                                active
                                  ? 'bg-accent text-white'
                                  : 'bg-surface3 text-ink2 hover:text-ink',
                              )}
                            >
                              {COMPLEXITY_META[level].label}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-1.5 text-[11.5px] text-ink3">
                        {COMPLEXITY_META[cfg.complexity].shortDesc}
                      </p>
                    </div>

                    {/* Operand Digit Pickers */}
                    <div
                      className={cn(
                        'grid gap-3',
                        op.hasTwoDigits ? 'grid-cols-2' : 'grid-cols-1',
                      )}
                    >
                      <div>
                        <p className="mb-1.5 text-[12px] font-semibold text-ink2">
                          {op.digitsALabel}
                        </p>
                        <div className="flex gap-1.5">
                          {op.digitsAOptions.map((d) => {
                            const active = cfg.digitsA === d;
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() => updateOp(op.id, { digitsA: d, enabled: true })}
                                className={cn(
                                  'tap min-h-[38px] flex-1 rounded-xl text-[12.5px] font-bold transition-colors tabular-nums',
                                  active
                                    ? 'bg-accentsoft text-accent ring-1 ring-accent/50'
                                    : 'bg-surface3 text-ink2 hover:text-ink',
                                )}
                              >
                                {d}d
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {op.hasTwoDigits && (
                        <div>
                          <p className="mb-1.5 text-[12px] font-semibold text-ink2">
                            {op.digitsBLabel}
                          </p>
                          <div className="flex gap-1.5">
                            {op.digitsBOptions.map((d) => {
                              const active = cfg.digitsB === d;
                              return (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => updateOp(op.id, { digitsB: d, enabled: true })}
                                  className={cn(
                                    'tap min-h-[38px] flex-1 rounded-xl text-[12.5px] font-bold transition-colors tabular-nums',
                                    active
                                      ? 'bg-accentsoft text-accent ring-1 ring-accent/50'
                                      : 'bg-surface3 text-ink2 hover:text-ink',
                                  )}
                                >
                                  {d}d
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Session Options Card */}
        <section
          aria-labelledby="math-session-settings"
          className="space-y-4 rounded-[24px] border border-hairline bg-surface2 p-4"
        >
          <div className="flex items-center gap-2 text-ink">
            <SlidersHorizontal className="size-4 text-ink3" aria-hidden="true" />
            <h2 id="math-session-settings" className="text-[14.5px] font-bold">
              Session setup
            </h2>
          </div>

          {/* Question count */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold text-ink2">Questions</p>
              <span className="text-[12px] text-ink3 tabular-nums">
                {settings.questionCount} problems
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {QUESTION_COUNTS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onUpdate({ questionCount: count })}
                  className={cn(
                    'tap min-h-[38px] rounded-xl text-[13px] font-semibold tabular-nums transition-colors',
                    settings.questionCount === count
                      ? 'bg-accentsoft text-accent ring-1 ring-accent/40'
                      : 'bg-surface3 text-ink2 hover:text-ink',
                  )}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {/* Input Style */}
          <div>
            <p className="mb-2 text-[12px] font-semibold text-ink2">Answer input</p>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-surface3 p-1">
              {INPUT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdate({ inputMode: opt.value })}
                  className={cn(
                    'tap min-h-[38px] rounded-xl text-[12.5px] font-semibold transition-colors',
                    settings.inputMode === opt.value
                      ? 'bg-surface2 text-ink shadow-sm'
                      : 'text-ink3 hover:text-ink2',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Timer Preset */}
          <div>
            <p className="mb-2 text-[12px] font-semibold text-ink2">Timer</p>
            <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-surface3 p-1">
              {TIMER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdate({ timerSec: opt.value })}
                  className={cn(
                    'tap min-h-[38px] rounded-xl text-[12.5px] font-semibold tabular-nums transition-colors',
                    settings.timerSec === opt.value
                      ? 'bg-surface2 text-ink shadow-sm'
                      : 'text-ink3 hover:text-ink2',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="divide-y divide-hairline border-t border-hairline pt-2">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-2.5">
                {settings.soundEnabled ? (
                  <Volume2 className="size-4 text-accent" aria-hidden="true" />
                ) : (
                  <VolumeX className="size-4 text-ink3" aria-hidden="true" />
                )}
                <p className="text-[13.5px] font-medium text-ink">Sound effects</p>
              </div>
              <Toggle
                label="Toggle sound effects"
                checked={settings.soundEnabled}
                onChange={(soundEnabled) => onUpdate({ soundEnabled })}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2.5">
              <p className="text-[13.5px] font-medium text-ink">Allow negative answers</p>
              <Toggle
                label="Allow negative subtraction answers"
                checked={settings.allowNegatives}
                onChange={(allowNegatives) => onUpdate({ allowNegatives })}
              />
            </div>
          </div>
        </section>

      </main>

      {/* Pinned Android Material bottom action bar */}
      <footer className="shrink-0 border-t border-hairline bg-surface/95 px-4 py-3 backdrop-blur-xl">
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="tap flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-bold text-white shadow-lg shadow-accent/25 transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Play className="size-4.5 fill-current" aria-hidden="true" />
          Start Practice ({settings.questionCount} Qs)
        </button>
      </footer>
    </div>
  );
}
