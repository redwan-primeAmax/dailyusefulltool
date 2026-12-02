import { useId, useState, type PointerEvent } from 'react';
import { median, type BrainLanguage, type TrialTelemetry } from '../brainPowerModel';
import { tr } from '../brainPowerI18n';
import {
  buildAreaSvgPath,
  buildSmoothSvgPath,
  findNearestPointIndex,
  mapSeriesToPlotPoints,
} from './svgChartMath';

export interface TrialCurveChartProps {
  trials: readonly TrialTelemetry[];
  accentColor: string;
  language: BrainLanguage;
}

const VIEW_W = 340;
const VIEW_H = 156;
const PAD_L = 38;
const PAD_R = 14;
const PAD_T = 16;
const PAD_B = 26;

export function TrialCurveChart({ trials, accentColor, language }: TrialCurveChartProps) {
  const gradId = useId();
  const [activeIdx, setActiveIdx] = useState<number>(() => Math.max(0, trials.length - 1));

  if (trials.length === 0) return null;

  const latencies = trials.map((t) => t.latencyMs);
  const { points, minVal, maxVal, baselineY } = mapSeriesToPlotPoints(
    latencies,
    PAD_L,
    PAD_R,
    PAD_T,
    PAD_B,
    VIEW_W,
    VIEW_H,
    0,
  );

  const smoothLine = buildSmoothSvgPath(points);
  const areaPath = buildAreaSvgPath(points, baselineY);
  const medLatency = Math.round(median(latencies));
  const medRatio = maxVal > minVal ? (medLatency - minVal) / (maxVal - minVal) : 0.5;
  const medY = Number((PAD_T + (1 - medRatio) * (VIEW_H - PAD_T - PAD_B)).toFixed(2));

  const safeIdx = Math.min(Math.max(0, activeIdx), trials.length - 1);
  const activeTrial = trials[safeIdx];
  const activePt = points[safeIdx];

  const scrubFromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const nearest = findNearestPointIndex(relX, points);
    if (nearest >= 0) setActiveIdx(nearest);
  };

  return (
    <div className="w-full select-none">
      {/* Live Scrubbing Telemetry HUD */}
      <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-[12px] tabular-nums">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-semibold text-ink">
            {tr(language, 'trialLabel')} #{activeTrial.index + 1}
          </span>
          <span className="text-ink3">·</span>
          <span className="truncate text-ink2">{activeTrial.label}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 font-semibold">
          <span className="text-ink">{activeTrial.latencyMs} ms</span>
          <span className={activeTrial.correct ? 'text-emerald-500' : 'text-rose-500'}>
            {activeTrial.correct ? tr(language, 'correctLabel') : tr(language, 'missLabel')}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label={tr(language, 'trialChartTitle')}
        onPointerDown={scrubFromPointer}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'mouse') scrubFromPointer(e);
        }}
        className="block h-auto w-full touch-pan-y cursor-crosshair overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal calibration grid */}
        {[0, 0.5, 1].map((frac) => {
          const y = PAD_T + frac * (VIEW_H - PAD_T - PAD_B);
          const val = Math.round(maxVal - frac * (maxVal - minVal));
          return (
            <g key={frac}>
              <line
                x1={PAD_L}
                y1={y}
                x2={VIEW_W - PAD_R}
                y2={y}
                stroke="var(--hairline)"
                strokeWidth={1}
              />
              <text
                x={PAD_L - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-ink3 text-[9px] tabular-nums"
              >
                {val >= 1000 ? `${(val / 1000).toFixed(1)}s` : `${val}`}
              </text>
            </g>
          );
        })}

        {/* Median reference line */}
        <line
          x1={PAD_L}
          y1={medY}
          x2={VIEW_W - PAD_R}
          y2={medY}
          stroke="var(--ink-3)"
          strokeWidth={1}
          strokeDasharray="3 3"
          opacity={0.75}
        />

        {/* Area & Smooth Latency Curve */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={smoothLine}
          fill="none"
          stroke={accentColor}
          strokeWidth={2.2}
          strokeLinecap="round"
        />

        {/* Active Crosshair Guide */}
        {activePt && (
          <line
            x1={activePt.x}
            y1={PAD_T - 2}
            x2={activePt.x}
            y2={baselineY}
            stroke="var(--ink-2)"
            strokeWidth={1}
            strokeDasharray="2 2"
            opacity={0.65}
          />
        )}

        {/* Trial nodes (green=correct, rose=miss) */}
        {points.map((pt, i) => {
          const trial = trials[i];
          const isActive = i === safeIdx;
          const nodeColor = trial.correct ? '#22c55e' : '#f43f5e';
          return (
            <g key={trial.index}>
              {isActive && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={7.5}
                  fill="none"
                  stroke={nodeColor}
                  strokeWidth={1.6}
                  opacity={0.6}
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 4.4 : 3.2}
                fill={nodeColor}
                stroke="var(--surface-2)"
                strokeWidth={1.4}
              />
            </g>
          );
        })}

        {/* X-axis endpoints */}
        <text x={PAD_L} y={VIEW_H - 6} textAnchor="start" className="fill-ink3 text-[9.5px] tabular-nums">
          #1
        </text>
        <text x={VIEW_W - PAD_R} y={VIEW_H - 6} textAnchor="end" className="fill-ink3 text-[9.5px] tabular-nums">
          #{trials.length}
        </text>
      </svg>
    </div>
  );
}
