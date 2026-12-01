import { useId, useMemo, type CSSProperties } from 'react';
import { binValues, histogramPath, nextRange, snapToExtent } from '../lib/histogram';
import { displayRange, type MetricFacet, type Range } from '../lib/libraryFilters';

const W = 240;
const H = 44;
const BINS = 64;

/** Values of one metric over the whole library. */
export interface MetricAll {
  extent: Range;
  values: number[];
}

/**
 * The histogram over the dynamic extent. The darker part is inside the range.
 * The faint outline shows the library values inside the dynamic extent, on the same scale, with its own height.
 */
function HistogramSvg({ values, all, extent, a, b }: { values: number[]; all: number[]; extent: Range; a: number; b: number }) {
  // React ids contain characters that a CSS `url(#…)` reference does not accept.
  const clipId = `hist${useId().replace(/[^\w-]/g, '')}`;
  const [min, max] = extent;
  const d = useMemo(() => histogramPath(binValues(values, min, max, BINS), W, H), [values, min, max]);
  const outline = useMemo(() => histogramPath(binValues(all, min, max, BINS, false), W, H), [all, min, max]);
  return (
    <svg className="hist-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={clipId}><rect y="0" height={H} x={a * W} width={Math.max(0, (b - a) * W)} /></clipPath>
      </defs>
      <path className="hist-all" d={outline} />
      <path className="hist-bg" d={d} />
      <path className="hist-fg" d={d} clipPath={`url(#${clipId})`} />
    </svg>
  );
}

function RangeInputs({ label, extent, range, a, b, onMove }: {
  label: string; extent: Range; range: Range; a: number; b: number; onMove: (which: 0 | 1, v: number) => void;
}) {
  const [min, max] = extent;
  const step = (max - min) / 100;
  const move = (which: 0 | 1, raw: string) => onMove(which, snapToExtent(Number(raw), min, max, step));
  return (
    <div className="range2" style={{ '--lo': a * 100, '--hi': b * 100 } as CSSProperties}>
      <div className="range2-track"><div className="range2-fill" /></div>
      <input
        type="range" min={min} max={max} step={step} value={range[0]}
        onChange={(e) => move(0, e.target.value)}
        style={{ zIndex: a > 0.5 ? 3 : 1 }}
        aria-label={`${label} minimum`}
      />
      <input
        type="range" min={min} max={max} step={step} value={range[1]}
        onChange={(e) => move(1, e.target.value)}
        aria-label={`${label} maximum`}
      />
    </div>
  );
}

/**
 * Histogram of one metric over the families that the other filters let through, with a two-thumb range input.
 * The scale ends are the dynamic extent. The stored range is clamped to it for the display only.
 * Without a facet (no family, or one value), it shows a note and no slider.
 */
export function HistogramFilter({ label, facet, all, stored, onChange }: {
  label: string;
  facet: MetricFacet | null;
  all: MetricAll;
  stored: Range | undefined;
  onChange: (range: Range) => void;
}) {
  if (!facet) {
    return (
      <div className="hist hist-none">
        <div className="hist-head"><span className="hist-label">{label}</span></div>
        <p className="hist-empty">Too few fonts to show a range.</p>
      </div>
    );
  }
  const { extent, values } = facet;
  const [min, max] = extent;
  const range = displayRange(stored, extent);
  const span = max - min;
  const a = (range[0] - min) / span;
  const b = (range[1] - min) / span;
  return (
    <div className="hist">
      <div className="hist-head">
        <span className="hist-label">{label}</span>
        <output className="hist-val mono">{range[0].toFixed(2)} – {range[1].toFixed(2)}</output>
      </div>
      <HistogramSvg values={values} all={all.values} extent={extent} a={a} b={b} />
      <RangeInputs label={label} extent={extent} range={range} a={a} b={b} onMove={(w, v) => onChange(nextRange(stored, w, v, extent, all.extent))} />
      <div className="hist-scale mono" aria-hidden="true"><span>{min.toFixed(2)}</span><span>{max.toFixed(2)}</span></div>
    </div>
  );
}
