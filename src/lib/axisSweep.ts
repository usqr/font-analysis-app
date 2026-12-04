// Measurements at samples across one axis of a variable font. No DOM, so a worker can use it.
import type { Font } from 'opentype.js';
import type { VariableAxis } from '../types';
import { analyzeProportions } from '../analysis/proportions';
import { analyzeSpacing } from '../analysis/spacing';
import { fontAt, type AxisValues } from './fontInstance';
import { measureContrast, measureWeight, measureXHeight } from './glyphMeasures';

export type SweepMetric = 'contrast' | 'weight' | 'xHeight' | 'width' | 'spacing';

/** The measurements at one value of the axis. A metric without a value is null. */
export interface SweepPoint { at: number; values: Record<SweepMetric, number | null> }

/** `n` evenly spaced values from the minimum to the maximum of the axis. One value if the axis has no range. */
export function sampleStops(axis: VariableAxis, n = 11): number[] {
  const { minValue: min, maxValue: max } = axis;
  if (min === max || n < 2) return [min];
  // The last value is exactly the maximum, without a rounding error.
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? max : min + ((max - min) * i) / (n - 1)));
}

/** A glyph without a height gives a ratio that is not finite: it has no value. */
const finiteOrNull = (v: number | undefined) => (Number.isFinite(v) ? v! : null);

/** The metrics of a font, or of an instance from `fontAt`. */
export function measureValues(font: Font): SweepPoint['values'] {
  return {
    contrast: finiteOrNull(measureContrast(font, 'o')?.contrastRatio),
    weight: finiteOrNull(measureWeight(font)?.fillRatio),
    xHeight: finiteOrNull(measureXHeight(font)?.xHeight),
    width: finiteOrNull(analyzeProportions(font)?.widthToHeightRatio),
    spacing: finiteOrNull(analyzeSpacing(font)?.ratio),
  };
}

/** The metrics of `base` with the axis `tag` at `at`. The other axes keep their values from `axes`. */
export function measureSample(base: Font, tag: string, at: number, axes: AxisValues): SweepPoint {
  return { at, values: measureValues(fontAt(base, { ...axes, [tag]: at })) };
}

/** The range of a metric, and its change from the first value to the last one. Null if there is no value. */
export function sweepSummary(points: SweepPoint[], m: SweepMetric): { min: number; max: number; change: number } | null {
  const values = points.map((p) => p.values[m]).filter((v) => v !== null);
  if (!values.length) return null;
  return { min: Math.min(...values), max: Math.max(...values), change: values[values.length - 1] - values[0] };
}

/** The lines of a chart. A null value ends a line, so the chart has a gap there. */
export function lineSegments(points: SweepPoint[], m: SweepMetric): { at: number; v: number }[][] {
  const segments: { at: number; v: number }[][] = [];
  let current: { at: number; v: number }[] | null = null;
  for (const { at, values } of points) {
    const v = values[m];
    if (v === null) {
      current = null;
      continue;
    }
    if (!current) segments.push((current = []));
    current.push({ at, v });
  }
  return segments;
}
