// Metric ranges of the library filters.
import type { FontMetrics } from '../../types';
import type { FamilyFacts, Filters } from './model';

export type MetricKey = keyof FontMetrics;
export type Range = [number, number];
export type Extents = Partial<Record<MetricKey, Range>>;

export const METRICS: { key: MetricKey; label: string }[] = [
  { key: 'contrast', label: 'Contrast' },
  { key: 'weight', label: 'Weight' },
  { key: 'width', label: 'Width' },
  { key: 'xHeight', label: 'X-Height' },
];

export function rangeActive(f: Filters, key: MetricKey, ext: Extents): boolean {
  const r = f.ranges[key];
  const e = ext[key];
  return !!r && !!e && (r[0] > e[0] || r[1] < e[1]);
}

export function passesMetrics(fam: FamilyFacts, f: Filters, ext: Extents): boolean {
  if (!fam.metrics) return true;
  for (const { key } of METRICS) {
    const r = f.ranges[key];
    if (!r || !rangeActive(f, key, ext)) continue;
    const v = fam.metrics[key];
    if (v == null || v < r[0] || v > r[1]) return false;
  }
  return true;
}

/** Smallest and largest value of each metric, over the families that have metrics. */
export function metricExtents(metrics: (FontMetrics | undefined)[]): Extents {
  const ext: Extents = {};
  for (const m of metrics) {
    if (!m) continue;
    for (const { key } of METRICS) {
      const v = m[key];
      if (v == null) continue;
      const e = ext[key];
      ext[key] = e ? [Math.min(e[0], v), Math.max(e[1], v)] : [v, v];
    }
  }
  return ext;
}
