import { useState } from 'react';
import { BRAIN_DOMAINS, getScoreTier, type BrainDomain, type BrainLanguage, type DomainRecord } from '../brainPowerModel';
import { DOMAIN_COPY, TIER_LABELS, tr } from '../brainPowerI18n';
import { polarPoint, polygonPointsString } from './svgChartMath';

export interface RadarChartProps {
  domains: Partial<Record<BrainDomain, DomainRecord>>;
  previousScores?: Partial<Record<BrainDomain, number>>;
  language: BrainLanguage;
  compact?: boolean;
  onSelectDomain?: (domain: BrainDomain) => void;
}

const RINGS = [20, 40, 60, 80, 100] as const;

export function RadarChart({
  domains,
  previousScores,
  language,
  compact = false,
  onSelectDomain,
}: RadarChartProps) {
  const [selected, setSelected] = useState<BrainDomain | null>(null);

  const cx = 170;
  const cy = 148;
  const maxR = compact ? 86 : 94;
  const labelR = compact ? 112 : 122;
  const total = BRAIN_DOMAINS.length;

  const activePoints = BRAIN_DOMAINS.map((meta, idx) => {
    const score = domains[meta.id]?.latestScore ?? 0;
    return polarPoint(cx, cy, (Math.max(8, score) / 100) * maxR, idx, total);
  });

  const hasPrevious = previousScores && Object.keys(previousScores).length >= 2;
  const previousPoints = hasPrevious
    ? BRAIN_DOMAINS.map((meta, idx) => {
        const prev = previousScores?.[meta.id] ?? 0;
        return polarPoint(cx, cy, (Math.max(8, prev) / 100) * maxR, idx, total);
      })
    : [];

  const activeMeta = selected ? BRAIN_DOMAINS.find((d) => d.id === selected) : null;
  const activeRecord = selected ? domains[selected] : undefined;
  const prevScore = selected ? previousScores?.[selected] : undefined;

  return (
    <div className="w-full select-none">
      {/* Inspection HUD */}
      <div className="mb-2 flex min-h-[34px] items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-[12px]">
        {activeMeta ? (
          <>
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeMeta.color }}
                aria-hidden="true"
              />
              <span className="truncate font-semibold text-ink">
                {DOMAIN_COPY[language][activeMeta.id].name}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2 tabular-nums">
              {activeRecord ? (
                <>
                  <span className="font-bold text-ink">{activeRecord.latestScore}/100</span>
                  <span className="text-ink3">·</span>
                  <span className="text-ink2">{TIER_LABELS[language][getScoreTier(activeRecord.latestScore)]}</span>
                  {prevScore !== undefined && (
                    <span
                      className={
                        activeRecord.latestScore >= prevScore ? 'font-semibold text-emerald-500' : 'font-semibold text-amber-500'
                      }
                    >
                      {activeRecord.latestScore >= prevScore ? '+' : ''}
                      {activeRecord.latestScore - prevScore}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-ink3">{tr(language, 'untested')}</span>
              )}
            </div>
          </>
        ) : (
          <div className="flex w-full items-center justify-between text-ink3">
            <span>{tr(language, 'radarTapHint')}</span>
            {hasPrevious && (
              <span className="text-[11px] tabular-nums">
                {tr(language, 'currentBaseline')} / {tr(language, 'prevBaseline')}
              </span>
            )}
          </div>
        )}
      </div>

      <svg
        viewBox="0 0 340 296"
        role="img"
        aria-label={tr(language, 'radarTitle')}
        className="mx-auto block h-auto w-full max-w-[340px] overflow-visible"
      >
        <defs>
          <radialGradient id="brainRadarFill" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.42" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.12" />
          </radialGradient>
        </defs>

        {/* Concentric calibration octagons */}
        {RINGS.map((val) => {
          const ringPts = BRAIN_DOMAINS.map((_, idx) =>
            polarPoint(cx, cy, (val / 100) * maxR, idx, total),
          );
          return (
            <polygon
              key={val}
              points={polygonPointsString(ringPts)}
              fill="none"
              stroke="var(--hairline)"
              strokeWidth={val === 100 ? 1.25 : 0.9}
              strokeDasharray={val === 60 ? '3 3' : undefined}
            />
          );
        })}

        {/* Radial spokes */}
        {BRAIN_DOMAINS.map((meta, idx) => {
          const outer = polarPoint(cx, cy, maxR, idx, total);
          return (
            <line
              key={meta.id}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="var(--hairline)"
              strokeWidth={1}
            />
          );
        })}

        {/* Ring numeric scale (20..100) along top axis */}
        {[40, 80].map((v) => (
          <text
            key={v}
            x={cx + 4}
            y={cy - (v / 100) * maxR + 3}
            className="fill-ink3 text-[9px] tabular-nums"
          >
            {v}
          </text>
        ))}

        {/* Optional previous baseline polygon */}
        {hasPrevious && (
          <polygon
            points={polygonPointsString(previousPoints)}
            fill="none"
            stroke="var(--ink-3)"
            strokeWidth={1.4}
            strokeDasharray="4 4"
            opacity={0.7}
          />
        )}

        {/* Current cognitive polygon */}
        <polygon
          points={polygonPointsString(activePoints)}
          fill="url(#brainRadarFill)"
          stroke="var(--accent)"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Axis labels & interactive vertices */}
        {BRAIN_DOMAINS.map((meta, idx) => {
          const pt = activePoints[idx];
          const labelPt = polarPoint(cx, cy, labelR, idx, total);
          const rec = domains[meta.id];
          const isSelected = selected === meta.id;

          const textAnchor =
            Math.abs(labelPt.x - cx) < 12 ? 'middle' : labelPt.x > cx ? 'start' : 'end';
          const dy = labelPt.y < cy - 60 ? -2 : labelPt.y > cy + 60 ? 8 : 3;

          return (
            <g
              key={meta.id}
              onClick={() => {
                setSelected(meta.id);
                onSelectDomain?.(meta.id);
              }}
              className="cursor-pointer"
            >
              {/* Generous invisible tap target */}
              <circle cx={pt.x} cy={pt.y} r={18} fill="transparent" />

              {isSelected && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={8}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth={1.6}
                  opacity={0.65}
                />
              )}

              <circle
                cx={pt.x}
                cy={pt.y}
                r={rec ? (isSelected ? 5 : 3.8) : 2.6}
                fill={rec ? meta.color : 'var(--surface-3)'}
                stroke="var(--surface-2)"
                strokeWidth={1.5}
              />

              <text
                x={labelPt.x}
                y={labelPt.y + dy}
                textAnchor={textAnchor}
                className={
                  isSelected
                    ? 'fill-ink text-[10.5px] font-bold'
                    : rec
                      ? 'fill-ink2 text-[10px] font-semibold'
                      : 'fill-ink3 text-[9.5px] font-medium'
                }
              >
                {DOMAIN_COPY[language][meta.id].shortAxis}
                {rec ? ` ${rec.latestScore}` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
