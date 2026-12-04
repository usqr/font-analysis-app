import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ComparedFont } from '../src/components/compare/types.ts';
import { cellDiff, compareRows, type CompareRow } from '../src/lib/compareMetrics.ts';
import { comparedMetrics } from '../src/lib/comparedFont.ts';
import { measureValues } from '../src/lib/axisSweep.ts';
import { fontAt } from '../src/lib/fontInstance.ts';
import { loadFont } from './axisSweep.ts';

const row = (values: (number | null)[], unit: boolean): CompareRow => ({ id: 'r', name: 'R', unit, digits: 0, values });
const fakeFont = (metrics: Partial<ComparedFont>) => metrics as ComparedFont;

test('cellDiff gives the difference to the baseline', () => {
  assert.equal(cellDiff(row([500, 520], true), 1, 0, [1000, 1000]), 20);
  assert.equal(cellDiff(row([500, 520], true), 0, 1, [1000, 1000]), -20);
  assert.equal(cellDiff(row([500, 500], true), 1, 0, [1000, 1000]), 0);
});

test('cellDiff gives null for the baseline, and without a baseline', () => {
  assert.equal(cellDiff(row([500, 520], true), 0, 0, [1000, 1000]), null);
  assert.equal(cellDiff(row([500, 520], true), 1, -1, [1000, 1000]), null);
});

test('cellDiff gives null if one of the two values is null', () => {
  assert.equal(cellDiff(row([null, 2], false), 1, 0, [1000, 1000]), null);
  assert.equal(cellDiff(row([2, null], false), 1, 0, [1000, 1000]), null);
  assert.equal(cellDiff(row([0, 2], false), 1, 0, [1000, 1000]), 2, '0 is a value');
});

test('different UPMs: no difference in font units, but a difference of ratios', () => {
  assert.equal(cellDiff(row([500, 1040], true), 1, 0, [1000, 2048]), null);
  assert.equal(cellDiff(row([1.5, 2], false), 1, 0, [1000, 2048]), 0.5);
  assert.equal(cellDiff(row([500, 1040, 520], true), 2, 0, [1000, 2048, 1000]), 20, 'only the UPM of the two fonts counts');
});

test('compareRows has the old rows, then the ratio rows', () => {
  const akshar = loadFont('test/fixtures/Akshar-VF.ttf');
  const fonts = [akshar, fontAt(akshar, { wght: 700 })];
  const points = fonts.map(measureValues);
  const rows = compareRows(fonts.map((f) => fakeFont(comparedMetrics(f))), points);
  assert.deepEqual(rows.map((r) => r.name),
    ['UPM', 'x-height', 'Cap height', 'Ascender', 'Descender', 'Glyphs', 'Contrast', 'Weight', 'o-width', 'Spacing']);
  assert.deepEqual(rows.filter((r) => r.unit).map((r) => r.id), ['upm', 'xh', 'cap', 'asc', 'desc']);
  const valuesOf = (id: string) => rows.find((r) => r.id === id)!.values;
  assert.deepEqual(valuesOf('xh'), [500, 520]);
  for (const id of ['contrast', 'weight', 'width', 'spacing'] as const) {
    assert.deepEqual(valuesOf(id), points.map((p) => p[id]));
    assert.notEqual(valuesOf(id)[0], null);
  }
});

test('compareRows: a font without measurements, or with a null metric, has a null value', () => {
  const fonts = [fakeFont({ upm: 1000, xh: 500 }), fakeFont({ upm: 1000, xh: 520 })];
  const rows = compareRows(fonts, [null, { contrast: null, weight: 0.5, xHeight: 520, width: 1, spacing: 9 }]);
  const valuesOf = (id: string) => rows.find((r) => r.id === id)!.values;
  assert.deepEqual(valuesOf('contrast'), [null, null]);
  assert.deepEqual(valuesOf('weight'), [null, 0.5]);
  assert.deepEqual(valuesOf('xh'), [500, 520]);
});
