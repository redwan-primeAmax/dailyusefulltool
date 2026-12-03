import { ArrowRight, Home, RotateCcw } from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import {
  BRAIN_DOMAINS,
  getScoreTier,
  type BrainLanguage,
  type DomainTestResult,
} from '../brainPowerModel';
import { DOMAIN_COPY, INSIGHT_TEXT, TIER_LABELS, tr } from '../brainPowerI18n';
import { TrialCurveChart } from '../charts/TrialCurveChart';
import { SplitBarsChart } from '../charts/DiagnosticCharts';

export interface TestReportViewProps {
  result: DomainTestResult;
  previousScore?: number;
  language: BrainLanguage;
  checkupStep?: { current: number; total: number } | null;
  onNextCheckup?: () => void;
  onRetake: () => void;
  onBackHub: () => void;
}

export function TestReportView({
  result,
  previousScore,
  language,
  checkupStep,
  onNextCheckup,
  onRetake,
  onBackHub,
}: TestReportViewProps) {
  const { frame } = useResponsive();
  const meta = BRAIN_DOMAINS.find((d) => d.id === result.domain)!;
  const copy = DOMAIN_COPY[language][result.domain];
  const tier = getScoreTier(result.score);
  const delta = previousScore !== undefined ? result.score - previousScore : null;
  const isFinalCheckupStep = Boolean(checkupStep && checkupStep.current >= checkupStep.total);

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      {/* Header */}
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/92 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-ink3">{tr(language, 'testResultTitle')}</p>
            <h1 className="truncate text-[18px] font-bold text-ink">{copy.name}</h1>
          </div>
          {checkupStep && (
            <span className="shrink-0 text-[12px] font-bold text-accent tabular-nums">
              {tr(language, 'checkupProgress', { curr: checkupStep.current, total: checkupStep.total })}
            </span>
          )}
        </div>
      </header>

      <main className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6 pt-4">
        {/* Hero Score Card */}
        <section className="rounded-3xl border border-hairline bg-surface2 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[12px] font-semibold text-ink3">{copy.tagline}</p>
              <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                <span
                  data-testid="test-report-score"
                  className="text-[44px] font-extrabold leading-none tracking-tight text-ink"
                >
                  {result.score}
                </span>
                <span className="text-[14px] font-semibold text-ink3">/ 100</span>
                {delta !== null && (
                  <span
                    className={cn(
                      'text-[13px] font-bold',
                      delta >= 0 ? 'text-emerald-500' : 'text-amber-500',
                    )}
                  >
                    {delta >= 0 ? `+${delta}` : delta}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] font-bold" style={{ color: meta.color }}>
                {TIER_LABELS[language][tier]}
              </p>
            </div>

            <div className="space-y-1.5 text-right text-[12.5px] tabular-nums">
              <div>
                <p className="font-bold text-ink">
                  {language === 'bn' && result.headlineValueBn ? result.headlineValueBn : result.headlineValue}
                </p>
                <p className="text-[11px] text-ink3">{language === 'bn' ? 'মূল পরিমাপ' : 'Key metric'}</p>
              </div>
              <div>
                <p className="font-bold text-ink">{result.accuracyPct}%</p>
                <p className="text-[11px] text-ink3">{tr(language, 'correctLabel')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Custom Zero-Library Interactive Trial Curve Graph */}
        <section className="rounded-3xl border border-hairline bg-surface2 p-4">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <h2 className="text-[14px] font-bold text-ink">{tr(language, 'trialChartTitle')}</h2>
            <span className="text-[11px] text-ink3 tabular-nums">
              {result.trials.length} {language === 'bn' ? 'ধাপ' : 'pts'}
            </span>
          </div>
          <TrialCurveChart trials={result.trials} accentColor={meta.color} language={language} />
          <p className="mt-2 text-[11.5px] text-ink3">{tr(language, 'trialChartHint')}</p>
        </section>

        {/* Sub-skill Diagnostic Bars Graph */}
        <section className="rounded-[24px] border border-hairline bg-surface2 p-4">
          <h2 className="mb-3 text-[14px] font-bold text-ink">{tr(language, 'breakdownTitle')}</h2>
          <SplitBarsChart metrics={result.subMetrics} language={language} />
        </section>

        {/* Plain-Language Strength & Actionable Tip */}
        <section className="space-y-2 rounded-[24px] border border-hairline bg-surface2 p-4 text-[13px] leading-relaxed">
          <p className="font-semibold text-ink">
            {INSIGHT_TEXT[language][result.strengthKey] ?? ''}
          </p>
          <p className="border-t border-hairline pt-2 text-ink2">
            {INSIGHT_TEXT[language][result.tipKey] ?? ''}
          </p>
        </section>
      </main>

      {/* Bottom Thumb CTA */}
      <footer className="shrink-0 border-t border-hairline bg-surface/95 px-4 py-3 backdrop-blur-xl">
        {checkupStep && onNextCheckup ? (
          <button
            type="button"
            data-testid="next-checkup-btn"
            onClick={onNextCheckup}
            className="tap flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-bold text-white shadow-lg shadow-accent/20"
          >
            <span>
              {isFinalCheckupStep
                ? tr(language, 'finishCheckupBtn')
                : tr(language, 'nextCheckupBtn', {
                    curr: checkupStep.current + 1,
                    total: checkupStep.total,
                  })}
            </span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRetake}
              className="tap flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-hairline bg-surface2 text-[14px] font-bold text-ink"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>{tr(language, 'retakeBtn')}</span>
            </button>
            <button
              type="button"
              onClick={onBackHub}
              className="tap flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-accent text-[14px] font-bold text-white"
            >
              <Home className="size-4" aria-hidden="true" />
              <span>{tr(language, 'backToHub')}</span>
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
