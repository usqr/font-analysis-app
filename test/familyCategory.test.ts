import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { familyCategoryNode, regularOf } from '../src/lib/filters/familyCategory.ts';
import type { StoredFontMeta } from '../src/types/index.ts';

const db = JSON.parse(fs.readFileSync('google-fonts-db.json', 'utf8')) as { fonts: StoredFontMeta[] };
const family = (name: string) => db.fonts.filter((f) => (f.preferredFamilyName ?? f.familyName) === name);

test('regularOf picks the upright regular, then any upright, then the first font', () => {
  const f = (weight: number, style: string) => ({ weight, style }) as StoredFontMeta;
  const fonts = [f(700, 'italic'), f(700, 'normal'), f(400, 'normal')];
  assert.equal(regularOf(fonts), fonts[2]);
  assert.equal(regularOf(fonts.slice(0, 2)), fonts[1]);
  assert.equal(regularOf(fonts.slice(0, 1)), fonts[0]);
});

test('familyCategoryNode: Allura is Script, not the "sans-serif" of its file (Analyze header)', () => {
  const allura = family('Allura');
  assert.ok(allura.length > 0);
  assert.equal(allura[0].category, 'sans-serif');
  assert.equal(familyCategoryNode(allura, true), 'script');
  assert.equal(familyCategoryNode(allura, false), 'script');
});

test('familyCategoryNode: a user override wins, and no fonts give no node', () => {
  const allura = family('Allura').map((f) => ({ ...f, categoryOverride: 'serif' as const }));
  assert.equal(familyCategoryNode(allura, true), 'serif');
  assert.equal(familyCategoryNode([], true), undefined);
});
