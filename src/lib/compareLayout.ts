// Geometry of the Compare stage: font scales and guide labels.

export interface ScaleInput {
  upm: number;
  xHeight: number;
}

/**
 * Pixels for each font unit. With `normalize`, every font gets the x-height
 * of the first font in `list`.
 */
export function fontScales(list: ScaleInput[], size: number, normalize: boolean): number[] {
  const ref = list[0];
  return list.map((f) => {
    const k = size / f.upm;
    if (!normalize || !ref || f.xHeight <= 0) return k;
    return k * ((ref.xHeight / ref.upm) / (f.xHeight / f.upm));
  });
}

export interface GuideLabel {
  name: string;
  y: number;
  /** Label position after the spread. */
  ly: number;
}

/** Moves labels down so that no two labels are closer than `gap`. */
export function spreadLabels(items: { name: string; y: number }[], gap: number): GuideLabel[] {
  const out = [...items].sort((a, b) => a.y - b.y).map((it) => ({ ...it, ly: it.y }));
  for (let i = 1; i < out.length; i++) out[i].ly = Math.max(out[i].y, out[i - 1].ly + gap);
  return out;
}

/** Space at the right of the sample text, in pixels. */
export const STAGE_END = 24;
/** The stage is this much narrower than the canvas, in pixels. */
export const STAGE_EDGE = 40;
/** The fit does not make the size smaller than this many pixels (the minimum of the Size slider). Below it, the canvas scrolls. */
export const MIN_FIT_SIZE = 24;

/**
 * Makes the scales smaller so that the widest text fits in `room` pixels.
 * `advances` are the text widths in font units. The factor is never less than `minFit`.
 * If `room` is not known (0 or less), the scales do not change.
 */
export function fitScales(ks: number[], advances: number[], room: number, minFit = 0): number[] {
  const textW = Math.max(0, ...ks.map((k, i) => k * (advances[i] ?? 0)));
  if (room <= 0 || textW <= room) return ks;
  const fit = Math.max(room / textW, minFit);
  return fit >= 1 ? ks : ks.map((k) => k * fit);
}

/** The size for the stage label: `size` px, or the smaller size after `fitScales` changed `k0` to `k`. */
export function fittedSize(size: number, k0: number, k: number): string {
  if (!(k0 > 0) || !(k > 0)) return `${size}px`;
  const fitted = Math.round((size * k) / k0);
  return fitted >= size ? `${size}px` : `${fitted}px (fitted from ${size}px)`;
}

export interface StageFont extends ScaleInput {
  /** The width of the sample text, in font units. */
  advance: number;
}

/**
 * The scales of a Compare stage. `left` is the space at the left of the text, `width` the canvas width.
 * `ks0` are the scales before the fit, `ks` after the fit, and `textW` is the widest text in pixels.
 */
export function stageScales(list: StageFont[], size: number, normalize: boolean, width: number, left: number) {
  const ks0 = fontScales(list, size, normalize);
  const minFit = Math.min(1, MIN_FIT_SIZE / size);
  const ks = fitScales(ks0, list.map((f) => f.advance), width - STAGE_EDGE - left - STAGE_END, minFit);
  const textW = Math.max(0, ...list.map((f, i) => f.advance * ks[i]));
  const stageW = Math.ceil(Math.max(width - STAGE_EDGE, left + textW + STAGE_END));
  return { ks0, ks, textW, stageW };
}
