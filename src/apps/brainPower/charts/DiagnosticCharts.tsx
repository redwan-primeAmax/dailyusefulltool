import { useId, useState, type PointerEvent } from 'react';
import {
  BRAIN_DOMAINS,
  type BrainDomain,
  type BrainLanguage,
  type DomainRecord,
  type DomainTestResult,
  type SubSkillMetric,
} from '../brainPowerModel';
import { DOMAIN_COPY, tr } from '../brainPowerI18n';
import {
  buildAreaSvgPath,
  buildSmoothSvgPath,
  findNearestPointIndex,
  mapSeriesToPlotPoints,
} from './svgChartMath';

const TONE_COLOR: Record<SubSkillMetric['tone'], string> = {
  good: '#22c55e',
  warn: '#f59e0b',
  bad: '#f43f5e',
  accent: '#0ea5e9',
};

/* ------------------------------------------------------------------ */
/*  1. Custom SVG Sub-Skill Diagnostic Bars                            */
/* ------------------------------------------------------------------ */

export function SplitBarsChart({
  metrics,
  language,
}: {
  metrics: readonly SubSkillMetric[];
  language: BrainLanguage;
}) {
  return (
    <div className="space-y-3">
      {metrics.map((m) => {
        const pct = Math.max(4, Math.min(100, Math.round(m.ratio * 100)));
        const fill = TONE_COLOR[m.tone];
        const valueLabel = language === 'bn' && m.valueTextBn ? m.valueTextBn : m.valueText;
        const compLabel = language === 'bn' && m.comparisonTextBn ? m.comparisonTextBn : m.comparisonText;
        return (
          <div key={m.id}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px]">
              <span className="font-medium text-ink2">
                {language === 'bn' ? m.labelBn : m.labelEn}
              </span>
              <span className="shrink-0 font-bold text-ink tabular-nums">
                {valueLabel}
                {compLabel && (
                  <span className="ml-1.5 font-normal text-ink3">({compLabel})</span>
                )}
              </span>
            </div>
            <svg
              viewBox="0 0 300 10"
              className="block h-[10px] w-full overflow-hidden rounded-full"
              aria-hidden="true"
            >
              <rect x={0} y={0} width={300} height={10} rx={5} fill="var(--surface-3)" />
              <rect x={0} y={0} width={pct * 3} height={10} rx={5} fill={fill} />
            </svg>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  2. Custom SVG Speed vs. Accuracy 2D Quadrant Scatter Map           */
/* ------------------------------------------------------------------ */

export function QuadrantPlot({
  domains,
  language,
}: {
  domains: Partial<Record<BrainDomain, DomainRecord>>;
  language: BrainLanguage;
}) {
  const W = 340;
  const H = 200;
  const PL = 36;
  const PR = 14;
  const PT = 16;
  const PB = 26;
  const usableW = W - PL - PR;
  const usableH = H - PT - PB;

  const entries = BRAIN_DOMAINS.filter((m) => Boolean(domains[m.id]));
  const [selected, setSelected] = useState<BrainDomain | null>(entries[0]?.id ?? null);
  const activeRec = selected ? domains[selected] : undefined;

  return (
    <div className="w-full select-none">
      {activeRec && (
        <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-hairline pb-2 text-[12px] tabular-nums">
          <span className="font-semibold text-ink">
            {DOMAIN_COPY[language][activeRec.domain].name}
          </span>
          <span className="text-ink2">
            {activeRec.lastResult.speedScore} {language === 'bn' ? 'গতি' : 'spd'} · {activeRec.lastResult.accuracyPct}% {language === 'bn' ? 'নির্ভুল' : 'acc'}
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={tr(language, 'quadrantTitle')}
        className="block h-auto w-full"
      >
        {/* Quadrant frame & center crosshairs */}
        <rect
          x={PL}
          y={PT}
          width={usableW}
          height={usableH}
          rx={10}
          fill="var(--surface)"
          stroke="var(--hairline)"
          strokeWidth={1}
        />
        {/* Peak zone subtle highlight top-right */}
        <rect
          x={PL + usableW / 2}
          y={PT}
          width={usableW / 2}
          height={usableH / 2}
          fill="var(--accent)"
          opacity={0.07}
        />
        <line
          x1={PL + usableW / 2}
          y1={PT}
          x2={PL + usableW / 2}
          y2={PT + usableH}
          stroke="var(--hairline)"
          strokeDasharray="3 3"
        />
        <line
          x1={PL}
          y1={PT + usableH / 2}
          x2={PL + usableW}
          y2={PT + usableH / 2}
          stroke="var(--hairline)"
          strokeDasharray="3 3"
        />

        {/* Quadrant corner labels */}
        <text x={PL + 8} y={PT + 13} opacity={0.55} className="fill-ink3 text-[8.5px] font-medium">
          {tr(language, 'carefulZone')}
        </text>
        <text x={PL + usableW - 8} y={PT + 13} textAnchor="end" opacity={0.6} className="fill-accent text-[8.5px] font-semibold">
          {tr(language, 'fastZone')}
        </text>
        <text x={PL + 8} y={PT + usableH - 6} opacity={0.55} className="fill-ink3 text-[8.5px]">
          {tr(language, 'buildZone')}
        </text>
        <text x={PL + usableW - 8} y={PT + usableH - 6} textAnchor="end" opacity={0.55} className="fill-ink3 text-[8.5px]">
          {tr(language, 'rushZone')}
        </text>

        {/* Y axis ticks */}
        <text x={PL - 5} y={PT + 8} textAnchor="end" className="fill-ink3 text-[8.5px] tabular-nums">100%</text>
        <text x={PL - 5} y={PT + usableH} textAnchor="end" className="fill-ink3 text-[8.5px] tabular-nums">0%</text>
        <text x={PL} y={H - 7} className="fill-ink3 text-[9px]">{language === 'bn' ? 'ধীর' : 'Slow'}</text>
        <text x={PL + usableW} y={H - 7} textAnchor="end" className="fill-ink3 text-[9px]">{language === 'bn' ? 'দ্রুত' : 'Fast'}</text>

        {entries.map((meta, idx) => {
          const rec = domains[meta.id]!;
          const x = PL + 14 + (rec.lastResult.speedScore / 100) * (usableW - 28);
          const y = PT + 22 + (1 - rec.lastResult.accuracyPct / 100) * (usableH - 34);
          const isSel = selected === meta.id;
          const nearRight = x > PL + usableW - 44;
          const nearLeft = x < PL + 44;
          const staggerBelow = y < PT + 34 || idx % 2 === 1;
          return (
            <g
              key={meta.id}
              onClick={() => setSelected(meta.id)}
              className="cursor-pointer"
            >
              <circle cx={x} cy={y} r={16} fill="transparent" />
              {isSel && (
                <circle cx={x} cy={y} r={8.5} fill="none" stroke={meta.color} strokeWidth={1.6} opacity={0.65} />
              )}
              <circle
                cx={x}
                cy={y}
                r={isSel ? 5.2 : 4.2}
                fill={meta.color}
                stroke="var(--surface-2)"
                strokeWidth={1.5}
              />
              <text
                x={nearRight ? x - 7 : nearLeft ? x + 7 : x}
                y={staggerBelow ? y + 13 : y - 8}
                textAnchor={nearRight ? 'end' : nearLeft ? 'start' : 'middle'}
                className="fill-ink text-[9px] font-semibold"
              >
                {DOMAIN_COPY[language][meta.id].shortAxis}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  3. Custom SVG Multi-Session Historical Trend Line Chart            */
/* ------------------------------------------------------------------ */

export function TrendLineChart({
  history,
  language,
  filterDomain,
}: {
  history: readonly DomainTestResult[];
  language: BrainLanguage;
  filterDomain: BrainDomain | 'all';
}) {
  const gradId = useId();
  const filtered = (
    filterDomain === 'all'
      ? history
      : history.filter((item) => item.domain === filterDomain)
  ).slice(-20);

  const [activeIdx, setActiveIdx] = useState<number>(() => Math.max(0, filtered.length - 1));

  if (filtered.length < 2) {
    return (
      <div className="rounded-xl border border-hairline bg-surface px-4 py-6 text-center text-[12.5px] text-ink3">
        {tr(language, 'trendEmpty')}
      </div>
    );
  }

  const W = 340;
  const H = 148;
  const PL = 30;
  const PR = 12;
  const PT = 14;
  const PB = 22;

  const scores = filtered.map((item) => item.score);
  const { points, baselineY } = mapSeriesToPlotPoints(scores, PL, PR, PT, PB, W, H, 0, 100);
  const linePath = buildSmoothSvgPath(points);
  const areaPath = buildAreaSvgPath(points, baselineY);
  const activeColor =
    filterDomain === 'all'
      ? 'var(--accent)'
      : BRAIN_DOMAINS.find((d) => d.id === filterDomain)?.color ?? 'var(--accent)';

  const safeIdx = Math.min(Math.max(0, activeIdx), filtered.length - 1);
  const activeItem = filtered[safeIdx];
  const activePt = points[safeIdx];

  const scrub = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const nearest = findNearestPointIndex(relX, points);
    if (nearest >= 0) setActiveIdx(nearest);
  };

  return (
    <div className="w-full select-none">
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-hairline pb-2 text-[12px] tabular-nums">
        <span className="truncate font-semibold text-ink">
          {DOMAIN_COPY[language][activeItem.domain].name}
        </span>
        <span className="shrink-0 font-bold text-ink">
          {activeItem.score}/100 · {language === 'bn' && activeItem.headlineValueBn ? activeItem.headlineValueBn : activeItem.headlineValue}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={tr(language, 'trendTitle')}
        onPointerDown={scrub}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'mouse') scrub(e);
        }}
        className="block h-auto w-full cursor-crosshair overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={activeColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor={activeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 50, 100].map((v) => {
          const y = PT + (1 - v / 100) * (H - PT - PB);
          return (
            <g key={v}>
              <line x1={PL} y1={y} x2={W - PR} y2={y} stroke="var(--hairline)" />
              <text x={PL - 5} y={y + 3} textAnchor="end" className="fill-ink3 text-[9px] tabular-nums">
                {v}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke={activeColor} strokeWidth={2.2} strokeLinecap="round" />

        {activePt && (
          <line
            x1={activePt.x}
            y1={PT}
            x2={activePt.x}
            y2={baselineY}
            stroke="var(--ink-2)"
            strokeDasharray="2 2"
            opacity={0.6}
          />
        )}

        {points.map((pt, idx) => (
          <circle
            key={filtered[idx].id}
            cx={pt.x}
            cy={pt.y}
            r={idx === safeIdx ? 4.4 : 2.8}
            fill={activeColor}
            stroke="var(--surface-2)"
            strokeWidth={1.3}
          />
        ))}
      </svg>
    </div>
  );
}
