// Number formats that more than one view uses.

const MINUS = '−';

/** `n` rounded to a whole number, with a typographic minus sign. */
export function signedInt(n: number): string {
  const r = Math.round(n);
  return r < 0 ? `${MINUS}${-r}` : String(r);
}

/** `n` with a fixed number of decimals and its sign. A value that rounds to zero has no sign. */
export function signedFixed(n: number, decimals: number): string {
  const text = Math.abs(n).toFixed(decimals);
  if (Number(text) === 0) return text;
  return `${n < 0 ? MINUS : '+'}${text}`;
}

/** The position of `v` between `min` and `max`, as a CSS percentage. */
export function pctOf(v: number, min: number, max: number): string {
  return `${((v - min) / (max - min || 1)) * 100}%`;
}

/** `v` rounded to 2 decimals. */
export const round2 = (v: number) => Math.round(v * 100) / 100 + 0; // "+ 0" changes -0 to 0
