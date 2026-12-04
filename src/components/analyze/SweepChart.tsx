import type { VariableAxis } from '../../types';
import { lineSegments, type SweepMetric, type SweepPoint } from '../../lib/axisSweep';
import { round2 } from '../../lib/format';

const W = 300;
const H = 130;
const PLOT = { x: 48, y: 18, w: 240, h: 88 };
/** The free part of the plot height above and below the line. */
const PAD = 8;
/** Near the sides, the label of the marker is not centered, so that it stays in the chart. */
const anchorAt = (f: number) => (f < 0.15 ? 'start' : f > 0.85 ? 'end' : 'middle');

const fraction = (v: number, min: number, max: number) => (max > min ? (v - min) / (max - min) : 0);

/** The line of one metric across the axis, with a marker at the current axis value. A null value is a gap. */
export function SweepChart({ label, points, metric, axis, value, range, format }: {
  /** The text for screen readers. */
  label: string;
  points: SweepPoint[];
  metric: SweepMetric;
  axis: VariableAxis;
  value: number;
  /** The range of the metric, or null if there is no value. */
  range: { min: number; max: number } | null;
  format: (v: number) => string;
}) {
  const { minValue: min, maxValue: max } = axis;
  const x = (at: number) => PLOT.x + fraction(at, min, max) * PLOT.w;
  const bottom = PLOT.y + PLOT.h;
  // A metric that does not change gives a line in the middle.
  const y = (v: number) => (range && range.max > range.min
    ? bottom - PAD - fraction(v, range.min, range.max) * (PLOT.h - 2 * PAD)
    : PLOT.y + PLOT.h / 2);
  const segments = lineSegments(points, metric);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <rect className="sweep-plot" x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} />
      {range && range.max > range.min && <text x={PLOT.x - 6} y={y(range.max) + 4} textAnchor="end">{format(range.max)}</text>}
      {range && <text x={PLOT.x - 6} y={y(range.min) + 4} textAnchor="end">{format(range.min)}</text>}
      <text className="sweep-x" x={PLOT.x} y={bottom + 16}>{round2(min)}</text>
      <text className="sweep-x" x={PLOT.x + PLOT.w} y={bottom + 16} textAnchor="end">{round2(max)}</text>
      <line className="sweep-marker" x1={x(value)} x2={x(value)} y1={PLOT.y} y2={bottom} />
      <text className="sweep-now" x={x(value)} y={PLOT.y - 6} textAnchor={anchorAt(fraction(value, min, max))}>{round2(value)}</text>
      {segments.map((seg) => (
        <polyline key={seg[0].at} className="sweep-line" points={seg.map((p) => `${x(p.at)},${y(p.v)}`).join(' ')} />
      ))}
      {segments.flat().map((p) => <circle key={p.at} className="sweep-dot" cx={x(p.at)} cy={y(p.v)} r={2.5} />)}
    </svg>
  );
}
