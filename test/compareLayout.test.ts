import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_FIT_SIZE, STAGE_EDGE, STAGE_END, fitScales, fittedSize, fontScales, spreadLabels, stageScales } from '../src/lib/compareLayout.ts';
import { binValues, histogramPath } from '../src/lib/histogram.ts';

test('fontScales gives pixels for each unit, and can match x-heights', () => {
  const list = [{ upm: 1000, xHeight: 500 }, { upm: 2000, xHeight: 800 }];
  assert.deepEqual(fontScales(list, 100, false), [0.1, 0.05]);
  const [a, b] = fontScales(list, 100, true);
  assert.equal(a * 500, 50);
  assert.ok(Math.abs(b * 800 - 50) < 1e-9);
  assert.deepEqual(fontScales([], 100, true), []);
});

test('fitScales makes the widest text fit the room, and keeps the ratio of unequal scales', () => {
  // Two fonts with different UPMs: 120/2048 and 120/1000 pixels for each unit.
  const ks = [120 / 2048, 120 / 1000];
  const advances = [20000, 8000];
  const fitted = fitScales(ks, advances, 1000);
  const widths = fitted.map((k, i) => k * advances[i]);
  assert.ok(Math.abs(Math.max(...widths) - 1000) < 1e-9);
  assert.ok(Math.abs(fitted[1] / fitted[0] - ks[1] / ks[0]) < 1e-12);
});

test('fitScales does not change text that fits, or a room that is not known', () => {
  const ks = [0.1, 0.05];
  assert.equal(fitScales(ks, [5000, 8000], 600), ks);
  assert.equal(fitScales(ks, [50000, 8000], 0), ks);
  assert.equal(fitScales(ks, [50000, 8000], -40), ks);
  assert.deepEqual(fitScales([], [], 100), []);
});

test('fitScales counts a missing advance as 0', () => {
  const fitted = fitScales([0.1, 0.1], [20000], 1000);
  assert.deepEqual(fitted.map((k) => Math.round(k * 1e6)), [50000, 50000]);
});

test('fitScales stops at minFit when the room is very small', () => {
  const ks = [0.1, 0.2];
  assert.deepEqual(fitScales(ks, [20000, 10000], 10, 0.2), [0.1 * 0.2, 0.2 * 0.2]);
  assert.equal(fitScales(ks, [20000, 10000], 10, 1), ks);
});

test('stageScales keeps the size at MIN_FIT_SIZE or more, and the stage then becomes wider than the canvas', () => {
  const list = [{ upm: 1000, xHeight: 500, advance: 8000 }];
  const { ks0, ks, textW, stageW } = stageScales(list, 120, false, 375, 136);
  assert.equal(ks[0] * 1000, MIN_FIT_SIZE);
  assert.equal(fittedSize(120, ks0[0], ks[0]), `${MIN_FIT_SIZE}px (fitted from 120px)`);
  assert.equal(stageW, Math.ceil(136 + textW + STAGE_END));
  assert.ok(stageW > 375 - STAGE_EDGE);
});

test('stageScales fits the text in the canvas when the room is large enough', () => {
  const list = [{ upm: 2048, xHeight: 1100, advance: 20000 }, { upm: 2048, xHeight: 1082, advance: 18688 }];
  const { ks, textW, stageW } = stageScales(list, 120, false, 1100, 136);
  assert.ok(Math.abs(textW - (1100 - STAGE_EDGE - 136 - STAGE_END)) < 1e-9);
  assert.equal(stageW, 1100 - STAGE_EDGE);
  assert.equal(ks[0], ks[1]);
});

test('fittedSize names the size after the fit', () => {
  assert.equal(fittedSize(120, 0.1, 0.1), '120px');
  assert.equal(fittedSize(120, 0.1, 0.075), '90px (fitted from 120px)');
  // A factor that rounds to the same size is not a fit.
  assert.equal(fittedSize(120, 0.1, 0.0999), '120px');
  assert.equal(fittedSize(120, 0, 0.05), '120px');
  assert.equal(fittedSize(120, Number.NaN, 0.05), '120px');
  assert.equal(fittedSize(120, 0.1, Number.NaN), '120px');
});

test('spreadLabels keeps a minimum gap and sorts from top to bottom', () => {
  const out = spreadLabels([{ name: 'base', y: 100 }, { name: 'x', y: 40 }, { name: 'cap', y: 35 }], 14);
  assert.deepEqual(out.map((l) => [l.name, l.ly]), [['cap', 35], ['x', 49], ['base', 100]]);
});

test('binValues puts the maximum in the last bin', () => {
  assert.deepEqual(binValues([0, 0.5, 1, 1], 0, 1, 4), [1, 0, 1, 2]);
  assert.deepEqual(binValues([3, 3], 3, 3, 2), [2, 0]);
});

test('histogramPath closes the area on the base line', () => {
  assert.equal(histogramPath([0, 2], 10, 10), 'M0,10L0.0,10.0L10.0,2.0L10,10Z');
  assert.equal(histogramPath([], 10, 10), '');
});
