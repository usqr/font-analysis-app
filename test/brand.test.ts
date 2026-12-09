import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  BRAND_COLORS, BRAND_FILES, CROSSBAR, MARK_PATH, brandFileName, brandParts, brandSvg,
} from '../src/lib/brand.ts';
import { WORDMARK_PATHS } from '../src/lib/brandPaths.ts';

/** The pad on the left and on the right of the ink, in u, rounded to 2 decimals. */
function pads(viewBox: string, inkLeft: number, inkRight: number): [number, number] {
  const [x, , w] = viewBox.split(' ').map(Number);
  const r = (n: number) => Math.round(n * 100) / 100;
  return [r(inkLeft - x), r(x + w - inkRight)];
}

test('brandParts gives the mark a 32 by 32 box with the crossbar', () => {
  const mark = brandParts('mark');
  assert.equal(mark.viewBox, '1 0 32 32');
  assert.deepEqual(mark.ink, [MARK_PATH]);
  assert.equal(mark.accent, CROSSBAR);
});

test('brandParts gives the wordmark two ink paths and no accent', () => {
  for (const size of ['sm', 'lg'] as const) {
    const word = brandParts('wordmark', size);
    assert.equal(word.ink.length, 2);
    assert.equal(word.accent, null);
    assert.equal(word.height, 36);
  }
});

test('brandParts puts the mark, the word and the crossbar in the lockup', () => {
  const lockup = brandParts('lockup', 'lg');
  assert.equal(lockup.ink[0], MARK_PATH);
  assert.equal(lockup.ink.length, 3);
  assert.equal(lockup.accent, CROSSBAR);
  assert.match(lockup.viewBox, /^8 0 [\d.]+ 36$/);
  assert.ok(lockup.width > brandParts('wordmark', 'lg').width);
});

test('brandParts pads the two sides of the wordmark and the lockup by exactly 2 u', () => {
  for (const size of ['sm', 'lg'] as const) {
    const word = WORDMARK_PATHS[size];
    assert.deepEqual(pads(brandParts('wordmark', size).viewBox, word.left, word.right), [2, 2], `wordmark ${size}`);
    assert.deepEqual(pads(brandParts('lockup', size).viewBox, CROSSBAR.x, word.right), [2, 2], `lockup ${size}`);
  }
});

test('brandSvg uses the theme colors and the crossbar rect', () => {
  const light = brandSvg('lockup', 'light');
  assert.ok(light.includes(`fill="${BRAND_COLORS.light.ink}"`));
  assert.ok(light.includes(`<rect fill="${BRAND_COLORS.light.accent}" x="10" y="13" width="12" height="3"/>`));
  assert.ok(light.includes(`<path d="${MARK_PATH}"/>`));
  const dark = brandSvg('mark', 'dark');
  assert.ok(dark.includes(`fill="${BRAND_COLORS.dark.ink}"`));
  assert.ok(dark.includes(`fill="${BRAND_COLORS.dark.accent}"`));
});

test('brandSvg writes no rect for the wordmark', () => {
  assert.ok(!brandSvg('wordmark', 'light').includes('<rect'));
});

test('brandFileName adds -lg only for the large outlines', () => {
  assert.equal(brandFileName('mark', 'light'), 'fontgauge-mark-light.svg');
  assert.equal(brandFileName('lockup', 'dark', 'lg'), 'fontgauge-lockup-lg-dark.svg');
});

test('BRAND_FILES gives 10 unique file names in the two themes', () => {
  const names = BRAND_FILES.flatMap(([variant, size]) =>
    (['light', 'dark'] as const).map((theme) => brandFileName(variant, theme, size)));
  assert.equal(new Set(names).size, 10);
});

test('the committed files in public/brand match brandSvg (run npm run build:brand)', () => {
  for (const [variant, size] of BRAND_FILES) {
    for (const theme of ['light', 'dark'] as const) {
      const name = brandFileName(variant, theme, size);
      const file = readFileSync(new URL(`../public/brand/${name}`, import.meta.url), 'utf8');
      assert.equal(file, brandSvg(variant, theme, size), name);
    }
  }
});
