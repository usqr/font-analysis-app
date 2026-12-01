import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse } from '../src/lib/opentype.ts';
import { hasGlyphs } from '../src/lib/glyphMeasures.ts';
import { analyzeSpacing } from '../src/analysis/spacing.ts';
import { computeFullAnalysis } from '../server/scanner.ts';

const b = fs.readFileSync('public/fonts/Lato-Regular.ttf');
const lato = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
/** Lato without the "z": charToGlyph gives .notdef, as opentype.js does for a missing character. */
const noZ: typeof lato = Object.create(lato);
noZ.charToGlyph = (c: string) => lato.charToGlyph(c === 'z' ? '漢' : c);

test('hasGlyphs is false when one character of the text is missing', () => {
  assert.equal(hasGlyphs(lato, 'Hamburgerfonsz'), true);
  assert.equal(hasGlyphs(lato, 'Hamburgerfons漢'), false);
  assert.equal(hasGlyphs(noZ, 'Hamburgerfonsz'), false);
});

test('analyzeSpacing gives null when a letter of the test text is missing', () => {
  assert.equal(analyzeSpacing(noZ), null);
});

test('computeFullAnalysis takes its spacing from analyzeSpacing', () => {
  assert.deepEqual(computeFullAnalysis(lato).spacing, analyzeSpacing(lato));
  assert.equal(computeFullAnalysis(noZ).spacing, null);
});

test('analyzeSpacing measures the test text when all letters are present', () => {
  const s = analyzeSpacing(lato);
  assert.ok(s);
  assert.equal(s.charCount, 14);
  assert.ok(s.ratio > 5 && s.ratio < 15, `ratio ${s.ratio}`);
  assert.equal(s.avgCharWidth, s.totalAdvanceWidth / 14);
});
