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

/** "Italic" or "Oblique" if the style name has it. */
function slantName(subfamily: string): string {
  if (/oblique/i.test(subfamily)) return 'Oblique';
  return /italic/i.test(subfamily) ? 'Italic' : '';
}

/** The style name of a version. Only a weight such as 600 has a name, so 640 shows its value. `axes` has the form of `canonicalAxes`. */
export function versionStyle(font: Font, axes: AxisValues | undefined, subfamily: string): string {
  if (readAxes(font).length === 0) return subfamily;
  const named = axes?.wght !== undefined && axes.wght % 100 === 0 && axes.wght <= 900;
  if (!named || Object.keys(axes).length > 1) return `${slantName(subfamily)} ${versionLabel(font, axes)}`.trim();
  return `${weightLabel(axes.wght)}${slantName(subfamily) && ' Italic'}`;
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

/** The tray entry of a version after an edit in Compare. The Compare tab does not have the library record of the file. */
export function editedEntry(ref: CompareRef, font: Font, { family, subfamily }: { family: string; subfamily: string }): CompareEntry {
  const oblique = /oblique/i.test(subfamily);
  const name = compareLabel(family, null, oblique || /italic/i.test(subfamily), oblique);
  return { ...ref, key: entryKey(ref), family, label: `${name} ${versionLabel(font, ref.axes)}` };
}
