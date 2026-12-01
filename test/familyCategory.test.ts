import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { familyCategoryNode, regularOf } from '../src/lib/filters/familyCategory.ts';
import { superFamilyName } from '../src/lib/fontFamilies.ts';
import type { StoredFontMeta } from '../src/types/index.ts';

const db = JSON.parse(fs.readFileSync('google-fonts-db.json', 'utf8')) as { fonts: StoredFontMeta[] };
/** The members of a family, with the same key as the Library and Analyze views. */
const family = (name: string) => db.fonts.filter((f) => superFamilyName(f) === name);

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

test('regularOf and familyCategoryNode do not depend on the font order (Library vs Analyze)', () => {
  const f = (id: string, weight: number) => ({ id, weight, style: 'normal' }) as StoredFontMeta;
  const fonts = [f('b', 400), f('a', 400), f('c', 700)];
  assert.equal(regularOf(fonts).id, 'a');
  assert.equal(regularOf([...fonts].reverse()).id, 'a');
  for (const name of ['Allura', 'Roboto', 'Roboto Slab', 'Nabla']) {
    const fam = family(name);
    assert.equal(familyCategoryNode([...fam].reverse(), true), familyCategoryNode(fam, true), name);
  }
});
