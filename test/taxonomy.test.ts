import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { groupByFamily } from '../src/lib/fontFamilies.ts';
import { resolveCategory, type ResolvedCategory } from '../src/lib/extendedTags.ts';
import {
  TAXONOMY, allNodes, ancestorsOf, classifyFamily, isColorFamily, metaValue, nodeCategory, styleCount, tileNode,
} from '../src/lib/filters/taxonomy.ts';
import { DEFAULT_FILTERS, matches, type FacetSelection } from '../src/lib/filters/model.ts';
import type { FontMetrics, StoredFontMeta } from '../src/types/index.ts';

const sel = (...keys: string[]): FacetSelection => Object.fromEntries(keys.map((k) => [k, 'in']));
/** True when a family with `classes` passes the Category filter `cats` (the app code path). */
const nodeMatches = (cats: FacetSelection, classes: Set<string>) => matches({
  name: 'T', starred: false, sources: ['google'], variable: false, styleCount: 1, axisCount: 0,
  scripts: new Set(), latinOnly: true, classes,
}, { ...DEFAULT_FILTERS, cats }, {});
const TEXT_METRICS: FontMetrics = { contrast: 0.5, weight: 0.4, width: 0.9, xHeight: 0.5 };

let n = 0;
const font = (extra: Partial<StoredFontMeta> = {}): StoredFontMeta => ({
  id: `f${n++}`, filePath: '', fileName: '', familyName: 'Test', subfamilyName: 'Regular', weight: 400, style: 'normal',
  format: 'ttf', fileSize: 0, glyphCount: 0, unitsPerEm: 1000, ascender: 800, descender: -200, lastModified: '', addedAt: '',
  ...extra,
});
/** Regular, bold and their italics: 4 styles. */
const textFamily = (extra: Partial<StoredFontMeta> = {}) => [400, 700].flatMap((weight) =>
  (['normal', 'italic'] as const).map((style) => font({ weight, style, ...extra })));
const meta = (category: ResolvedCategory['category'], slab = false): ResolvedCategory => ({ category, slab, origin: 'metadata' });

test('the tree has unique path ids, and each child id starts with its parent id', () => {
  const ids = allNodes().map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of allNodes()) for (const c of x.children) assert.ok(c.id.startsWith(`${x.id}/`), c.id);
  assert.deepEqual(TAXONOMY.map((x) => x.id), ['serif', 'sans', 'glyphic', 'script', 'blackletter', 'display', 'monospace', 'usage']);
});

test('ancestorsOf and metaValue', () => {
  assert.deepEqual(ancestorsOf('serif/slab/clarendon'), ['serif', 'serif/slab']);
  assert.deepEqual(ancestorsOf('serif'), []);
  assert.equal(metaValue('category:SERIF'), 'SERIF');
  assert.equal(metaValue('stroke=SLAB_SERIF'), 'SLAB_SERIF');
  assert.equal(metaValue('DISPLAY'), 'DISPLAY');
  assert.equal(metaValue('/Serif/Didone'), undefined);
});

test('a leaf tag adds its ancestors, and only tree nodes that the data gives', () => {
  const c = classifyFamily([font({ classTags: ['/Slab/Clarendon', 'stroke:SLAB_SERIF', 'category:SERIF'] })], meta('sans-serif'), undefined);
  assert.deepEqual([...c].sort(), ['serif', 'serif/slab', 'serif/slab/clarendon']);
});

test('Superellipse goes under Sans › Geometric, and Medieval is not Blackletter', () => {
  const c = classifyFamily([font({ classTags: ['/Sans/Superellipse', '/Theme/Medieval'] })], meta('sans-serif'), undefined);
  assert.deepEqual([...c].sort(), ['sans', 'sans/geometric']);
});

test('parent match: a parent with "in" matches each descendant and the parent-only family', () => {
  const clarendon = classifyFamily([font({ classTags: ['/Slab/Clarendon'] })], undefined, undefined);
  const serifOnly = classifyFamily([font({ classTags: ['category:SERIF'] })], undefined, undefined);
  const sans = classifyFamily([font({ classTags: ['/Sans/Humanist'] })], undefined, undefined);
  assert.ok(nodeMatches(sel('serif'), clarendon));
  assert.ok(nodeMatches(sel('serif/slab'), clarendon));
  assert.ok(nodeMatches(sel('serif'), serifOnly));
  assert.ok(!nodeMatches(sel('serif'), sans));
});

test('child match: a child does not match the parent-only family or a sibling', () => {
  const serifOnly = classifyFamily([font({ classTags: ['category:SERIF'] })], undefined, undefined);
  const garalde = classifyFamily([font({ classTags: ['/Serif/Old Style Garalde'] })], undefined, undefined);
  assert.ok(!nodeMatches(sel('serif/slab'), serifOnly));
  assert.ok(!nodeMatches(sel('serif/slab'), garalde));
  assert.ok(nodeMatches(sel('serif/slab', 'serif/garalde'), garalde), 'tree nodes combine with OR');
});

test('usage nodes combine with the tree by AND, and an empty selection does not filter', () => {
  const classes = new Set(['serif', 'usage', 'usage/text']);
  assert.ok(nodeMatches(sel('serif', 'usage/text'), classes));
  assert.ok(!nodeMatches(sel('serif', 'usage/color'), classes));
  assert.ok(!nodeMatches(sel('sans', 'usage/text'), classes));
  assert.ok(nodeMatches({}, classes));
  assert.ok(nodeMatches({ sans: 'out' }, classes), 'excluding another node keeps the family');
  assert.ok(!nodeMatches({ serif: 'out' }, classes), 'excluding its node hides the family');
});

test('fallback: a local font without tags stays at the parent of its resolved category', () => {
  assert.deepEqual([...classifyFamily([font()], meta('serif'), undefined)], ['serif']);
  const slab = classifyFamily([font()], { category: 'serif', slab: true, origin: 'analysis' }, undefined);
  assert.deepEqual([...slab].sort(), ['serif', 'serif/slab']);
  assert.deepEqual([...classifyFamily([font()], meta('monospace'), undefined)], ['monospace']);
  assert.deepEqual([...classifyFamily([font()], undefined, undefined)], []);
});

test('fallback: a local text family without tags gets "text" from its resolved category', () => {
  assert.ok(classifyFamily(textFamily(), meta('sans-serif'), TEXT_METRICS).has('usage/text'));
  assert.ok(!classifyFamily(textFamily(), meta('monospace'), TEXT_METRICS).has('usage/text'));
  assert.ok(!classifyFamily(textFamily(), meta('script'), TEXT_METRICS).has('usage/text'));
});

test('with tags, the file category is not used, and an outline correction replaces serif or sans', () => {
  const fonts = [font({ classTags: ['category:SERIF', '/Serif/Transitional', '/Theme/Stencil'] })];
  assert.deepEqual([...classifyFamily(fonts, meta('sans-serif'), undefined)].sort(), ['display', 'display/stencil', 'serif', 'serif/transitional']);
  const corrected = classifyFamily(fonts, { category: 'sans-serif', slab: false, origin: 'analysis' }, undefined);
  assert.deepEqual([...corrected].sort(), ['display', 'display/stencil', 'sans'], 'the serif branch goes, display stays');
  const slab = classifyFamily([font({ classTags: ['category:SANS_SERIF'] })], { category: 'serif', slab: true, origin: 'analysis' }, undefined);
  assert.deepEqual([...slab].sort(), ['serif', 'serif/slab']);
  const display = classifyFamily(fonts, { category: 'display', slab: false, origin: 'analysis' }, undefined);
  assert.ok(display.has('serif') && display.has('display'), 'only a serif/sans correction replaces');
});

test('a user override wins at the top level', () => {
  const fonts = [font({ classTags: ['/Serif/Didone', '/Theme/Stencil', 'category:DISPLAY'] })];
  const c = classifyFamily(fonts, { category: 'serif', slab: false, origin: 'override' }, undefined);
  assert.deepEqual([...c].sort(), ['serif', 'serif/didone']);
  const d = classifyFamily(fonts, { category: 'script', slab: false, origin: 'override' }, undefined);
  assert.deepEqual([...d], ['script']);
});

test('text rules: metrics, style count, italic and excluded categories', () => {
  const tags = { classTags: ['category:SERIF'] };
  const isText = (fonts: StoredFontMeta[], m: FontMetrics = TEXT_METRICS) => classifyFamily(fonts, undefined, m).has('usage/text');
  assert.ok(isText(textFamily(tags)));
  assert.ok(!isText(textFamily(tags), { ...TEXT_METRICS, contrast: 0.2 }));
  assert.ok(!isText(textFamily(tags), { ...TEXT_METRICS, contrast: null }));
  assert.ok(!isText(textFamily(tags), { ...TEXT_METRICS, xHeight: 0.6 }));
  assert.ok(!isText(textFamily(tags), { ...TEXT_METRICS, weight: 0.5 }));
  assert.ok(!isText(textFamily(tags).filter((f) => f.style === 'normal')), 'no italic');
  assert.ok(!isText(textFamily(tags).filter((f) => f.weight === 400)), 'only 2 styles');
  assert.ok(!isText(textFamily({ classTags: ['category:SANS_SERIF', 'category:MONOSPACE'] })), 'Red Hat Mono');
  assert.ok(!isText(textFamily({ classTags: ['category:SERIF', 'classifications:DISPLAY'] })));
  assert.ok(!isText(textFamily({ classTags: ['category:SERIF', '/Theme/Stencil'] })));
  assert.ok(isText([font({ classTags: ['/Purpose/Easy Reading'] })]), 'Easy Reading tag');
  assert.ok(!isText(textFamily({ classTags: ['category:SANS_SERIF', '/Monospace/Monospace'] })), 'monospace tag');
  assert.ok(!isText([font({ classTags: ['/Purpose/Easy Reading', '/Monospace/Monospace'] })]), 'monospace wins over Easy Reading');
  assert.ok(!isText([font({ classTags: ['/Purpose/Easy Reading', 'category:MONOSPACE'] })]), 'METADATA monospace wins over Easy Reading');
  assert.ok(!isText(textFamily({ classTags: ['stroke:SANS_SERIF'] })), 'stroke is not the category');
});

test('styleCount counts each 100 step of a wght axis, times normal and italic', () => {
  const axis = { tag: 'wght', minValue: 300, defaultValue: 400, maxValue: 900 };
  assert.equal(styleCount([font({ variableAxes: [axis] }), font({ style: 'italic', variableAxes: [axis] })]), 14);
  assert.equal(styleCount([font()]), 1);
});

test('color: a font with a color table gives "usage/color"', () => {
  const fonts = [font({ colorFormats: ['COLRv1'] }), font()];
  assert.ok(isColorFamily(fonts));
  assert.ok(classifyFamily(fonts, undefined, undefined).has('usage/color'));
  assert.ok(classifyFamily(fonts, undefined, undefined).has('usage'));
  assert.ok(!isColorFamily([font({ colorFormats: [] })]));
});

// Real Google families from the DB. Until T-005 adds `classTags` to the DB, the test
// uses the values of their METADATA.pb and of families.csv (score 50 or more).
const FALLBACK_TAGS: Record<string, string[]> = {
  'Merriweather': ['category:SERIF'],
  'Source Serif 4': ['category:SERIF', '/Serif/Transitional'],
  'Abril Fatface': ['category:DISPLAY', 'stroke:SERIF', 'classifications:DISPLAY', '/Serif/Fat Face', '/Serif/Modern'],
  'Lobster': ['category:DISPLAY', 'stroke:SANS_SERIF', 'classifications:DISPLAY'],
};

test('Google DB: Merriweather and Source Serif 4 are text, Abril Fatface and Lobster are not', () => {
  const db = JSON.parse(fs.readFileSync('google-fonts-db.json', 'utf8')) as { fonts: StoredFontMeta[] };
  const names = Object.keys(FALLBACK_TAGS);
  const families = groupByFamily(db.fonts.filter((f) => names.includes(f.preferredFamilyName ?? f.familyName)));
  for (const extended of [true, false]) {
    const text = families.map((fam) => {
      const fonts = fam.fonts.map((f) => (f.classTags ? f : { ...f, classTags: FALLBACK_TAGS[fam.familyName] }));
      const regular = fonts.find((f) => f.style === 'normal') ?? fonts[0];
      const classes = classifyFamily(fonts, resolveCategory(regular, fonts, extended), regular.metrics);
      return [fam.familyName, classes.has('usage/text')];
    });
    const expected = { 'Abril Fatface': false, 'Lobster': false, 'Merriweather': true, 'Source Serif 4': true };
    assert.deepEqual(Object.fromEntries(text), expected, `extended tags ${extended}`);
  }
});

test('Google DB: Atkinson Hyperlegible is text, Atkinson Hyperlegible Mono is not (monospace is never text)', () => {
  const db = JSON.parse(fs.readFileSync('google-fonts-db.json', 'utf8')) as { fonts: StoredFontMeta[] };
  const names = ['Atkinson Hyperlegible', 'Atkinson Hyperlegible Mono'];
  const families = groupByFamily(db.fonts.filter((f) => names.includes(f.preferredFamilyName ?? f.familyName)));
  assert.equal(families.length, 2);
  for (const extended of [true, false]) {
    const text = families.map((fam) => {
      const regular = fam.fonts.find((f) => f.style === 'normal') ?? fam.fonts[0];
      const classes = classifyFamily(fam.fonts, resolveCategory(regular, fam.fonts, extended), regular.metrics);
      return [fam.familyName, classes.has('usage/text')];
    });
    assert.deepEqual(Object.fromEntries(text), { 'Atkinson Hyperlegible': true, 'Atkinson Hyperlegible Mono': false }, `extended tags ${extended}`);
  }
});

test('tileNode: the tile category is a tree node of the family', () => {
  const allura = new Set(['script', 'script/formal']);
  assert.equal(tileNode(allura, meta('sans-serif')), 'script', 'Allura: the file says sans, the tree says script');
  assert.equal(tileNode(new Set(['serif', 'serif/slab']), meta('serif')), 'serif/slab');
  assert.equal(tileNode(new Set(['display', 'sans']), meta('sans-serif')), 'sans', 'the resolved category first');
  assert.equal(tileNode(new Set(['display', 'sans']), meta('serif')), 'display');
  assert.equal(tileNode(new Set(['usage', 'usage/color']), meta('serif')), undefined);
  assert.equal(nodeCategory('serif/slab'), 'serif');
  assert.equal(nodeCategory('sans'), 'sans-serif');
  assert.equal(nodeCategory('blackletter'), undefined);
});

test('Google DB: the tile category of each family is in its tree nodes, so the Category filter keeps it (M1)', () => {
  const db = JSON.parse(fs.readFileSync('google-fonts-db.json', 'utf8')) as { fonts: StoredFontMeta[] };
  const families = groupByFamily(db.fonts);
  for (const extended of [true, false]) {
    const wrong: string[] = [];
    const labels = new Map<string, string | undefined>();
    for (const fam of families) {
      const regular = fam.fonts.find((f) => f.style === 'normal') ?? fam.fonts[0];
      const resolved = resolveCategory(regular, fam.fonts, extended);
      const classes = classifyFamily(fam.fonts, resolved, regular.metrics);
      const label = tileNode(classes, resolved);
      labels.set(fam.familyName, label);
      if (label ? !classes.has(label) || !nodeMatches({ [label]: 'in' }, classes) : TAXONOMY.some((t) => t.id !== 'usage' && classes.has(t.id))) {
        wrong.push(fam.familyName);
      }
    }
    assert.deepEqual(wrong, [], `extended tags ${extended}`);
    assert.equal(labels.get('Allura'), 'script', `Allura, extended tags ${extended}`);
  }
});
