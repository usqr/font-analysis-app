import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { StoredFontMeta } from '../src/types';
import { parse } from '../src/lib/opentype.ts';
import { allAxisValues, fontAt } from '../src/lib/fontInstance.ts';
import { comparedMetrics, editedEntry, versionEntry, versionLabel, versionStyle } from '../src/lib/comparedFont.ts';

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
  assert.equal(versionStyle(akshar, { wght: 640 }, 'Light'), 'wght 640', 'a weight between two names has no name');
  assert.equal(versionStyle(akshar, { wght: 300, CTRS: 50 }, 'Light'), 'CTRS 50');
  assert.equal(versionStyle(akshar, { wght: 640 }, 'Light Italic'), 'Italic wght 640', 'a slanted file keeps its slant');
  assert.equal(versionStyle(akshar, { wght: 300, CTRS: 50 }, 'Light Oblique'), 'Oblique CTRS 50');
  assert.equal(versionStyle(lato, undefined, 'Regular'), 'Regular');
});

test('versionEntry gives the entry of a library version', () => {
  const meta = { id: 'a', familyName: 'Akshar Light', preferredFamilyName: 'Akshar', subfamilyName: 'Light', weight: 300, style: 'normal' } as StoredFontMeta;
  assert.deepEqual(versionEntry(meta, akshar, { wght: 640.004, CTRS: 0 }),
    { key: 'a@wght:640', fontId: 'a', axes: { wght: 640 }, family: 'Akshar', label: 'Akshar wght 640' });
  assert.deepEqual(versionEntry({ ...meta, style: 'italic' }, akshar, { CTRS: 50 }),
    { key: 'a@CTRS:50;wght:300', fontId: 'a', axes: { wght: 300, CTRS: 50 }, family: 'Akshar', label: 'Akshar Italic CTRS 50' });
  assert.equal(versionEntry(meta, akshar, {}).label, 'Akshar Default');
});

test('versionEntry of a static file has the label of the Library and no axes', () => {
  const meta = { id: 'l', familyName: 'Lato', subfamilyName: 'Bold Italic', weight: 700, style: 'italic' } as StoredFontMeta;
  assert.deepEqual(versionEntry(meta, lato, {}), { key: 'l', fontId: 'l', family: 'Lato', label: 'Lato Bold Italic' });
});

test('versionEntry of a static file keeps the width name', () => {
  const meta = { id: 'l', familyName: 'Lato Condensed', preferredFamilyName: 'Lato', subfamilyName: 'Bold', weight: 700, style: 'normal', width: 3 } as unknown as StoredFontMeta;
  assert.match(versionEntry(meta, lato, {}).label, /Condensed/);
});

test('editedEntry gives the tray entry of an edited version', () => {
  assert.deepEqual(editedEntry({ fontId: 'a', axes: { wght: 640 } }, akshar, { family: 'Akshar', subfamily: 'Light' }),
    { key: 'a@wght:640', fontId: 'a', axes: { wght: 640 }, family: 'Akshar', label: 'Akshar wght 640' });
  assert.equal(editedEntry({ fontId: 'a' }, akshar, { family: 'Akshar', subfamily: 'Light Italic' }).label, 'Akshar Italic Default');
});
