import { Flame, Minus, Play, Plus, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { Toggle } from '../../../components/ui/controls';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import {
  DEFAULT_GRID_SIZE,
  MAX_GRID_SIZE,
  MIN_GRID_SIZE,
  SPEED_MS,
  type DualNBackMode,
  type DualNBackSettings,
  type SpeedPreset,
} from '../dualNBackModel';

const STEP_OPTIONS = [1, 2, 3, 4, 5, 6] as const;
const TRIAL_OPTIONS = [15, 20, 25, 30] as const;
const MODE_OPTIONS: { id: DualNBackMode; label: string }[] = [
  { id: 'dual', label: 'Dual' },
  { id: 'position', label: 'Position' },
  { id: 'audio', label: 'Sound' },
];
const SPEED_OPTIONS: { id: SpeedPreset; label: string }[] = [
  { id: 'fast', label: 'Fast' },
  { id: 'normal', label: 'Normal' },
  { id: 'relaxed', label: 'Relaxed' },
];

export interface DualNBackStartProps {
  settings: DualNBackSettings;
  onUpdate: (patch: Partial<DualNBackSettings>) => void;
  onStart: () => void;
}

/**
 * Android-native Starting Screen for Dual N-Back:
 * 1. Top Streak Hero
 * 2. Steps Back (N-Back) Selector
 * 3. Sound On/Off Control
 * 4. Extra Session Settings
 * 5. Primary Start CTA
 */
export function DualNBackStart({ settings, onUpdate, onStart }: DualNBackStartProps) {
  const { frame } = useResponsive();

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      {/* Compact Android top bar */}
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/92 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[20px] font-bold tracking-tight text-ink">Dual N-Back</h1>
          <span className="text-[12px] font-semibold text-ink2 tabular-nums">
            Best {settings.highestN}-Back
          </span>
        </div>
      </header>

      {/* Scrollable setup body */}
      <main className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6 pt-4">
        {/* 1. Prominent Streak Card at the very top */}
        <section
          aria-label="Current streak"
          className="overflow-hidden rounded-[24px] border border-hairline bg-surface2 p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-400">
                <Flame className="size-7" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[12px] font-semibold text-ink3">Current streak</p>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-[32px] font-bold leading-none tracking-tight text-ink tabular-nums">
                    {settings.streak}
                  </span>
                  <span className="text-[13px] font-medium text-ink2">
                    {settings.streak === 1 ? 'day' : 'days'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-right tabular-nums">
              <div>
                <p className="text-[16px] font-bold text-ink">{settings.bestStreak}</p>
                <p className="text-[11px] text-ink3">Best</p>
              </div>
              <div>
                <p className="text-[16px] font-bold text-ink">{settings.totalSessions}</p>
                <p className="text-[11px] text-ink3">Played</p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Steps back (N-Back) selector */}
        <section
          aria-labelledby="nback-steps-heading"
          className="rounded-[24px] border border-hairline bg-surface2 p-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="nback-steps-heading" className="text-[15px] font-bold text-ink">
              Steps back
            </h2>
            <span className="text-[13px] font-bold text-accent tabular-nums">
              {settings.nLevel}-Back
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Select N-Back steps"
            className="mt-3.5 grid grid-cols-6 gap-2"
          >
            {STEP_OPTIONS.map((step) => {
              const active = settings.nLevel === step;
              return (
                <button
                  key={step}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`${step}-Back (${step} ${step === 1 ? 'step' : 'steps'} back)`}
                  onClick={() => onUpdate({ nLevel: step })}
                  className={cn(
                    'tap flex min-h-[46px] flex-col items-center justify-center rounded-2xl text-[15px] font-bold transition-colors tabular-nums focus-visible:outline-2 focus-visible:outline-accent',
                    active
                      ? 'bg-accent text-white shadow-sm'
                      : 'bg-surface3 text-ink2 hover:text-ink',
                  )}
                >
                  {step}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Sound On / Off */}
        <section
          aria-label="Audio preference"
          className="rounded-[24px] border border-hairline bg-surface2 px-4 py-3.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface3 text-accent">
                {settings.soundEnabled ? (
                  <Volume2 className="size-5" aria-hidden="true" />
                ) : (
                  <VolumeX className="size-5 text-ink3" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-semibold text-ink">Sound</p>
                <p className="truncate text-[12px] text-ink3">
                  {settings.soundEnabled ? 'On' : 'Off'}
                </p>
              </div>
            </div>
            <Toggle
              label="Toggle game sound"
              checked={settings.soundEnabled}
              onChange={(soundEnabled) => onUpdate({ soundEnabled })}
            />
          </div>
        </section>

        {/* 4. Additional Game Settings */}
        <section
          aria-labelledby="nback-more-settings"
          className="space-y-4 rounded-[24px] border border-hairline bg-surface2 p-4"
        >
          <div className="flex items-center gap-2 text-ink">
            <SlidersHorizontal className="size-4 text-ink3" aria-hidden="true" />
            <h2 id="nback-more-settings" className="text-[14.5px] font-bold">
              Session settings
            </h2>
          </div>

          {/* Modality mode */}
          <div>
            <p className="mb-2 text-[12px] font-semibold text-ink2">Mode</p>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-surface3 p-1">
              {MODE_OPTIONS.map((opt) => {
                const active = settings.mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ mode: opt.id })}
                    className={cn(
                      'tap min-h-[38px] rounded-xl text-[12.5px] font-semibold transition-colors whitespace-nowrap',
                      active ? 'bg-surface2 text-ink shadow-sm' : 'text-ink3 hover:text-ink2',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trials per round */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold text-ink2">Trials per round</p>
              <span className="text-[12px] font-semibold text-ink3 tabular-nums">
                {settings.trials} trials
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TRIAL_OPTIONS.map((count) => {
                const active = settings.trials === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onUpdate({ trials: count })}
                    className={cn(
                      'tap min-h-[38px] rounded-xl text-[13px] font-semibold transition-colors tabular-nums',
                      active
                        ? 'bg-accentsoft text-accent ring-1 ring-accent/40'
                        : 'bg-surface3 text-ink2 hover:text-ink',
                    )}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Speed preset */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold text-ink2">Pace</p>
              <span className="text-[12px] text-ink3 tabular-nums">
                {SPEED_MS[settings.speed].label}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-surface3 p-1">
              {SPEED_OPTIONS.map((opt) => {
                const active = settings.speed === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ speed: opt.id })}
                    className={cn(
                      'tap min-h-[38px] rounded-xl text-[12.5px] font-semibold transition-colors whitespace-nowrap',
                      active ? 'bg-surface2 text-ink shadow-sm' : 'text-ink3 hover:text-ink2',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid size */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold text-ink2">Grid size</p>
              <span className="text-[12px] font-semibold text-ink3 tabular-nums">
                {Math.round(((settings.gridSize ?? DEFAULT_GRID_SIZE) / DEFAULT_GRID_SIZE) * 100)}% ({settings.gridSize ?? DEFAULT_GRID_SIZE}px)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease grid size"
                onClick={() =>
                  onUpdate({
                    gridSize: Math.max(MIN_GRID_SIZE, (settings.gridSize ?? DEFAULT_GRID_SIZE) - 16),
                  })
                }
                disabled={(settings.gridSize ?? DEFAULT_GRID_SIZE) <= MIN_GRID_SIZE}
                className="tap grid size-9 shrink-0 place-items-center rounded-xl bg-surface3 text-ink2 transition-colors hover:text-ink disabled:opacity-35"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <input
                type="range"
                aria-label="Grid size"
                min={MIN_GRID_SIZE}
                max={MAX_GRID_SIZE}
                step={4}
                value={settings.gridSize ?? DEFAULT_GRID_SIZE}
                onChange={(e) => onUpdate({ gridSize: Number(e.target.value) })}
                className="h-2 w-full flex-1 cursor-pointer accent-accent"
              />
              <button
                type="button"
                aria-label="Increase grid size"
                onClick={() =>
                  onUpdate({
                    gridSize: Math.min(MAX_GRID_SIZE, (settings.gridSize ?? DEFAULT_GRID_SIZE) + 16),
                  })
                }
                disabled={(settings.gridSize ?? DEFAULT_GRID_SIZE) >= MAX_GRID_SIZE}
                className="tap grid size-9 shrink-0 place-items-center rounded-xl bg-surface3 text-ink2 transition-colors hover:text-ink disabled:opacity-35"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Visual letter cue & adaptive level */}
          <div className="divide-y divide-hairline border-t border-hairline pt-2">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <p className="text-[13.5px] font-medium text-ink">Show letter cue</p>
              <Toggle
                label="Show visual letter cue"
                checked={settings.showLetterCue}
                onChange={(showLetterCue) => onUpdate({ showLetterCue })}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2.5">
              <p className="text-[13.5px] font-medium text-ink">Adaptive suggestion</p>
              <Toggle
                label="Adaptive level suggestion"
                checked={settings.adaptiveLevel}
                onChange={(adaptiveLevel) => onUpdate({ adaptiveLevel })}
              />
            </div>
          </div>
        </section>
      </main>

      {/* Pinned Android bottom action bar */}
      <footer className="shrink-0 border-t border-hairline bg-surface/95 px-4 py-3 backdrop-blur-xl">
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="tap flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-bold text-white shadow-lg shadow-accent/25 transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Play className="size-4 fill-current" aria-hidden="true" />
          Start {settings.nLevel}-Back
        </button>
      </footer>
    </div>
  );
}
