import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { binValues, histogramPath, nextRange, snapToExtent } from '../src/lib/histogram.ts';

test('snapToExtent moves values near the ends to the ends', () => {
  const [min, max] = [0.1, 0.7];
  const step = (max - min) / 100;
  // The last step of a range input can stop just below the maximum.
  assert.equal(snapToExtent(min + 99.99 * step, min, max, step), max);
  assert.equal(snapToExtent(min + 0.01 * step, min, max, step), min);
  assert.equal(snapToExtent(0.4, min, max, step), 0.4);
});

test('binValues without clamp skips the values outside the extent', () => {
  const values = [0, 0.5, 1, 2, -1];
  assert.deepEqual(binValues(values, 0, 1, 2), [2, 3]);
  assert.deepEqual(binValues(values, 0, 1, 2, false), [1, 2]);
});

test('histogramPath changes when the extent narrows', () => {
  const values = [0.1, 0.2, 0.3, 0.8, 0.9];
  const all = histogramPath(binValues(values, 0.1, 0.9, 8), 240, 44);
  const some = histogramPath(binValues(values.slice(0, 3), 0.1, 0.3, 8), 240, 44);
  assert.notEqual(all, some);
  assert.match(some, /^M0,44.*Z$/);
});

describe('nextRange', () => {
  const all: [number, number] = [0, 10];
  const dyn: [number, number] = [2, 6];

  test('without a stored range, a moved thumb keeps the other end at the library end', () => {
    assert.deepEqual(nextRange(undefined, 0, 3, dyn, all), [3, 10]);
    assert.deepEqual(nextRange(undefined, 1, 5, dyn, all), [0, 5]);
  });

  test('the other end keeps its stored value, also when the display clamps it', () => {
    // Stored [1, 8]; the slider shows [2, 6]. Moving the minimum must not store 6 as the maximum.
    assert.deepEqual(nextRange([1, 8], 0, 4, dyn, all), [4, 8]);
    assert.deepEqual(nextRange([1, 8], 1, 5, dyn, all), [1, 5]);
  });

  test('a thumb at an end of the dynamic extent stores the library end', () => {
    assert.deepEqual(nextRange([3, 5], 0, 2, dyn, all), [0, 5]);
    assert.deepEqual(nextRange([3, 5], 1, 6, dyn, all), [3, 10]);
  });

  test('a thumb does not pass the other thumb as shown', () => {
    assert.deepEqual(nextRange([3, 4], 0, 5, dyn, all), [4, 4]);
    assert.deepEqual(nextRange([3, 4], 1, 2.5, dyn, all), [3, 3]);
  });
});
