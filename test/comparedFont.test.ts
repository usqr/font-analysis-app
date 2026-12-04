import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse } from '../src/lib/opentype.ts';
import { allAxisValues, fontAt } from '../src/lib/fontInstance.ts';
import { comparedMetrics, versionLabel, versionStyle } from '../src/lib/comparedFont.ts';

const load = (p: string) => { const b = fs.readFileSync(p); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const akshar = load('test/fixtures/Akshar-VF.ttf'); // wght 300..700 (default 300), CTRS 0..100
const lato = load('public/fonts/Lato-Regular.ttf');

test('Compare measures the instance', () => {
  assert.equal(comparedMetrics(akshar).xh, 500);
  assert.equal(comparedMetrics(fontAt(akshar, { wght: 700 })).xh, 520);
  assert.equal(comparedMetrics(akshar).xh, 500, 'the base is not changed');
});

test('allAxisValues gives every axis', () => {
  assert.deepEqual(allAxisValues(akshar, { wght: 700 }), { wght: 700, CTRS: 0 });
  assert.deepEqual(allAxisValues(akshar, { wght: 9999, opsz: 12 }), { wght: 700, CTRS: 0 });
  assert.deepEqual(allAxisValues(lato), {});
});

test('versionLabel shows only the differences', () => {
  assert.equal(versionLabel(akshar, { wght: 700, CTRS: 0 }), 'wght 700');
  assert.equal(versionLabel(akshar, { wght: 640, CTRS: 50 }), 'wght 640 · CTRS 50');
  assert.equal(versionLabel(akshar), 'Default');
});

test('versionStyle: the name of a weight, the axis values, or the style of a static file', () => {
  assert.equal(versionStyle(akshar, { wght: 700 }, 'Light'), 'Bold');
  assert.equal(versionStyle(akshar, { wght: 700 }, 'Light Italic'), 'Bold Italic');
  assert.equal(versionStyle(akshar, { wght: 300, CTRS: 50 }, 'Light'), 'CTRS 50');
  assert.equal(versionStyle(lato, undefined, 'Regular'), 'Regular');
});
