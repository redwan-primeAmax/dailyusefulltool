import { CheckCircle2, Flame, Play, Settings2, Trophy, XCircle } from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import type { AnsweredRecord, MathPracticeSettings } from '../mathPracticeTypes';

export interface MathResultScreenProps {
  records: AnsweredRecord[];
  bestRunStreak: number;
  settings: MathPracticeSettings;
  onPracticeAgain: () => void;
  onBackToSetup: () => void;
}

export function MathResultScreen({
  records,
  bestRunStreak,
  settings,
  onPracticeAgain,
  onBackToSetup,
}: MathResultScreenProps) {
  const { frame } = useResponsive();
  const total = records.length;
  const correct = records.filter((r) => r.correct).length;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const totalMs = records.reduce((acc, r) => acc + r.elapsedMs, 0);
  const avgSec = total > 0 ? (totalMs / total / 1000).toFixed(1) : '0.0';
  const mistakes = records.filter((r) => !r.correct);

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/94 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-[19px] font-bold tracking-tight text-ink">Practice Complete</h1>
            <p className="text-[12px] text-ink3 tabular-nums">
              {correct} of {total} solved correctly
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
          <p className="text-[12.5px] font-semibold text-ink3">Accuracy</p>
          <p className="mt-1 text-[44px] font-bold leading-none tracking-tight text-ink tabular-nums">
            {accuracy}%
          </p>
          <p className="mt-2 text-[12.5px] text-ink2">
            {accuracy === 100
              ? 'Flawless run — step up the complexity or digits!'
              : accuracy >= 80
                ? 'Strong mental speed and accuracy.'
                : 'Good workout — review the misses below.'}
          </p>
        </section>

        {/* Key Metrics */}
        <section className="grid grid-cols-3 divide-x divide-hairline rounded-[22px] border border-hairline bg-surface2 py-3.5 text-center tabular-nums">
          <div>
            <p className="text-[18px] font-bold text-emerald-400">
              {correct}/{total}
            </p>
            <p className="text-[11px] text-ink3">Correct</p>
          </div>
          <div>
            <p className="text-[18px] font-bold text-ink">{avgSec}s</p>
            <p className="text-[11px] text-ink3">Avg / Q</p>
          </div>
          <div>
            <p className="text-[18px] font-bold text-amber-400">{bestRunStreak}</p>
            <p className="text-[11px] text-ink3">Best run</p>
          </div>
        </section>

        {/* Mistake Review */}
        {mistakes.length > 0 ? (
          <section className="rounded-[22px] border border-hairline bg-surface2 p-4">
            <h2 className="text-[13.5px] font-bold text-ink">
              Review mistakes ({mistakes.length})
            </h2>
            <ul className="mt-3 divide-y divide-hairline">
              {mistakes.map((m) => (
                <li
                  key={m.question.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-[13px] tabular-nums"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <XCircle className="size-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span className="truncate font-semibold text-ink">
                      {m.question.expression}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-rose-400 line-through">{m.userAnswer || '—'}</span>
                    <span className="mx-1.5 text-ink3">→</span>
                    <span className="font-bold text-emerald-400">{m.question.answer}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="flex items-center gap-3 rounded-[22px] border border-emerald-500/30 bg-emerald-500/10 p-4">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <p className="text-[13px] font-medium text-ink">
              Zero mistakes in this set. Try Hard or Extreme complexity next!
            </p>
          </section>
        )}

        {/* Actions */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onPracticeAgain}
            className="tap flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-bold text-white shadow-lg shadow-accent/25"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Practice Again
          </button>
          <button
            type="button"
            onClick={onBackToSetup}
            className="tap flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-hairline bg-surface2 text-[14px] font-semibold text-ink"
          >
            <Settings2 className="size-4" aria-hidden="true" />
            Configure Operations
          </button>
        </div>
      </main>
    </div>
  );
}
