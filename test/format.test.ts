import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pctOf, signedFixed, signedInt } from '../src/lib/format.ts';

test('signedInt rounds and uses a typographic minus', () => {
  assert.equal(signedInt(-212.4), '−212');
  assert.equal(signedInt(-0.4), '0');
  assert.equal(signedInt(731.6), '732');
});

test('signedFixed shows the sign, but not for a value that rounds to zero', () => {
  assert.equal(signedFixed(1.234, 2), '+1.23');
  assert.equal(signedFixed(-1.5, 2), '−1.50');
  assert.equal(signedFixed(-0.001, 2), '0.00');
  assert.equal(signedFixed(12.6, 0), '+13');
});

test('pctOf gives the position in the range, and 0% for an empty range', () => {
  assert.equal(pctOf(150, 100, 200), '50%');
  assert.equal(pctOf(5, 5, 5), '0%');
});
