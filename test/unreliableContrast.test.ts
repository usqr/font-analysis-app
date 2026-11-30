import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse } from '../src/lib/opentype.ts';
import { contrastNote, familyOf, UNRELIABLE } from '../src/lib/unreliableContrast.ts';
import { measureContrast } from '../src/lib/glyphMeasures.ts';
import { computeFontMetrics } from '../server/scanner.ts';

test('contrastNote gives a note only for the listed families', () => {
  assert.match(contrastNote('Bungee Shade')!, /could not get a good contrast value/);
  assert.ok(contrastNote('Playwrite GB S Guides'));
  assert.ok(contrastNote('Micro 5'));
  assert.equal(contrastNote('Bungee'), null);
  assert.equal(contrastNote('Playwrite GB S'), null);
  assert.equal(contrastNote(undefined), null);
});

test('contrastNote covers each listed decorative family', () => {
  for (const name of [
    'Rubik Doodle Triangles', 'Rubik Moonrocks', 'Betania Patmos GDL', 'Betania Patmos In GDL',
    'Edu AU VIC WA NT Guides', 'Edu AU VIC WA NT Arrows', 'Jacquard 12', 'Jacquarda Bastarda 9',
    'Silkscreen', 'VT323', 'Redaction 50', 'Alumni Sans Collegiate One SC', 'Monofett',
    'Rampart One', 'Londrina Shadow', 'Cabin Sketch', 'Kablammo', 'Saira Stencil One',
    'Danfo', 'Zilla Slab Highlight', 'Splash',
  ]) assert.ok(contrastNote(name), name);
  for (const name of [
    'Rubik', 'Rubik Mono One', 'Betania Patmos', 'Betania Patmos In', 'Edu AU VIC WA NT Hand',
    'Jacquard 12 Charted', 'Redaction', 'Redaction 35', 'Alumni Sans', 'Londrina Solid',
    'Saira Stencil', 'Zilla Slab', 'Rock Salt',
  ]) assert.equal(contrastNote(name), null, name);
});

test('each listed family name is a family in the Google Fonts DB', () => {
  const db = JSON.parse(fs.readFileSync('google-fonts-db.json', 'utf8'));
  const fonts: { familyName: string; preferredFamilyName?: string }[] = Array.isArray(db) ? db : db.fonts;
  const families = new Set(fonts.map((f) => f.preferredFamilyName || f.familyName));
  for (const [re] of UNRELIABLE) {
    const list = /^\^\(([\w |]+)\)\$$/.exec(re.source);
    if (list) for (const name of list[1].split('|')) assert.ok(families.has(name), name);
    else assert.ok([...families].some((name) => re.test(name)), re.source);
  }
});

test('measureContrast gives null for a listed family', () => {
  const b = fs.readFileSync('public/fonts/Lato-Regular.ttf');
  const font = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  assert.equal(familyOf(font), 'Lato');
  assert.ok(measureContrast(font, 'o'));
  const listed = Object.create(font, { names: { value: { ...font.names, fontFamily: { en: 'Bungee Shade' } } } });
  assert.equal(measureContrast(listed, 'o'), null);
});

test('computeFontMetrics gives a null contrast, not 1, for a listed family', () => {
  const b = fs.readFileSync('public/fonts/Lato-Regular.ttf');
  const font = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  assert.ok(computeFontMetrics(font)!.contrast! < 1);
  const listed = Object.create(font, { names: { value: { ...font.names, fontFamily: { en: 'Bungee Shade' } } } });
  const m = computeFontMetrics(listed)!;
  assert.equal(m.contrast, null);
  assert.ok(m.weight > 0);
});
