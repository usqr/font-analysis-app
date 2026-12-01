import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeRatio, weightClass } from '../src/lib/analyzeLabels.ts';

test('describeRatio names the "o" proportions at each threshold', () => {
  assert.equal(describeRatio(0.89), 'Condensed');
  assert.equal(describeRatio(0.9), 'Slightly narrow');
  assert.equal(describeRatio(0.97), 'Circular');
  assert.equal(describeRatio(1), 'Circular');
  assert.equal(describeRatio(1.03), 'Circular');
  assert.equal(describeRatio(1.031), 'Slightly wide');
  assert.equal(describeRatio(1.1), 'Slightly wide');
  assert.equal(describeRatio(1.11), 'Extended');
});

test('weightClass names the weight at each fill threshold', () => {
  assert.equal(weightClass(19.9), 'Thin / Hairline');
  assert.equal(weightClass(20), 'Light');
  assert.equal(weightClass(28), 'Regular');
  assert.equal(weightClass(35), 'Medium / Semi-bold');
  assert.equal(weightClass(42), 'Bold');
  assert.equal(weightClass(50), 'Black / Heavy');
});
