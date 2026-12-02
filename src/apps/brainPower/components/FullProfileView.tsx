import { useState } from 'react';
import { ArrowLeft, Award, TrendingUp } from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import {
  BRAIN_DOMAINS,
  classifyArchetypeKey,
  computeBrainPowerIndex,
  computeProfileConfidence,
  identifyExtremes,
  type BrainDomain,
  type BrainPowerState,
} from '../brainPowerModel';
import { ARCHETYPES, DOMAIN_COPY, tr } from '../brainPowerI18n';
import { RadarChart } from '../charts/RadarChart';
import { QuadrantPlot, TrendLineChart } from '../charts/DiagnosticCharts';

export interface FullProfileViewProps {
  state: BrainPowerState;
  onBack: () => void;
}

export function FullProfileView({ state, onBack }: FullProfileViewProps) {
  const { frame } = useResponsive();
  const lang = state.language;
  const [filterDomain, setFilterDomain] = useState<BrainDomain | 'all'>('all');

  const index = computeBrainPowerIndex(state.domains);
  const { confidencePct, testedCount } = computeProfileConfidence(state.domains);
  const archetype = ARCHETYPES[lang][classifyArchetypeKey(state.domains)];
  const { strongest, growth } = identifyExtremes(state.domains);
  const prevCheckup =
    state.checkups.length >= 2 ? state.checkups[state.checkups.length - 2] : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/92 px-3 pb-2.5 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-3',
        )}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={tr(lang, 'backToHub')}
            onClick={onBack}
            className="tap grid size-10 place-items-center rounded-full text-ink2 hover:bg-surface2 hover:text-ink"
          >
            <ArrowLeft className="size-5" />
          </button>
          <h1 className="text-[18px] font-bold text-ink">{tr(lang, 'profileTab')}</h1>
        </div>
      </header>

      <main className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-8 pt-4">
        {/* Overall Profile Card */}
        <section className="rounded-[24px] border border-hairline bg-surface2 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-semibold text-ink3">{tr(lang, 'brainIndex')}</p>
              <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-[42px] font-extrabold leading-none text-ink">
                  {testedCount > 0 ? index : '—'}
                </span>
                <span className="text-[13.5px] font-semibold text-ink3">/ 100</span>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-[12px] font-semibold text-ink3">{tr(lang, 'profileConfidence')}</p>
              <p className="mt-1 text-[22px] font-bold text-accent">{confidencePct}%</p>
            </div>
          </div>

          <div className="mt-3 border-t border-hairline pt-3">
            <div className="flex items-center gap-2 text-[14.5px] font-bold text-ink">
              <Award className="size-4 text-accent" aria-hidden="true" />
              <span>{archetype.name}</span>
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink2">{archetype.desc}</p>
          </div>

          {strongest && growth && strongest !== growth && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-hairline pt-3 text-[12.5px]">
              <div className="rounded-xl bg-surface p-2.5">
                <p className="text-[11px] font-semibold text-emerald-500">
                  {tr(lang, 'strongestLabel')}
                </p>
                <p className="mt-0.5 truncate font-bold text-ink">
                  {DOMAIN_COPY[lang][strongest].name} ({state.domains[strongest]?.latestScore})
                </p>
              </div>
              <div className="rounded-xl bg-surface p-2.5">
                <p className="text-[11px] font-semibold text-amber-500">
                  {tr(lang, 'growthLabel')}
                </p>
                <p className="mt-0.5 truncate font-bold text-ink">
                  {DOMAIN_COPY[lang][growth].name} ({state.domains[growth]?.latestScore})
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 8-Axis Radar Chart */}
        <section className="rounded-[24px] border border-hairline bg-surface2 p-4">
          <h2 className="mb-2 text-[14.5px] font-bold text-ink">{tr(lang, 'radarTitle')}</h2>
          <RadarChart
            domains={state.domains}
            previousScores={prevCheckup?.domainScores}
            language={lang}
          />
        </section>

        {/* Speed vs Precision 2D Quadrant Plot */}
        {testedCount > 0 && (
          <section className="rounded-[24px] border border-hairline bg-surface2 p-4">
            <h2 className="mb-2 text-[14.5px] font-bold text-ink">{tr(lang, 'quadrantTitle')}</h2>
            <QuadrantPlot domains={state.domains} language={lang} />
          </section>
        )}

        {/* Historical Score Trend Line Chart */}
        <section className="rounded-[24px] border border-hairline bg-surface2 p-4">
          <div className="mb-2.5 flex items-center gap-2">
            <TrendingUp className="size-4 text-accent" aria-hidden="true" />
            <h2 className="text-[14.5px] font-bold text-ink">{tr(lang, 'trendTitle')}</h2>
          </div>

          <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setFilterDomain('all')}
              className={cn(
                'tap shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap',
                filterDomain === 'all' ? 'bg-accent text-white' : 'bg-surface3 text-ink2',
              )}
            >
              {tr(lang, 'allDomains')}
            </button>
            {BRAIN_DOMAINS.map((meta) => (
              <button
                key={meta.id}
                type="button"
                onClick={() => setFilterDomain(meta.id)}
                className={cn(
                  'tap shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap',
                  filterDomain === meta.id ? 'bg-accent text-white' : 'bg-surface3 text-ink2',
                )}
              >
                {DOMAIN_COPY[lang][meta.id].shortAxis}
              </button>
            ))}
          </div>

          <TrendLineChart history={state.history} language={lang} filterDomain={filterDomain} />
        </section>
      </main>
    </div>
  );
}
