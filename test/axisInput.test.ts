import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAxisInput } from '../src/lib/axisInput.ts';

const wght = { tag: 'wght', minValue: 300, defaultValue: 300, maxValue: 700 };
const slnt = { tag: 'slnt', minValue: -10, defaultValue: 0, maxValue: 0 };

test('a number in the range is the value', () => {
  assert.equal(parseAxisInput('640', wght), 640);
  assert.equal(parseAxisInput(' 640.5 ', wght), 640.5);
  assert.equal(parseAxisInput('-2.5', slnt), -2.5);
});

test('a number outside the range is clamped', () => {
  assert.equal(parseAxisInput('9000', wght), 700);
  assert.equal(parseAxisInput('-12', slnt), -10);
});

test('a value is rounded to 2 decimals, and stays in the range', () => {
  assert.equal(parseAxisInput('640.126', wght), 640.13);
  const odd = { tag: 'XTRA', minValue: 0, defaultValue: 0, maxValue: 0.996 };
  assert.equal(parseAxisInput('5', odd), 0.996);
});

test('text that is not a decimal number gives null', () => {
  for (const text of ['', '  ', 'x', '640x', '0x10', 'Infinity', '1e2', '-', '.']) {
    assert.equal(parseAxisInput(text, wght), null, text);
  }
});
