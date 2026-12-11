import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exampleLinks, regularId } from '../src/lib/examples.ts';

const font = (id: string, familyName: string, subfamilyName = 'Regular') => ({ id, familyName, subfamilyName });
const ALL = [
  font('fr-i', 'Fraunces', 'Italic'), font('fr', 'Fraunces', 'Black'),
  font('in', 'Inter'), font('ro', 'Roboto'), font('rs', 'Roboto Slab'),
];

test('regularId prefers the upright file, also when the italic comes first', () => {
  assert.equal(regularId(ALL, 'Fraunces'), 'fr');
});

test('regularId prefers Regular to other upright weights of static files', () => {
  const files = [font('t', 'S', 'Thin'), font('i', 'S', 'Italic'), font('r', 'S', 'Regular'), font('b', 'S', 'Black')];
  assert.equal(regularId(files, 'S'), 'r');
});

test('regularId takes the only file of an italic-only family, and gives undefined for a missing family', () => {
  assert.equal(regularId([font('x-i', 'X', 'Italic')], 'X'), 'x-i');
  assert.equal(regularId(ALL, 'Nope'), undefined);
});

test('exampleLinks gives an Analyze link and two Compare links with readable ids', () => {
  assert.deepEqual(exampleLinks(ALL).map((l) => l.to), [
    '/analyze/fr',
    '/compare?ids=in,ro',
    '/compare?ids=rs@wght:300,rs@wght:800',
  ]);
});

test('exampleLinks drops a link when one of its families is missing', () => {
  const links = exampleLinks(ALL.filter((f) => f.familyName !== 'Roboto'));
  assert.deepEqual(links.map((l) => l.label), ['Analyze Fraunces', 'Compare two weights of Roboto Slab']);
  assert.deepEqual(exampleLinks([]), []);
});
