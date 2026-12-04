// The rows of the Compare table, and the differences to a baseline font.
import type { ComparedFont } from '../components/compare/types';
import type { SweepMetric, SweepPoint } from './axisSweep';
import type { ComparedMetrics } from './comparedFont';

export interface CompareRow {
  id: string;
  name: string;
  /** True if the values are in font units. */
  unit: boolean;
  digits: number;
  /** One value for each font. Null if a font has no value. */
  values: (number | null)[];
}

type Def<Id> = [id: Id, name: string, unit: boolean, digits: number];

const FONT_ROWS: Def<keyof ComparedMetrics>[] = [
  ['upm', 'UPM', true, 0],
  ['xh', 'x-height', true, 0],
  ['cap', 'Cap height', true, 0],
  ['asc', 'Ascender', true, 0],
  ['desc', 'Descender', true, 0],
  ['glyphs', 'Glyphs', false, 0],
];

const RATIO_ROWS: Def<SweepMetric>[] = [
  ['contrast', 'Contrast', false, 2],
  ['weight', 'Weight', false, 3],
  ['width', 'o-width', false, 3],
  ['spacing', 'Spacing', false, 2],
];

/** The rows of the table. `points` has null for a font that is not measured yet. */
export function compareRows(fonts: ComparedFont[], points: (SweepPoint['values'] | null)[]): CompareRow[] {
  return [
    ...FONT_ROWS.map(([id, name, unit, digits]) => ({ id, name, unit, digits, values: fonts.map((f) => f[id]) })),
    ...RATIO_ROWS.map(([id, name, unit, digits]) => ({ id, name, unit, digits, values: points.map((p) => p?.[id] ?? null) })),
  ];
}

/**
 * The difference of font `i` to the font `base` (-1 for no baseline). Null if there is none to show.
 * Values in font units compare only if the two fonts have the same UPM.
 */
export function cellDiff(row: CompareRow, i: number, base: number, upm: number[]): number | null {
  if (base < 0 || i === base || (row.unit && upm[i] !== upm[base])) return null;
  const value = row.values[i];
  const reference = row.values[base];
  return value === null || reference === null ? null : value - reference;
}
