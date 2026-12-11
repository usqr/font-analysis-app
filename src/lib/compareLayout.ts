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

/**
 * Makes the scales smaller so that the widest text fits in `room` pixels.
 * `advances` are the text widths in font units. If `room` is not known (0 or less), the scales do not change.
 */
export function fitScales(ks: number[], advances: number[], room: number): number[] {
  const textW = Math.max(0, ...ks.map((k, i) => k * (advances[i] ?? 0)));
  if (room <= 0 || textW <= room) return ks;
  const fit = room / textW;
  return ks.map((k) => k * fit);
}

/** The size for the stage label: `size` px, or the smaller size after `fitScales` changed `k0` to `k`. */
export function fittedSize(size: number, k0: number, k: number): string {
  if (!(k0 > 0) || k >= k0) return `${size}px`;
  return `${Math.round((size * k) / k0)}px (fitted from ${size}px)`;
}
