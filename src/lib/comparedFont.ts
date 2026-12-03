// Metrics and names of the font versions in the Compare tab.
import type { Font } from 'opentype.js';
import { readAxes } from './fontAxes';
import type { StoredFontMeta } from '../types';
import { entryKey, type CompareEntry, type CompareRef } from './compareEntries';
import { compareLabel, styleName } from './familyFaces';
import { allAxisValues, canonicalAxes, type AxisValues } from './fontInstance';
import { round2 } from './format';
import { superFamilyName, weightLabel, widthQualifier } from './fontFamilies';
import { measureXHeight } from './glyphMeasures';

export interface ComparedMetrics {
  xh: number;
  cap: number;
  asc: number;
  desc: number;
  upm: number;
  glyphs: number;
}

/** The metrics of a font, or of an instance from `fontAt`, in font units. */
export function comparedMetrics(instance: Font): ComparedMetrics {
  const upm = instance.unitsPerEm;
  const heights = measureXHeight(instance);
  return {
    xh: heights?.xHeight ?? upm * 0.5,
    cap: heights?.capHeight ?? upm * 0.7,
    asc: instance.ascender,
    desc: instance.descender,
    upm,
    glyphs: instance.glyphs.length,
  };
}

/** The axis values that differ from the default: `wght 640 · wdth 90`, or `Default`. */
export function versionLabel(font: Font, axes?: AxisValues): string {
  const values = allAxisValues(font, axes);
  return readAxes(font)
    .map((a) => ({ tag: a.tag, v: round2(values[a.tag]), def: round2(a.defaultValue) }))
    .filter(({ v, def }) => v !== def)
    .map(({ tag, v }) => `${tag} ${v}`)
    .join(' · ') || 'Default';
}

/** The style name of a version. `axes` has the form of `canonicalAxes`. */
export function versionStyle(font: Font, axes: AxisValues | undefined, subfamily: string): string {
  if (readAxes(font).length === 0) return subfamily;
  if (axes?.wght === undefined || Object.keys(axes).length > 1) return versionLabel(font, axes);
  return `${weightLabel(axes.wght)}${/italic|oblique/i.test(subfamily) ? ' Italic' : ''}`;
}

/** The Compare entry of a library file at `values`. `font` is the parsed file. */
export function versionEntry(meta: StoredFontMeta, font: Font, values: AxisValues): CompareEntry {
  const axes = canonicalAxes(font, values);
  const ref: CompareRef = { fontId: meta.id, ...(axes && { axes }) };
  const family = superFamilyName(meta);
  const name = styleName(family, widthQualifier(meta) || 'Default');
  const oblique = meta.style === 'oblique';
  const italic = oblique || meta.style === 'italic';
  // A static file has no axis values, so its label is the style, as in the Library.
  const label = readAxes(font).length > 0
    ? `${compareLabel(name, null, italic, oblique)} ${versionLabel(font, axes)}`
    : compareLabel(name, meta.weight, italic, oblique);
  return { ...ref, key: entryKey(ref), family, label };
}
