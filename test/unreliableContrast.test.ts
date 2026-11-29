import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse } from '../src/lib/opentype.ts';
import { contrastNote, familyOf } from '../src/lib/unreliableContrast.ts';
import { measureContrast } from '../src/lib/glyphMeasures.ts';

test('contrastNote gives a note only for the listed families', () => {
  assert.match(contrastNote('Bungee Shade')!, /could not get a good contrast value/);
  assert.ok(contrastNote('Playwrite GB S Guides'));
  assert.ok(contrastNote('Micro 5'));
  assert.equal(contrastNote('Bungee'), null);
  assert.equal(contrastNote('Playwrite GB S'), null);
  assert.equal(contrastNote(undefined), null);
});

test('measureContrast gives null for a listed family', () => {
  const b = fs.readFileSync('public/fonts/Lato-Regular.ttf');
  const font = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  assert.equal(familyOf(font), 'Lato');
  assert.ok(measureContrast(font, 'o'));
  const listed = Object.create(font, { names: { value: { ...font.names, fontFamily: { en: 'Bungee Shade' } } } });
  assert.equal(measureContrast(listed, 'o'), null);
});
