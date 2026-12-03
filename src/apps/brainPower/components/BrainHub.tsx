import {
  Activity,
  Brain,
  Calculator,
  ChevronRight,
  Eye,
  GitBranch,
  Grid2X2,
  Play,
  ScanSearch,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import {
  BRAIN_DOMAINS,
  classifyArchetypeKey,
  computeBrainPowerIndex,
  computeProfileConfidence,
  type BrainDomain,
  type BrainLanguage,
  type BrainPowerState,
  type CheckupMode,
} from '../brainPowerModel';
import { ARCHETYPES, DOMAIN_COPY, tr } from '../brainPowerI18n';
import { RadarChart } from '../charts/RadarChart';

export const DOMAIN_ICONS: Record<BrainDomain, typeof Brain> = {
  workingMemory: Brain,
  focus: Eye,
  visualMemory: Grid2X2,
  reactionSpeed: Zap,
  logicReasoning: Sparkles,
  flexibility: GitBranch,
  visualSearch: ScanSearch,
  mentalFluency: Calculator,
};

export interface BrainHubProps {
  state: BrainPowerState;
  onToggleLanguage: (lang: BrainLanguage) => void;
  onStartCheckup: (mode: CheckupMode) => void;
  onStartSingle: (domain: BrainDomain) => void;
  onOpenProfile: () => void;
}

export function BrainHub({
  state,
  onToggleLanguage,
  onStartCheckup,
  onStartSingle,
  onOpenProfile,
}: BrainHubProps) {
  const { frame } = useResponsive();
  const lang = state.language;
  const index = computeBrainPowerIndex(state.domains);
  const { confidencePct, testedCount } = computeProfileConfidence(state.domains);
  const archetypeKey = classifyArchetypeKey(state.domains);
  const archetype = ARCHETYPES[lang][archetypeKey];

  const confidenceHint =
    testedCount === 0
      ? tr(lang, 'confidenceHintEmpty')
      : testedCount < BRAIN_DOMAINS.length
        ? tr(lang, 'confidenceHintPartial')
        : tr(lang, 'confidenceHintFull');

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      {/* Clean Single-Row Top Bar */}
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/94 px-4 pb-3 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-4',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[20px] font-bold tracking-tight text-ink whitespace-nowrap">
            {tr(lang, 'appTitle')}
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenProfile}
              className="tap flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-[12.5px] font-semibold text-ink2 transition-colors hover:bg-surface2 hover:text-ink whitespace-nowrap"
            >
              <Activity className="size-4 text-accent" aria-hidden="true" />
              <span>{tr(lang, 'profileTab')}</span>
            </button>

            <div
              role="group"
              aria-label="Language"
              className="flex items-center rounded-xl bg-surface2 p-0.5 text-[11.5px] font-bold"
            >
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={cn(
                  'tap min-h-[30px] rounded-lg px-2 transition-colors',
                  lang === 'en' ? 'bg-surface3 text-ink' : 'text-ink3',
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('bn')}
                className={cn(
                  'tap min-h-[30px] rounded-lg px-2 transition-colors',
                  lang === 'bn' ? 'bg-surface3 text-ink' : 'text-ink3',
                )}
              >
                বাংলা
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-8 pt-4">
        {/* Clean, Focused Brain Power Summary */}
        <section
          aria-label={tr(lang, 'brainIndex')}
          className="rounded-3xl border border-hairline bg-surface2 p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-ink3">{tr(lang, 'brainIndex')}</p>
              <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-[42px] font-extrabold leading-none tracking-tight text-ink">
                  {testedCount > 0 ? index : '—'}
                </span>
                <span className="text-[13px] font-semibold text-ink3">/ 100</span>
              </div>
              <p className="mt-2 text-[13.5px] font-bold text-accent">{archetype.name}</p>
            </div>

            <div className="text-right tabular-nums">
              <p className="text-[12px] font-medium text-ink3">{tr(lang, 'profileConfidence')}</p>
              <p className="mt-1.5 text-[24px] font-bold leading-none text-ink">{confidencePct}%</p>
              <p className="mt-1.5 text-[11.5px] text-ink3">
                {tr(lang, 'testedOf8', { n: testedCount })}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface3">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${Math.max(confidencePct, testedCount > 0 ? 6 : 2)}%` }}
              />
            </div>
            <p className="mt-2.5 text-[12px] leading-relaxed text-ink2">{confidenceHint}</p>
          </div>
        </section>

        {/* Primary & Quick Checkup CTAs — immediately visible above the fold */}
        <section className="space-y-2.5">
          <button
            type="button"
            data-testid="start-full-checkup"
            onClick={() => onStartCheckup('full8')}
            className="tap flex w-full items-center justify-between gap-3 rounded-2xl bg-accent px-4 py-3.5 text-left text-white shadow-md shadow-accent/20"
          >
            <div className="min-w-0">
              <p className="text-[15px] font-bold leading-snug">{tr(lang, 'fullCheckupTitle')}</p>
              <p className="mt-0.5 text-[12px] text-white/85">{tr(lang, 'fullCheckupSub')}</p>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/20">
              <Play className="size-4 fill-current" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            data-testid="start-quick-checkup"
            onClick={() => onStartCheckup('quick4')}
            className="tap flex w-full items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface2 px-4 py-3 text-left transition-colors hover:bg-surface3"
          >
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-ink">{tr(lang, 'quickCheckupTitle')}</p>
              <p className="mt-0.5 text-[12px] text-ink3">{tr(lang, 'quickCheckupSub')}</p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-ink3" aria-hidden="true" />
          </button>
        </section>

        {/* 8-Axis Interactive SVG Radar */}
        <section className="rounded-3xl border border-hairline bg-surface2 p-4">
          <h2 className="mb-2 text-[14px] font-bold text-ink">{tr(lang, 'radarTitle')}</h2>
          <RadarChart
            domains={state.domains}
            previousScores={
              state.checkups.length >= 2 ? state.checkups[state.checkups.length - 2]?.domainScores : undefined
            }
            language={lang}
            compact
          />
        </section>

        {/* All 8 Individual Cognitive Tests */}
        <section aria-labelledby="bp-individual-heading">
          <div className="mb-2.5 flex items-baseline justify-between px-0.5">
            <h2 id="bp-individual-heading" className="text-[14.5px] font-bold text-ink">
              {tr(lang, 'individualHeading')}
            </h2>
            <span className="text-[12px] text-ink3 tabular-nums">8</span>
          </div>

          <div className="divide-y divide-hairline overflow-hidden rounded-3xl border border-hairline bg-surface2">
            {BRAIN_DOMAINS.map((meta) => {
              const Icon = DOMAIN_ICONS[meta.id];
              const copy = DOMAIN_COPY[lang][meta.id];
              const rec = state.domains[meta.id];
              return (
                <button
                  key={meta.id}
                  type="button"
                  data-testid={`test-card-${meta.id}`}
                  onClick={() => onStartSingle(meta.id)}
                  className="tap flex min-h-[64px] w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-surface3/60"
                >
                  <span
                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface3"
                    style={{ color: meta.color }}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-bold text-ink">{copy.name}</p>
                    <p className="truncate text-[12px] text-ink3">{copy.tagline}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-right tabular-nums">
                    {rec ? (
                      <div>
                        <p className="text-[15px] font-extrabold text-ink">{rec.latestScore}</p>
                        <p className="text-[10.5px] text-ink3">
                          {tr(lang, 'bestLabel')} {rec.bestScore}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[11.5px] font-medium text-ink3">{tr(lang, 'untested')}</span>
                    )}
                    <ChevronRight className="size-4 text-ink3" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
