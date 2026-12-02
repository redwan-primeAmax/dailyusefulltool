export interface PolarPoint {
  x: number;
  y: number;
}

export interface PlotPoint {
  x: number;
  y: number;
  rawIndex: number;
}

/**
 * Computes (x, y) coordinates on an N-axis polar radar ring.
 * Angle 0 starts straight up (-90 deg) and proceeds clockwise.
 */
export function polarPoint(
  cx: number,
  cy: number,
  radius: number,
  index: number,
  totalAxes: number,
): PolarPoint {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(1, totalAxes);
  return {
    x: Number((cx + radius * Math.cos(angle)).toFixed(2)),
    y: Number((cy + radius * Math.sin(angle)).toFixed(2)),
  };
}

export function polygonPointsString(points: readonly PolarPoint[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

/**
 * Generates an SVG smooth cubic-bezier path string passing through sorted 2D points.
 */
export function buildSmoothSvgPath(points: readonly { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(2);
    d += ` C ${midX} ${p0.y.toFixed(2)}, ${midX} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export function buildAreaSvgPath(
  points: readonly { x: number; y: number }[],
  baselineY: number,
): string {
  if (points.length === 0) return '';
  const line = buildSmoothSvgPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`;
}

export function mapSeriesToPlotPoints(
  values: readonly number[],
  padLeft: number,
  padRight: number,
  padTop: number,
  padBottom: number,
  viewWidth: number,
  viewHeight: number,
  forcedMin?: number,
  forcedMax?: number,
): { points: PlotPoint[]; minVal: number; maxVal: number; baselineY: number } {
  const usableW = Math.max(10, viewWidth - padLeft - padRight);
  const usableH = Math.max(10, viewHeight - padTop - padBottom);
  const baselineY = viewHeight - padBottom;

  if (values.length === 0) {
    return { points: [], minVal: 0, maxVal: 100, baselineY };
  }

  const rawMin = forcedMin ?? Math.min(...values);
  const rawMax = forcedMax ?? Math.max(...values);
  const minVal = rawMin === rawMax ? Math.max(0, rawMin - 10) : rawMin;
  const maxVal = rawMin === rawMax ? rawMax + 10 : rawMax;
  const span = Math.max(1, maxVal - minVal);

  const points: PlotPoint[] = values.map((val, idx) => {
    const xRatio = values.length === 1 ? 0.5 : idx / (values.length - 1);
    const yRatio = (val - minVal) / span;
    return {
      x: Number((padLeft + xRatio * usableW).toFixed(2)),
      y: Number((padTop + (1 - yRatio) * usableH).toFixed(2)),
      rawIndex: idx,
    };
  });

  return { points, minVal, maxVal, baselineY };
}

/**
 * Given a normalized X coordinate within the SVG viewBox, returns the nearest point index.
 */
export function findNearestPointIndex(
  svgX: number,
  points: readonly { x: number }[],
): number {
  if (points.length === 0) return -1;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = Math.abs(points[i].x - svgX);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}
