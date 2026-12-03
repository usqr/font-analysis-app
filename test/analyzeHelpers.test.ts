import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { Font } from 'opentype.js';
import type { FullAnalysis } from '../src/types/index.ts';
import { extractRawMetadata } from '../src/lib/rawMetadata.ts';
import { summaryStats } from '../src/lib/summaryStats.ts';
import { parse } from '../src/lib/opentype.ts';
import { glyphsVary, matchInstance, readAxes, readInstances } from '../src/lib/fontAxes.ts';

const bytes = fs.readFileSync('test/fixtures/Akshar-VF.ttf');
const akshar = parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));

const font = (names: Record<string, string>, tables: Record<string, unknown>) =>
  ({ names: Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { en: v }])), tables }) as unknown as Font;

test('extractRawMetadata formats the table values and skips empty sections', () => {
  const sections = extractRawMetadata(font(
    { fontFamily: 'Inter', license: 'x'.repeat(130) },
    {
      os2: { usWeightClass: 400, usWidthClass: 5, sFamilyClass: 0x0801, fsType: 0x0004, panose: [2, 11] },
      head: { unitsPerEm: 2048, macStyle: 0x03 },
    },
  ));
  assert.deepEqual(sections.map((s) => s.title), ['name', 'OS/2', 'head']);
  const [name, os2, head] = sections;
  assert.equal(name.entries[1].value, `${'x'.repeat(120)}...`);
  assert.deepEqual(os2.entries.map((e) => e.value), ['400', '5 — Medium (Normal)', '8 / 1 — Sans Serif', '0x0004 — Preview & Print', '2 11']);
  assert.deepEqual(head.entries.map((e) => e.value), ['2048', 'Bold, Italic']);
});

test('extractRawMetadata shows fsType 0 as installable', () => {
  const [os2] = extractRawMetadata(font({}, { os2: { fsType: 0 }, post: {} }));
  assert.deepEqual(os2.entries, [{ label: 'fsType', value: '0x0000 — Installable' }]);
});

test('summaryStats gives the values of the active tab only', () => {
  const analysis = {
    contrastLower: null, contrastUpper: null, xHeight: null, weight: null, spacing: null,
    proportions: { glyphWidth: 512.4, glyphHeight: 700, widthToHeightRatio: 0.7319, advanceWidth: 560 },
  } as FullAnalysis;
  assert.deepEqual(summaryStats(analysis, 'proportions').map((s) => s.value), ['512u', '700u', '0.732', '560u']);
  assert.deepEqual(summaryStats(analysis, 'contrast'), []);
  assert.deepEqual(summaryStats(null, 'proportions'), []);
});

test('readAxes reads names from a string or from an English name record', () => {
  const axes = readAxes(font({}, { fvar: { axes: [
    { tag: 'wght', minValue: 100, defaultValue: 400, maxValue: 900, name: { en: 'Weight' } },
    { tag: 'wdth', minValue: 75, defaultValue: 100, maxValue: 125, name: 'Width' },
  ] } }));
  assert.deepEqual(axes.map((a) => a.name), ['Weight', 'Width']);
  assert.deepEqual(readAxes(font({}, {})), []);
});

test('readInstances gives the named instances of the font', () => {
  const list = readInstances(akshar);
  assert.equal(list.length, 5);
  assert.deepEqual(list[0], { name: 'Light', values: { wght: 300, CTRS: 0 } });
  assert.deepEqual(readInstances(font({}, {})), []);
});

test('readInstances names an instance without a name', () => {
  const coordinates = { wght: 400 };
  const list = readInstances(font({}, { fvar: { axes: [], instances: [
    { coordinates }, { coordinates, postScriptName: { en: 'A-Bold' } },
  ] } }));
  assert.deepEqual(list.map((i) => i.name), ['Instance 1', 'A-Bold']);
});

test('readInstances adds the values that differ to equal names', () => {
  const at = (n: string, opsz: number, wght: number) => ({ name: { en: n }, coordinates: { opsz, wght } });
  const list = readInstances(font({}, { fvar: { axes: [], instances: [
    at('Regular', 6, 400), at('Regular', 12, 400), at('Bold', 6, 700),
  ] } }));
  assert.deepEqual(list.map((i) => i.name), ['Regular (opsz 6)', 'Regular (opsz 12)', 'Bold']);
});

test('readInstances keeps equal names of equal values', () => {
  const inst = { name: { en: 'Regular' }, coordinates: { wght: 400 } };
  const list = readInstances(font({}, { fvar: { axes: [], instances: [inst, inst] } }));
  assert.deepEqual(list.map((i) => i.name), ['Regular', 'Regular']);
});

test('matchInstance compares all axes, and an axis without a value is at its default', () => {
  const list = readInstances(akshar);
  const axes = readAxes(akshar);
  assert.equal(matchInstance(list, {}, axes), 0);
  assert.equal(matchInstance(list, { wght: 700 }, axes), 4);
  assert.equal(matchInstance(list, { wght: 310 }, axes), -1);
  assert.equal(matchInstance(list, { wght: 700, CTRS: 50 }, axes), -1);
});

test('matchInstance ignores a difference that the rounding removes', () => {
  const axes = [{ tag: 'opsz', minValue: 8, defaultValue: 14.3999938, maxValue: 20 }];
  assert.equal(matchInstance([{ name: 'Text', values: { opsz: 14.3999938 } }], { opsz: 14.4 }, axes), 0);
});

test('glyphsVary is true only for a font with GSUB feature variations', () => {
  assert.equal(glyphsVary(akshar), false);
  assert.equal(glyphsVary(font({}, {})), false);
  assert.equal(glyphsVary(font({}, { gsub: { variations: [] } })), false);
  assert.equal(glyphsVary(font({}, { gsub: { variations: [{}] } })), true);
});
