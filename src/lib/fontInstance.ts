import type { Font, Glyph } from 'opentype.js';
import { readAxes } from './fontAxes.js';

/** Axis tag → value, for example { wght: 700, wdth: 90 }. */
export type AxisValues = Record<string, number>;

const instances = new WeakMap<Font, { base: Font; values: AxisValues }>();

/** The axis values of an instance from `fontAt`, or null for the font itself. */
export function axisValuesOf(font: Font): AxisValues | null {
  return instances.get(font)?.values ?? null;
}

/** The font that an instance from `fontAt` comes from, or `font` itself. */
export function baseFontOf(font: Font): Font {
  return instances.get(font)?.base ?? font;
}

/** The value of each axis of the font, clamped to the axis range. An axis that `axes` does not have gets its default. */
export function allAxisValues(font: Font, axes: AxisValues = {}): AxisValues {
  return Object.fromEntries(readAxes(font).map((a) =>
    [a.tag, Math.min(a.maxValue, Math.max(a.minValue, axes[a.tag] ?? a.defaultValue))]));
}

/** The values of all axes; null if all values are the defaults. */
function effectiveValues(font: Font, values: AxisValues): AxisValues | null {
  const coords = allAxisValues(font, values);
  return readAxes(font).some((a) => coords[a.tag] !== a.defaultValue) ? coords : null;
}

/**
 * The font at the given axis values. The result is a view of `font`:
 * `charToGlyph` returns the glyph with the variation applied (outline and
 * advance width). Everything else comes from `font`. For a static font, or
 * for the default values, the result is `font`.
 */
export function fontAt(font: Font, values: AxisValues): Font {
  const variation = font.variation;
  const coords = variation ? effectiveValues(font, values) : null;
  if (!variation || !coords) return font;

  const glyphs = new Map<number, Glyph>();
  const instance = Object.create(font) as Font;
  instance.charToGlyph = (char: string) => {
    const g = font.charToGlyph(char);
    if (!g) return g;
    let varied = glyphs.get(g.index);
    if (!varied) {
      // getTransform writes the varied metrics into the original glyph too. Restore them.
      const { advanceWidth, leftSideBearing } = g;
      varied = variation.getTransform(g, coords);
      const metrics = { advanceWidth: varied.advanceWidth, leftSideBearing: varied.leftSideBearing };
      Object.assign(g, { advanceWidth, leftSideBearing });
      Object.assign(varied, metrics);
      // A transformed glyph does not know the em size, and glyphCommands() needs it.
      varied.path.unitsPerEm = font.unitsPerEm;
      glyphs.set(g.index, varied);
    }
    return varied;
  };
  instances.set(instance, { base: font, values: coords });
  return instance;
}

/** Stable key for a set of axis values: "" for the defaults. */
export function axisValuesKey(font: Font, values: AxisValues): string {
  const coords = font.variation ? effectiveValues(font, values) : null;
  return coords ? Object.entries(coords).map(([t, v]) => `${t}=${v}`).join(',') : '';
}

/** The axis values in a key from `axisValuesKey`. */
export function parseAxisValuesKey(key: string): AxisValues {
  const values: AxisValues = {};
  for (const part of key ? key.split(',') : []) {
    const [tag, v] = part.split('=');
    values[tag] = Number(v);
  }
  return values;
}

export const round2 = (v: number) => Math.round(v * 100) / 100 + 0; // "+ 0" changes -0 to 0

const isTag = (tag: string) => /^[\x21-\x7e ]{4}$/.test(tag) && !/[,;:@]/.test(tag);

/** The items with a valid tag and a finite number, rounded to 2 decimals. */
export function validAxes(axes: object): AxisValues {
  const out: AxisValues = {};
  for (const [tag, value] of Object.entries(axes)) {
    const v = typeof value === 'number' ? round2(value) : NaN;
    if (isTag(tag) && Number.isFinite(v)) out[tag] = v;
  }
  return out;
}

/** The URL form of the axis values, for example `CTRS:50;wght:700`, with sorted tags. */
export function axesParam(axes: AxisValues): string {
  return Object.entries(validAxes(axes))
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([tag, v]) => `${tag}:${v}`)
    .join(';');
}

/** The axis values in a URL form from `axesParam`. Items that are not valid are dropped. */
export function parseAxesParam(s: string): AxisValues {
  const items = s.split(';').map((item) => item.split(':'))
    .filter((parts) => parts.length === 2 && parts[1].trim() !== '')
    .map(([tag, v]) => [tag, Number(v)] as const);
  return validAxes(Object.fromEntries(items));
}

/**
 * One form for each version of `font`: the values are clamped and rounded, and
 * unknown tags and default values are removed. `wght` stays at its default
 * value too, because the Library menu always gives a `wght`.
 */
export function canonicalAxes(font: Font, axes: AxisValues): AxisValues | undefined {
  const values = allAxisValues(font, axes);
  const out: AxisValues = {};
  for (const a of readAxes(font)) {
    const v = round2(values[a.tag]);
    if (a.tag === 'wght' || v !== round2(a.defaultValue)) out[a.tag] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

/** The CSS `font-variation-settings` value for the axis values ("normal" for none). */
export function variationSettings(values: AxisValues): string {
  const parts = Object.entries(values).map(([tag, v]) => `'${tag}' ${v}`);
  return parts.length ? parts.join(', ') : 'normal';
}
