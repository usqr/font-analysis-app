import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse, flattenNames } from '../src/lib/opentype.ts';
import { fontAt, axisValuesKey, parseAxisValuesKey, variationSettings, baseFontOf, axisValuesOf, axesParam, parseAxesParam, canonicalAxes } from '../src/lib/fontInstance.ts';
import { glyphCommands } from '../src/lib/glyphPath.ts';
import { layoutText } from '../src/lib/textLayout.ts';
import { analyzeProportions } from '../src/analysis/proportions.ts';
import { measureXHeight, measureFillRatio, realGlyph } from '../src/lib/glyphMeasures.ts';

const load = (p: string) => { const b = fs.readFileSync(p); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const akshar = load('test/fixtures/Akshar-VF.ttf'); // wght 300..700 (default 300), CTRS 0..100
const lato = load('public/fonts/Lato-Regular.ttf');

test('flattenNames merges the platforms, and the Windows names win', () => {
  const flat = flattenNames({ macintosh: { fontFamily: { en: 'Mac' }, version: { en: '1' } }, windows: { fontFamily: { en: 'Win' } } });
  assert.deepEqual(flat, { fontFamily: { en: 'Win' }, version: { en: '1' } });
  assert.equal(lato.names.fontFamily?.en, 'Lato');
});

test('glyphCommands keeps the Z commands that glyph.getPath drops', () => {
  const cmds = glyphCommands(lato.charToGlyph('o'), 0, 0, lato.unitsPerEm);
  assert.equal(cmds.filter((c) => c.type === 'Z').length, 2);
  assert.ok(cmds.every((c) => c.type === 'Z' || c.y <= 20), 'y is down: the glyph is above the baseline');
});

test('layoutText adds the advances and the kerning', () => {
  const { glyphs, advance } = layoutText(lato, 'AV');
  const [a, v] = glyphs.map((g) => g.glyph);
  assert.equal(glyphs[1].x, a.advanceWidth! + lato.getKerningValue(a, v));
  assert.equal(advance, glyphs[1].x + v.advanceWidth!);
});

test('fontAt gives the font itself for a static font or the default values', () => {
  assert.equal(fontAt(lato, { wght: 700 }), lato);
  assert.equal(fontAt(akshar, { wght: 300 }), akshar);
  assert.equal(axisValuesKey(akshar, { wght: 300 }), '');
});

test('fontAt applies the axis values to the outlines and the advances', () => {
  const bold = fontAt(akshar, { wght: 700 });
  assert.notEqual(bold, akshar);
  assert.equal(baseFontOf(bold), akshar);
  assert.deepEqual(axisValuesOf(bold), { wght: 700, CTRS: 0 });
  assert.equal(bold.charToGlyph('o').advanceWidth, 530);
  assert.equal(akshar.charToGlyph('o').advanceWidth, 412, 'the default font keeps its advance');
  assert.ok(measureFillRatio(bold)! > measureFillRatio(akshar)!);
});

test('fontAt clamps values to the axis range, and the key round-trips', () => {
  const key = axisValuesKey(akshar, { wght: 9000, XXXX: 5 });
  assert.equal(key, 'wght=700,CTRS=0');
  assert.deepEqual(parseAxisValuesKey(key), { wght: 700, CTRS: 0 });
  assert.deepEqual(parseAxisValuesKey(''), {});
});

test('variationSettings gives the CSS value', () => {
  assert.equal(variationSettings({}), 'normal');
  assert.equal(variationSettings({ wght: 700, CTRS: 50 }), "'wght' 700, 'CTRS' 50");
});

test('an instance keeps the OS/2 x-height of the default and adds the change of the glyph top', () => {
  const base = measureXHeight(akshar)!;
  const bold = measureXHeight(fontAt(akshar, { wght: 700 }))!;
  const topChange = fontAt(akshar, { wght: 700 }).charToGlyph('x').getBoundingBox().y2 - akshar.charToGlyph('x').getBoundingBox().y2;
  assert.equal(bold.xHeight, base.xHeight + topChange);
});

test('realGlyph gives null for a character that the font does not have', () => {
  assert.equal(lato.charToGlyph('漢').index, 0, 'opentype.js gives .notdef, not null');
  assert.equal(realGlyph(lato, '漢'), null);
  assert.equal(realGlyph(lato, 'o')?.unicode, 'o'.codePointAt(0));
  assert.equal(realGlyph(fontAt(akshar, { wght: 700 }), 'o')?.unicode, 'o'.codePointAt(0));
  assert.equal(realGlyph(fontAt(akshar, { wght: 700 }), '漢'), null);
});

test('analyzeProportions gives null for a font without "o"', () => {
  const noO = { ...lato, charToGlyph: (c: string) => lato.charToGlyph(c === 'o' ? '漢' : c) } as typeof lato;
  assert.equal(analyzeProportions(noO), null);
  assert.ok(analyzeProportions(lato)!.widthToHeightRatio > 0.8);
});

test('canonicalAxes clamps, drops unknown and default values, and keeps wght', () => {
  assert.deepEqual(canonicalAxes(akshar, { wght: 9000, CTRS: 0, XXXX: 1 }), { wght: 700 });
  assert.deepEqual(canonicalAxes(akshar, { CTRS: 50 }), { CTRS: 50, wght: 300 });
  assert.equal(canonicalAxes(lato, { wght: 700 }), undefined);
});

test('axesParam sorts the tags and rounds the values to 2 decimals', () => {
  assert.equal(axesParam({ wght: 640.126, CTRS: -0.001 }), 'CTRS:0;wght:640.13');
  assert.deepEqual(parseAxesParam('CTRS:0;wght:640.126'), { CTRS: 0, wght: 640.13 });
  assert.equal(axesParam({}), '');
});

test('parseAxesParam ignores bad tags and bad values', () => {
  assert.deepEqual(parseAxesParam('wght:;wdth: ;opsz:Infinity;GRAD:1:2;abcde:1;a@bc:1;slnt:-10'), { slnt: -10 });
  assert.deepEqual(parseAxesParam(''), {});
});
