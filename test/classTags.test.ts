import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classTagsFor, keepsTag, parseFamiliesCsv, parseMetadataPb } from '../server/classTags.ts';
import { stripForWeb } from '../server/staticDb.ts';
import type { StoredFont } from '../server/database.ts';

const CSV = [
  'Advent Pro,"wdth,wght@100,100",/Sans/Geometric,40',
  'Advent Pro,"wdth,wght@100,900",/Sans/Geometric,60',
  'Advent Pro,,/Theme/Stencil,10',
  'Advent Pro,,/Expressive/Loud,90',
  'Advent Pro,,/Purpose/Easy Reading,5',
  'Lora,,/Serif/Transitional,90',
  'bad line',
].join('\n');

test('families.csv keeps the highest score over the axis rows', () => {
  const tags = parseFamiliesCsv(CSV);
  assert.equal(tags.get('Advent Pro')?.get('/Sans/Geometric'), 60);
  assert.equal(tags.get('Lora')?.get('/Serif/Transitional'), 90);
  assert.equal(tags.size, 2);
});

test('METADATA.pb gives the name and the class fields', () => {
  const meta = parseMetadataPb([
    'name: "Red Hat Mono"',
    'category: "SANS_SERIF"',
    'category: "MONOSPACE"',
    'fonts {',
    '  name: "Red Hat Mono"',
    '}',
    'classifications: "MONOSPACE"',
    'stroke: "SANS_SERIF"',
  ].join('\n'));
  assert.deepEqual(meta, {
    name: 'Red Hat Mono',
    category: ['SANS_SERIF', 'MONOSPACE'],
    stroke: ['SANS_SERIF'],
    classifications: ['MONOSPACE'],
  });
});

test('class tags: score threshold 50, Easy Reading at any score, no mood tags, METADATA fields', () => {
  const meta = { name: 'Advent Pro', category: ['SANS_SERIF'], stroke: ['SANS_SERIF'], classifications: ['DISPLAY'] };
  assert.deepEqual(classTagsFor(meta, parseFamiliesCsv(CSV).get('Advent Pro')), [
    'category:SANS_SERIF',
    'classifications:DISPLAY',
    'stroke:SANS_SERIF',
    '/Purpose/Easy Reading',
    '/Sans/Geometric',
  ].sort());
});

test('class tags without data are empty', () => {
  assert.deepEqual(classTagsFor(null), []);
});

test('stripForWeb keeps classTags and colorFormats', () => {
  const font = { id: 'a', filePath: 'ofl/a/A.ttf', classTags: ['/Sans/Rounded'], colorFormats: ['COLRv1'] } as StoredFont;
  const web = stripForWeb(font);
  assert.deepEqual(web.classTags, ['/Sans/Rounded']);
  assert.deepEqual(web.colorFormats, ['COLRv1']);
});

test('keepsTag: class groups only, score 50 or more, Easy Reading above 0', () => {
  assert.ok(keepsTag('/Sans/Geometric', 50));
  assert.ok(!keepsTag('/Sans/Geometric', 49));
  assert.ok(!keepsTag('/Expressive/Loud', 100));
  assert.ok(keepsTag('/Purpose/Easy Reading', 1));
  assert.ok(!keepsTag('/Purpose/Easy Reading', 0));
});
