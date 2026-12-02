import { Grid3X3, Minus, Pause, Play, Plus, RotateCcw, Settings2, Volume2, VolumeX } from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import {
  DEFAULT_GRID_SIZE,
  MAX_GRID_SIZE,
  MIN_GRID_SIZE,
  type DualNBackSettings,
  type NBackTrial,
} from '../dualNBackModel';

export type PressFeedback = 'idle' | 'hit' | 'false';

export interface DualNBackPlayProps {
  settings: DualNBackSettings;
  trial: NBackTrial | null;
  trialIndex: number;
  totalTrials: number;
  liveAccuracy: number;
  stimulusVisible: boolean;
  posFeedback: PressFeedback;
  audioFeedback: PressFeedback;
  paused: boolean;
  onPressPos: () => void;
  onPressAudio: () => void;
  onToggleSound: () => void;
  onUpdateGridSize: (gridSize: number) => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExitToSetup: () => void;
}

const GRID_CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export function DualNBackPlay({
  settings,
  trial,
  trialIndex,
  totalTrials,
  liveAccuracy,
  stimulusVisible,
  posFeedback,
  audioFeedback,
  paused,
  onPressPos,
  onPressAudio,
  onToggleSound,
  onUpdateGridSize,
  onPause,
  onResume,
  onRestart,
  onExitToSetup,
}: DualNBackPlayProps) {
  const { frame } = useResponsive();
  const isWarmup = trialIndex < settings.nLevel;
  const showPosChannel = settings.mode !== 'audio';
  const showAudioChannel = settings.mode !== 'position';
  const showLetterText = showAudioChannel && (settings.showLetterCue || !settings.soundEnabled);
  const progressPct = totalTrials > 0 ? Math.min(100, ((trialIndex + 1) / totalTrials) * 100) : 0;
  const gridSize = Math.max(MIN_GRID_SIZE, Math.min(MAX_GRID_SIZE, settings.gridSize ?? DEFAULT_GRID_SIZE));

  const accuracyTone =
    liveAccuracy >= 80
      ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-500'
      : liveAccuracy >= 50
        ? 'border-amber-500/30 bg-amber-500/12 text-amber-500'
        : 'border-rose-500/30 bg-rose-500/12 text-rose-500';

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-surface text-ink">
      {/* Top HUD with live accuracy */}
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/92 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-[16px] font-bold tracking-tight text-ink tabular-nums">
              {settings.nLevel}-Back
            </span>
            <span className="text-[12.5px] font-medium text-ink3 tabular-nums">
              · {Math.min(trialIndex + 1, totalTrials)}/{totalTrials}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              aria-label={`Live accuracy ${liveAccuracy}%`}
              data-testid="live-accuracy"
              className={cn(
                'flex h-10 items-center gap-1 rounded-xl border px-2.5 text-[12.5px] font-bold tabular-nums',
                accuracyTone,
              )}
            >
              <span className="text-[10.5px] font-semibold opacity-80">Acc</span>
              <span>{liveAccuracy}%</span>
            </div>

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
              aria-label="Pause game"
              className="tap grid size-10 place-items-center rounded-xl bg-surface2 text-ink2 transition-colors hover:text-ink"
            >
              <Pause className="size-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Progress track */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface3">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main stimulus arena */}
      <main className="flex min-h-0 flex-1 flex-col items-center justify-between px-3 pb-4 pt-3.5">
        {/* Status line (warmup vs active matching) */}
        <div className="min-h-[20px] text-center">
          {isWarmup ? (
            <p className="text-[12px] font-medium text-ink2 tabular-nums">
              Memorize — starts at {settings.nLevel + 1}
            </p>
          ) : (
            <p className="text-[12px] text-ink3 tabular-nums">
              {settings.nLevel} {settings.nLevel === 1 ? 'step' : 'steps'} back
            </p>
          )}
        </div>

        {/* 3x3 Spatial Grid + Letter Display */}
        <div className="flex w-full flex-col items-center gap-3">
          <div
            role="img"
            data-testid="nback-grid"
            aria-label={
              stimulusVisible && trial && showPosChannel
                ? `Active tile ${trial.position + 1}`
                : '3 by 3 memory grid'
            }
            style={{ width: `min(${gridSize}px, 100%, 46dvh)` }}
            className="grid aspect-square grid-cols-3 gap-2.5 rounded-[26px] border border-hairline bg-surface2 p-3 shadow-sm transition-[width] duration-150"
          >
            {GRID_CELLS.map((cell) => {
              const isLit =
                showPosChannel && stimulusVisible && trial !== null && trial.position === cell;
              return (
                <div
                  key={cell}
                  className={cn(
                    'relative grid place-items-center rounded-2xl border transition-all duration-150',
                    isLit
                      ? 'scale-[0.98] border-accent bg-accent shadow-[0_0_24px_rgba(14,165,233,0.4)]'
                      : 'border-hairline bg-surface3/80',
                  )}
                >
                  {cell === 4 && !isLit && (
                    <span
                      className="size-1.5 rounded-full bg-ink3/50"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Visual Letter Cue (shown when enabled or when audio is muted) */}
          {showLetterText && (
            <div className="flex h-11 min-w-[110px] items-center justify-center rounded-2xl border border-hairline bg-surface2 px-5">
              <span
                className={cn(
                  'text-[22px] font-bold tracking-[0.14em] transition-opacity duration-150 tabular-nums',
                  stimulusVisible && trial ? 'text-ink opacity-100' : 'text-ink3 opacity-25',
                )}
              >
                {stimulusVisible && trial ? trial.letter : '·'}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Thumb-Zone Match Buttons */}
        <div className="w-full max-w-[348px]">
          <div
            className={cn(
              'grid gap-3',
              showPosChannel && showAudioChannel ? 'grid-cols-2' : 'grid-cols-1',
            )}
          >
            {showPosChannel && (
              <MatchButton
                label="Position"
                shortcut="A"
                icon={<Grid3X3 className="size-5" aria-hidden="true" />}
                feedback={posFeedback}
                disabled={isWarmup || paused || !trial}
                onClick={onPressPos}
              />
            )}
            {showAudioChannel && (
              <MatchButton
                label="Sound"
                shortcut="L"
                icon={<Volume2 className="size-5" aria-hidden="true" />}
                feedback={audioFeedback}
                disabled={isWarmup || paused || !trial}
                onClick={onPressAudio}
              />
            )}
          </div>
        </div>
      </main>

      {/* Pause Overlay */}
      {paused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nback-pause-title"
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 px-5 backdrop-blur-sm"
        >
          <div className="w-full max-w-[310px] rounded-[28px] border border-hairline bg-surface2 p-6 shadow-2xl">
            <h2 id="nback-pause-title" className="text-[19px] font-bold text-ink">
              Session paused
            </h2>
            <p className="mt-1 text-[13px] text-ink2 tabular-nums">
              {settings.nLevel}-Back · {Math.min(trialIndex + 1, totalTrials)}/{totalTrials} · Acc {liveAccuracy}%
            </p>

            {/* Quick mid-session grid size control */}
            <div className="mt-4 rounded-2xl border border-hairline bg-surface p-3">
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="font-semibold text-ink2">Grid size</span>
                <span className="font-bold text-ink tabular-nums">{gridSize}px</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease grid size"
                  onClick={() => onUpdateGridSize(Math.max(MIN_GRID_SIZE, gridSize - 16))}
                  disabled={gridSize <= MIN_GRID_SIZE}
                  className="tap grid size-8 shrink-0 place-items-center rounded-xl bg-surface3 text-ink2 disabled:opacity-35"
                >
                  <Minus className="size-3.5" aria-hidden="true" />
                </button>
                <input
                  type="range"
                  aria-label="Grid size"
                  min={MIN_GRID_SIZE}
                  max={MAX_GRID_SIZE}
                  step={4}
                  value={gridSize}
                  onChange={(e) => onUpdateGridSize(Number(e.target.value))}
                  className="h-1.5 w-full flex-1 cursor-pointer accent-accent"
                />
                <button
                  type="button"
                  aria-label="Increase grid size"
                  onClick={() => onUpdateGridSize(Math.min(MAX_GRID_SIZE, gridSize + 16))}
                  disabled={gridSize >= MAX_GRID_SIZE}
                  className="tap grid size-8 shrink-0 place-items-center rounded-xl bg-surface3 text-ink2 disabled:opacity-35"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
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
                Restart Round
              </button>
              <button
                type="button"
                onClick={onExitToSetup}
                className="tap flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-hairline bg-surface text-[14px] font-semibold text-ink2"
              >
                <Settings2 className="size-4" aria-hidden="true" />
                Back to Setup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MatchButtonProps {
  label: string;
  shortcut: string;
  icon: React.ReactNode;
  feedback: PressFeedback;
  disabled: boolean;
  onClick: () => void;
}

function MatchButton({ label, shortcut, icon, feedback, disabled, onClick }: MatchButtonProps) {
  const feedbackStyle =
    feedback === 'hit'
      ? 'border-emerald-500/70 bg-emerald-500/20 text-emerald-500'
      : feedback === 'false'
        ? 'border-rose-500/70 bg-rose-500/20 text-rose-500'
        : 'border-hairline bg-surface2 text-ink hover:bg-surface3';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'tap flex min-h-[66px] flex-col items-center justify-center gap-1 rounded-[22px] border px-3 py-2.5 transition-all focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-45',
        feedbackStyle,
      )}
    >
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-[15px] font-bold">{label}</span>
      </div>
      <span className="text-[11px] font-medium opacity-70">
        {feedback === 'hit' ? 'Match!' : feedback === 'false' ? 'No match' : `Key ${shortcut}`}
      </span>
    </button>
  );
}
