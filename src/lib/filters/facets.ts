// Faceted metric ranges of the library filters. A separate module, so that
// `metrics.ts` and `model.ts` do not import each other at runtime.
import { matches, type FamilyFacts, type Filters } from './model';
import { METRICS, rangeActive, type Extents, type MetricKey, type Range } from './metrics';

/** Extent and values of one metric over the families that the other filters let through. */
export interface MetricFacet {
  extent: Range;
  values: number[];
}
export type FacetedMetrics = Record<MetricKey, MetricFacet | null>;

/** Bit `i` is set when the family fails the active range of `METRICS[i]`. */
function failedRanges(fam: FamilyFacts, active: [number, MetricKey, Range][]): number {
  const m = fam.metrics;
  if (!m) return 0; // As in `passesMetrics`: a family without metrics passes each range.
  let mask = 0;
  for (const [i, key, r] of active) {
    const v = m[key];
    if (v == null || v < r[0] || v > r[1]) mask |= 1 << i;
  }
  return mask;
}

function activeRanges(f: Filters, ext: Extents): [number, MetricKey, Range][] {
  const list: [number, MetricKey, Range][] = [];
  METRICS.forEach(({ key }, i) => {
    const r = f.ranges[key];
    if (r && rangeActive(f, key, ext)) list.push([i, key, r]);
  });
  return list;
}

interface Acc { lo: number; hi: number; values: number[] }

const toFacet = ({ lo, hi, values }: Acc): MetricFacet | null => (lo < hi ? { extent: [lo, hi], values } : null);

/**
 * Faceted search: for each metric, the extent and the values over the families
 * that pass each filter except the range of that metric. `rangeActive` and the
 * chips keep `globalExt`. An empty set, or a set with one value, gives `null`.
 * One `matches` call per family: the ranges are checked apart, as one bit per metric.
 */
export function facetedMetrics(facts: Iterable<FamilyFacts>, f: Filters, globalExt: Extents): FacetedMetrics {
  const base: Filters = { ...f, ranges: {} };
  const active = activeRanges(f, globalExt);
  const acc: Acc[] = METRICS.map(() => ({ lo: Infinity, hi: -Infinity, values: [] }));
  for (const fam of facts) {
    const m = fam.metrics;
    if (!m || !matches(fam, base, globalExt)) continue;
    const failed = failedRanges(fam, active);
    for (let i = 0; i < METRICS.length; i++) {
      const v = m[METRICS[i].key];
      if (v == null || (failed & ~(1 << i)) !== 0) continue;
      const a = acc[i];
      a.values.push(v);
      if (v < a.lo) a.lo = v;
      if (v > a.hi) a.hi = v;
    }
  }
  const out = {} as FacetedMetrics;
  METRICS.forEach(({ key }, i) => { out[key] = toFacet(acc[i]); });
  return out;
}

/** The stored range, clamped to the dynamic extent for the display only. Without a range, the extent. */
export function displayRange(stored: Range | undefined, extent: Range): Range {
  if (!stored) return extent;
  const clamp = (v: number) => Math.min(extent[1], Math.max(extent[0], v));
  return [clamp(stored[0]), clamp(stored[1])];
}
