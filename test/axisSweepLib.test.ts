import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFont } from './axisSweep.ts';
import { lineSegments, measureSample, sampleStops, sweepSummary, type SweepPoint } from '../src/lib/axisSweep.ts';
import { analyzeProportions } from '../src/analysis/proportions.ts';
import { analyzeSpacing } from '../src/analysis/spacing.ts';
import { fontAt } from '../src/lib/fontInstance.ts';
import { measureContrast, measureWeight } from '../src/lib/glyphMeasures.ts';

const akshar = loadFont('test/fixtures/Akshar-VF.ttf');
const axis = (minValue: number, maxValue: number) => ({ tag: 'wght', minValue, defaultValue: minValue, maxValue });
/** Points at 0, 1, 2, ... with these contrast values. */
const points = (contrasts: (number | null)[]): SweepPoint[] => contrasts.map((contrast, at) =>
  ({ at, values: { contrast, weight: null, xHeight: 500, width: 1, spacing: 10 } }));

test('sampleStops gives evenly spaced values, with both ends', () => {
  assert.deepEqual(sampleStops(axis(300, 700)), [300, 340, 380, 420, 460, 500, 540, 580, 620, 660, 700]);
  assert.deepEqual(sampleStops(axis(-10, 0), 3), [-10, -5, 0]);
  assert.deepEqual(sampleStops(axis(0, 1)), [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
  const ends = sampleStops(axis(0.1, 0.7));
  assert.deepEqual([ends[0], ends.at(-1)], [0.1, 0.7]);
});

test('sampleStops gives one stop for an axis without a range', () => {
  assert.deepEqual(sampleStops(axis(400, 400)), [400]);
  assert.deepEqual(sampleStops(axis(300, 700), 1), [300]);
});

test('measureSample measures the font at the axis value', () => {
  const p = measureSample(akshar, 'wght', 700, {});
  const bold = fontAt(akshar, { wght: 700 });
  assert.equal(p.at, 700);
  assert.deepEqual(p.values, {
    contrast: measureContrast(bold, 'o')!.contrastRatio,
    weight: measureWeight(bold)!.fillRatio,
    xHeight: 520,
    width: analyzeProportions(bold)!.widthToHeightRatio,
    spacing: analyzeSpacing(bold)!.ratio,
  });
});

test('measureSample keeps the other axes and replaces the value of the swept axis', () => {
  const axes = { wght: 300, CTRS: 100 };
  const p = measureSample(akshar, 'wght', 700, axes);
  assert.deepEqual(p, measureSample(akshar, 'wght', 700, { CTRS: 100 }));
  assert.notDeepEqual(p.values, measureSample(akshar, 'wght', 700, {}).values);
  assert.deepEqual(axes, { wght: 300, CTRS: 100 });
});

test('measureSample gives null for a metric that has no value', () => {
  const noO: typeof akshar = Object.create(akshar);
  noO.charToGlyph = (c: string) => akshar.charToGlyph(c === 'o' ? '漢' : c);
  const { values } = measureSample(noO, 'wght', 700, {});
  assert.deepEqual(values, { contrast: null, weight: null, xHeight: 520, width: null, spacing: null });
});

test('lineSegments starts a new segment after a null', () => {
  assert.deepEqual(lineSegments(points([1, null, 2, 3]), 'contrast'), [
    [{ at: 0, v: 1 }],
    [{ at: 2, v: 2 }, { at: 3, v: 3 }],
  ]);
  assert.equal(lineSegments(points([null, 1, null, null, 2, null]), 'contrast').length, 2);
  assert.deepEqual(lineSegments(points([null, null]), 'contrast'), []);
  assert.deepEqual(lineSegments([], 'contrast'), []);
});

test('sweepSummary ignores null values', () => {
  assert.deepEqual(sweepSummary(points([null, 2, 5, null, 1, null]), 'contrast'), { min: 1, max: 5, change: -1 });
  assert.deepEqual(sweepSummary(points([0, 2]), 'contrast'), { min: 0, max: 2, change: 2 });
  assert.equal(sweepSummary(points([null, null]), 'contrast'), null);
  assert.equal(sweepSummary([], 'contrast'), null);
});
