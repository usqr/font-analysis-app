// Area path of a value histogram, for the advanced filters of the library.

import type { Range } from './filters/metrics';

/**
 * Counts `values` in `bins` equal bins between `min` and `max`.
 * With `clamp`, a value outside goes into the first or last bin. Without it, the value is skipped.
 */
export function binValues(values: number[], min: number, max: number, bins: number, clamp = true): number[] {
  const out = new Array<number>(bins).fill(0);
  const span = max - min;
  for (const v of values) {
    if (!clamp && (v < min || v > max)) continue;
    const i = span > 0 ? Math.floor(((v - min) / span) * bins) : 0;
    out[Math.min(bins - 1, Math.max(0, i))]++;
  }
  return out;
}

/** SVG path of the bins as a closed area, `w` × `h` user units. */
export function histogramPath(counts: number[], w: number, h: number): string {
  if (!counts.length) return '';
  const top = Math.max(1, ...counts);
  const step = counts.length > 1 ? w / (counts.length - 1) : w;
  const pts = counts.map((c, i) => `L${(i * step).toFixed(1)},${(h - (c / top) * (h - 2)).toFixed(1)}`).join('');
  return `M0,${h}${pts}L${w},${h}Z`;
}

/**
 * Moves a slider value to `min` or `max` when it is less than half a `step` from it.
 * A range input rounds to `min + k × step`, and float errors can stop it just inside the ends.
 */
export function snapToExtent(v: number, min: number, max: number, step: number): number {
  if (v >= max - step / 2) return max;
  if (v <= min + step / 2) return min;
  return v;
}

/**
 * The stored range after a thumb moves to `v` on a slider over the dynamic extent `dyn`.
 * - The other end keeps its stored value, not the clamped value that the slider shows.
 *   Thus a range set before a narrowing filter survives when that filter is cleared.
 * - A thumb at an end of `dyn` stores the end of the whole library (`all`): no limit on that side.
 */
export function nextRange(stored: Range | undefined, which: 0 | 1, v: number, dyn: Range, all: Range): Range {
  const [lo, hi] = stored ?? all;
  if (which === 0) {
    const shown = Math.min(hi, dyn[1]);
    return [v <= dyn[0] ? all[0] : Math.min(v, shown), hi];
  }
  const shown = Math.max(lo, dyn[0]);
  return [lo, v >= dyn[1] ? all[1] : Math.max(v, shown)];
}
