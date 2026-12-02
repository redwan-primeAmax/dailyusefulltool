import { ArrowDown, ArrowUp, Flame, Play, Settings2, Trophy } from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import type { DualNBackSettings, ModalityStats, SessionSummary } from '../dualNBackModel';

export interface DualNBackResultProps {
  summary: SessionSummary;
  settings: DualNBackSettings;
  onPlayAgain: (nextNLevel?: number) => void;
  onBackToSetup: () => void;
}

export function DualNBackResult({
  summary,
  settings,
  onPlayAgain,
  onBackToSetup,
}: DualNBackResultProps) {
  const { frame } = useResponsive();
  const showPos = summary.mode !== 'audio';
  const showAudio = summary.mode !== 'position';

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/92 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-[19px] font-bold tracking-tight text-ink">Round Complete</h1>
            <p className="text-[12px] text-ink3 tabular-nums">
              {summary.nLevel}-Back · {summary.totalTrials} trials
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-amber-400">
            <Flame className="size-4.5" aria-hidden="true" />
            <span className="text-[14px] font-bold tabular-nums">{settings.streak}d</span>
          </div>
        </div>
      </header>

      <main className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-28 pt-5">
        {/* Accuracy Hero */}
        <section className="rounded-[26px] border border-hairline bg-surface2 p-5 text-center">
          <div className="mx-auto mb-3 grid size-13 place-items-center rounded-2xl bg-accentsoft text-accent">
            <Trophy className="size-6" aria-hidden="true" />
          </div>
          <p className="text-[12.5px] font-semibold text-ink3">Combined accuracy</p>
          <p className="mt-1 text-[44px] font-bold leading-none tracking-tight text-ink tabular-nums">
            {summary.combinedAccuracy}%
          </p>
          <p className="mt-2 text-[12.5px] text-ink2">
            {summary.combinedAccuracy >= 80
              ? 'Sharp focus — working memory locked in.'
              : summary.combinedAccuracy >= 60
                ? 'Solid round — stay steady and build rhythm.'
                : 'Warm-up complete — try another pass.'}
          </p>
        </section>

        {/* Adaptive Level Suggestion */}
        {settings.adaptiveLevel && summary.recommendLevelUp && (
          <section className="flex items-center justify-between gap-3 rounded-[22px] border border-emerald-500/35 bg-emerald-500/10 p-4">
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-ink">
                Ready for {summary.nLevel + 1}-Back
              </p>
              <p className="text-[12px] text-ink2">
                You scored 80%+ on {summary.nLevel}-Back.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onPlayAgain(summary.nLevel + 1)}
              className="tap flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-[13px] font-bold text-slate-950"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
              {summary.nLevel + 1}-Back
            </button>
          </section>
        )}

        {settings.adaptiveLevel && summary.recommendLevelDown && (
          <section className="flex items-center justify-between gap-3 rounded-[22px] border border-amber-500/35 bg-amber-500/10 p-4">
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-ink">
                Try {summary.nLevel - 1}-Back
              </p>
              <p className="text-[12px] text-ink2">
                Step down one level to build accuracy first.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onPlayAgain(summary.nLevel - 1)}
              className="tap flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-[13px] font-bold text-slate-950"
            >
              <ArrowDown className="size-4" aria-hidden="true" />
              {summary.nLevel - 1}-Back
            </button>
          </section>
        )}

        {/* Per-channel breakdown */}
        <section
          className={cn(
            'grid gap-3',
            showPos && showAudio ? 'grid-cols-2' : 'grid-cols-1',
          )}
        >
          {showPos && <ChannelCard title="Position" stats={summary.position} />}
          {showAudio && <ChannelCard title="Sound" stats={summary.audio} />}
        </section>

        {/* Actions */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={() => onPlayAgain()}
            className="tap flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-bold text-white shadow-lg shadow-accent/25"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Play {settings.nLevel}-Back Again
          </button>
          <button
            type="button"
            onClick={onBackToSetup}
            className="tap flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-hairline bg-surface2 text-[14px] font-semibold text-ink"
          >
            <Settings2 className="size-4" aria-hidden="true" />
            Back to Start Screen
          </button>
        </div>
      </main>
    </div>
  );
}

function ChannelCard({ title, stats }: { title: string; stats: ModalityStats }) {
  return (
    <div className="rounded-[22px] border border-hairline bg-surface2 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[13.5px] font-bold text-ink">{title}</h2>
        <span className="text-[18px] font-bold text-accent tabular-nums">{stats.accuracy}%</span>
      </div>
      <dl className="mt-3 space-y-1.5 text-[12px] tabular-nums">
        <div className="flex items-center justify-between">
          <dt className="text-ink3">Hits</dt>
          <dd className="font-semibold text-emerald-400">{stats.hits}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink3">Missed</dt>
          <dd className="font-semibold text-amber-400">{stats.misses}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink3">False taps</dt>
          <dd className="font-semibold text-rose-400">{stats.falseAlarms}</dd>
        </div>
      </dl>
    </div>
  );
}
