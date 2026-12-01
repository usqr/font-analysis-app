import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FILTERS, activeChips, catKeyOf, clearChip, matches, metricExtents, orderCounts, parseCount, rangeActive, readStoredFilters, restoreFilters, setVf, writeStoredFilters,
  LATIN_ONLY, passesTree, restoreSelection, setFacet,
  type Extents, type FacetSelection, type FamilyFacts, type Filters,
} from '../src/lib/libraryFilters.ts';

/** A facet selection with each key included. */
const sel = (...keys: string[]): FacetSelection => Object.fromEntries(keys.map((k) => [k, 'in']));

const fam = (extra: Partial<FamilyFacts> = {}): FamilyFacts => ({
  name: 'Alegreya', starred: false, sources: ['google'], variable: true,
  styleCount: 2, axisCount: 1, scripts: new Set(['Cyrillic']), latinOnly: false, classes: new Set(['serif']),
  metrics: { contrast: 0.5, weight: 0.4, width: 1, xHeight: 0.5 },
  ...extra,
});
const f = (extra: Partial<Filters> = {}): Filters => ({ ...DEFAULT_FILTERS, ...extra });
const extents: Extents = { contrast: [0, 1], weight: [0, 1], width: [0, 2], xHeight: [0, 1] };

test('the default filters match every family', () => {
  assert.equal(matches(fam(), f(), extents), true);
  assert.equal(matches(fam({ classes: new Set(), metrics: undefined }), f(), extents), true);
});

test('search ignores case and outer spaces', () => {
  assert.equal(matches(fam(), f({ search: ' aleg ' }), extents), true);
  assert.equal(matches(fam(), f({ search: 'roboto' }), extents), false);
});

test('categories match any of the selected keys', () => {
  assert.equal(matches(fam(), f({ cats: sel('sans', 'serif') }), extents), true);
  assert.equal(matches(fam(), f({ cats: sel('serif/slab') }), extents), false);
  assert.equal(matches(fam({ classes: new Set() }), f({ cats: sel('serif') }), extents), false);
});

test('font type and axis counts', () => {
  assert.equal(matches(fam(), f({ vf: 'static' }), extents), false);
  assert.equal(matches(fam(), f({ vf: 'variable', axesMin: 2 }), extents), false);
  // The axes filter applies only when the type is "variable".
  assert.equal(matches(fam(), f({ vf: 'all', axesMin: 2 }), extents), true);
});

test('style counts use an open upper bound when the maximum is null', () => {
  assert.equal(matches(fam({ styleCount: 9 }), f({ stylesMin: 3 }), extents), true);
  assert.equal(matches(fam({ styleCount: 9 }), f({ stylesMax: 4 }), extents), false);
});

test('metric ranges apply only when narrower than the data, and skip families without metrics', () => {
  assert.equal(matches(fam(), f({ ranges: { contrast: [0.6, 1] } }), extents), false);
  assert.equal(matches(fam(), f({ ranges: { contrast: [0, 1] } }), extents), true);
  assert.equal(matches(fam({ metrics: undefined }), f({ ranges: { contrast: [0.6, 1] } }), extents), true);
  assert.equal(rangeActive(f({ ranges: { weight: [0, 1] } }), 'weight', extents), false);
});

test('scripts must all be present, and basic-Latin-only families can be excluded', () => {
  assert.equal(matches(fam(), f({ scripts: sel('Cyrillic') }), extents), true);
  assert.equal(matches(fam(), f({ scripts: sel('Cyrillic', 'Greek') }), extents), false);
  assert.equal(matches(fam({ latinOnly: true }), f({ scripts: { [LATIN_ONLY]: 'out' } }), extents), false);
});

test('a change away from "variable" clears the axes filter', () => {
  const next = setVf(f({ vf: 'variable', axesMin: 3, axesMax: 5 }), 'static');
  assert.deepEqual([next.vf, next.axesMin, next.axesMax], ['static', 1, null]);
  assert.equal(setVf(f({ axesMin: 3 }), 'variable').axesMin, 3);
});

test('each active chip clears its own filter', () => {
  const all = f({
    search: 'a', starred: true, source: 'local', vf: 'variable', cats: sel('serif', 'serif/slab'),
    stylesMin: 2, axesMax: 4, ranges: { weight: [0.2, 0.8] }, scripts: { Greek: 'in', [LATIN_ONLY]: 'out' },
  });
  const chips = activeChips(all, extents);
  assert.deepEqual(chips.map((c) => c.id), [
    'search', 'starred', 'source', 'vf', 'cat:serif', 'cat:serif/slab', 'styles', 'axes',
    'range:weight', 'script:Greek', 'script:Latin only',
  ]);
  assert.deepEqual(chips.filter((c) => c.advanced).map((c) => c.id), ['range:weight', 'script:Greek', 'script:Latin only']);
  const cleared = chips.reduce((acc, c) => clearChip(acc, c.id), all);
  assert.deepEqual(cleared, DEFAULT_FILTERS);
});

test('a script name with a colon keeps its full name in the chip id', () => {
  const next = clearChip(f({ scripts: sel('A:B', 'C') }), 'script:A:B');
  assert.deepEqual(next.scripts, sel('C'));
});

test('metricExtents skips families without metrics', () => {
  const e = metricExtents([undefined, { contrast: 0.2, weight: 0.5, width: 1, xHeight: 0.4 }, { contrast: 0.7, weight: 0.3, width: 0.8, xHeight: 0.6 }]);
  assert.deepEqual(e.contrast, [0.2, 0.7]);
  assert.deepEqual(e.width, [0.8, 1]);
  assert.deepEqual(metricExtents([]), {});
});

test('an unknown contrast fails an active contrast range but not other ranges', () => {
  const unknown = fam({ metrics: { contrast: null, weight: 0.4, width: 1, xHeight: 0.5 } });
  assert.equal(matches(unknown, f({ ranges: { contrast: [0.9, 1] } }), extents), false);
  assert.equal(matches(unknown, f({ ranges: { weight: [0.3, 0.5] } }), extents), true);
  assert.equal(matches(unknown, f({}), extents), true);
});

test('metricExtents skips an unknown contrast', () => {
  const e = metricExtents([{ contrast: null, weight: 0.9, width: 1, xHeight: 0.4 }, { contrast: 0.7, weight: 0.3, width: 0.8, xHeight: 0.6 }]);
  assert.deepEqual(e.contrast, [0.7, 0.7]);
  assert.deepEqual(e.weight, [0.3, 0.9]);
  assert.equal(metricExtents([{ contrast: null, weight: 0.9, width: 1, xHeight: 0.4 }]).contrast, undefined);
});

test('catKeyOf turns a slab serif into "slab"', () => {
  assert.equal(catKeyOf({ category: 'serif', slab: true, origin: 'analysis' }), 'slab');
  assert.equal(catKeyOf({ category: 'display', slab: false, origin: 'metadata' }), 'display');
  assert.equal(catKeyOf(undefined), undefined);
});

test('parseCount accepts whole numbers of 1 or more only', () => {
  assert.equal(parseCount('3'), 3);
  assert.equal(parseCount('13'), 13);
  for (const bad of ['', ' ', '0', '-2', '1.5', 'abc']) assert.equal(parseCount(bad), undefined, bad);
});

test('orderCounts keeps the edited field and moves the other one', () => {
  assert.deepEqual(orderCounts(3, null, 'min'), [3, null]);
  assert.deepEqual(orderCounts(3, 5, 'min'), [3, 5]);
  assert.deepEqual(orderCounts(8, 5, 'min'), [8, 8]);
  assert.deepEqual(orderCounts(8, 5, 'max'), [5, 5]);
});

test('restoreFilters keeps valid stored fields', () => {
  const stored = f({ search: 'mono', starred: true, vf: 'variable', cats: sel('serif/slab'), axesMin: 2, ranges: { weight: [0.2, 0.5] }, scripts: sel('Greek') });
  assert.deepEqual(restoreFilters(JSON.parse(JSON.stringify(stored))), stored);
});

test('restoreFilters gives defaults for missing or bad values', () => {
  assert.deepEqual(restoreFilters(null), DEFAULT_FILTERS);
  assert.deepEqual(restoreFilters('x'), DEFAULT_FILTERS);
  const bad = { search: 3, vf: 'other', cats: ['serif', 'nope', 7], stylesMin: 0, stylesMax: 2.5, ranges: { weight: [1, 0], width: [0, 1] }, scripts: 'Greek' };
  assert.deepEqual(restoreFilters(bad), f({ cats: sel('serif'), ranges: { width: [0, 1] } }));
});

test('restoreFilters clears the axes filter of a non-variable type', () => {
  assert.deepEqual(restoreFilters({ vf: 'static', axesMin: 3, axesMax: 4 }), f({ vf: 'static' }));
});

test('restoreFilters puts a stored minimum above the maximum in order', () => {
  assert.deepEqual(restoreFilters({ stylesMin: 5, stylesMax: 2 }), f({ stylesMin: 5, stylesMax: 5 }));
});

test('readStoredFilters migrates a stored "slab" to "serif/slab"', () => {
  const store = new Map<string, string>();
  const g = globalThis as { localStorage?: unknown };
  const saved = g.localStorage;
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) };
  try {
    writeStoredFilters(f({ cats: sel('serif', 'slab') }));
    assert.deepEqual(readStoredFilters().cats, sel('serif', 'serif/slab'));
  } finally {
    g.localStorage = saved;
  }
});

test('restoreFilters migrates a stored string[] of categories and scripts to "in"', () => {
  const restored = restoreFilters({ cats: ['serif'], scripts: ['Greek', 'Cyrillic'] });
  assert.deepEqual(restored.cats, { serif: 'in' });
  assert.deepEqual(restored.scripts, { Greek: 'in', Cyrillic: 'in' });
});

test('restoreSelection keeps "in" and "out", and drops bad keys and states', () => {
  assert.deepEqual(restoreSelection({ a: 'in', b: 'out', c: 'maybe', d: 1 }), { a: 'in', b: 'out' });
  assert.deepEqual(restoreSelection(['a', 7, 'b'], (k) => k !== 'b'), { a: 'in' });
  assert.deepEqual(restoreSelection('a'), {});
  assert.deepEqual(restoreSelection(null), {});
});

test('setFacet changes one key and keeps the order of the others', () => {
  assert.deepEqual(Object.keys(setFacet(sel('a', 'b', 'c'), 'b', undefined)), ['a', 'c']);
  assert.deepEqual(setFacet({}, 'a', 'out'), { a: 'out' });
});

// Polarity (T-011): includes are OR in a group, excludes are AND NOT, the more specific node wins.

/** A family in one tree node, with its ancestors in `classes`. */
const inNode = (node: string, extra: Partial<FamilyFacts> = {}) => {
  const parts = node.split('/');
  return fam({ classes: new Set(parts.map((_, i) => parts.slice(0, i + 1).join('/'))), ...extra });
};

test('include and exclude in one group', () => {
  const cats: FacetSelection = { serif: 'in', sans: 'in', 'serif/slab': 'out' };
  assert.equal(matches(inNode('serif'), f({ cats }), extents), true);
  assert.equal(matches(inNode('sans'), f({ cats }), extents), true);
  assert.equal(matches(inNode('serif/slab'), f({ cats }), extents), false);
  assert.equal(matches(inNode('display'), f({ cats }), extents), false);
  // Only excludes: everything else matches, also a family without a category.
  assert.equal(matches(inNode('display'), f({ cats: { script: 'out' } }), extents), true);
  assert.equal(matches(fam({ classes: new Set() }), f({ cats: { script: 'out' } }), extents), true);
  assert.equal(matches(inNode('script'), f({ cats: { script: 'out' } }), extents), false);
});

test('an excluded parent with an included child: the more specific node wins', () => {
  const cats: FacetSelection = { script: 'out', 'script/formal': 'in' };
  assert.equal(matches(inNode('script/formal'), f({ cats }), extents), true);
  assert.equal(matches(inNode('script/informal'), f({ cats }), extents), false);
  assert.equal(matches(inNode('script'), f({ cats }), extents), false);
  assert.equal(matches(inNode('sans/humanist'), f({ cats }), extents), true);
});

test('an included parent with an excluded child, and a deeper include under that', () => {
  const cats: FacetSelection = { serif: 'in', 'serif/slab': 'out', 'serif/slab/clarendon': 'in' };
  assert.equal(matches(inNode('serif/garalde'), f({ cats }), extents), true);
  assert.equal(matches(inNode('serif/slab/geometric'), f({ cats }), extents), false);
  assert.equal(matches(inNode('serif/slab/clarendon'), f({ cats }), extents), true);
  assert.equal(matches(inNode('sans'), f({ cats }), extents), false);
});

test('passesTree: an include beside an exception still restricts', () => {
  const s: FacetSelection = { script: 'out', 'script/formal': 'in', display: 'in' };
  const has = (node: string) => (id: string) => node === id || node.startsWith(`${id}/`);
  assert.equal(passesTree(s, has('display/pixel')), true);
  assert.equal(passesTree(s, has('script/formal')), true);
  assert.equal(passesTree(s, has('sans')), false);
});

test('usage is a separate group from the categories', () => {
  const text = inNode('serif/garalde', { classes: new Set(['serif', 'serif/garalde', 'usage/text']) });
  const color = inNode('display', { classes: new Set(['display', 'usage/color']) });
  assert.equal(matches(text, f({ cats: { serif: 'in', 'usage/text': 'in' } }), extents), true);
  assert.equal(matches(color, f({ cats: { display: 'in', 'usage/text': 'in' } }), extents), false);
  assert.equal(matches(color, f({ cats: { 'usage/color': 'out' } }), extents), false);
  assert.equal(matches(text, f({ cats: { 'usage/color': 'out' } }), extents), true);
});

test('an excluded script removes the families that have it; includes stay AND', () => {
  assert.equal(matches(fam(), f({ scripts: { Cyrillic: 'out' } }), extents), false);
  assert.equal(matches(fam({ scripts: new Set(['Greek']) }), f({ scripts: { Cyrillic: 'out' } }), extents), true);
  assert.equal(matches(fam({ scripts: new Set(['Greek', 'Cyrillic']) }), f({ scripts: { Greek: 'in', Cyrillic: 'out' } }), extents), false);
  assert.equal(matches(fam({ scripts: new Set(['Greek', 'Arabic']) }), f({ scripts: { Greek: 'in', Arabic: 'in', Cyrillic: 'out' } }), extents), true);
  // "Latin only" is a normal item: include it or exclude it.
  assert.equal(matches(fam({ latinOnly: true, scripts: new Set() }), f({ scripts: { [LATIN_ONLY]: 'in' } }), extents), true);
  assert.equal(matches(fam(), f({ scripts: { [LATIN_ONLY]: 'in' } }), extents), false);
});

test('excluded values show as "Not X" chips, and each chip clears its value', () => {
  const all = f({ cats: { serif: 'in', 'serif/slab': 'out' }, scripts: { Greek: 'in', Arabic: 'out', [LATIN_ONLY]: 'out' } });
  const chips = activeChips(all, extents);
  assert.deepEqual(chips.map((c) => [c.label, !!c.out]), [
    ['Serif', false], ['Not Serif › Slab', true], ['Requires Greek', false], ['Not Arabic', true], ['Not Latin only', true],
  ]);
  assert.deepEqual(chips.reduce((acc, c) => clearChip(acc, c.id), all), DEFAULT_FILTERS);
  assert.equal(activeChips(f({ scripts: { [LATIN_ONLY]: 'in' } }), extents)[0].label, 'Latin only');
});

test('include and exclude values survive a round trip through storage', () => {
  const stored = f({ cats: { serif: 'in', 'serif/slab': 'out' }, scripts: { Greek: 'in', Arabic: 'out', [LATIN_ONLY]: 'out' } });
  assert.deepEqual(restoreFilters(JSON.parse(JSON.stringify(stored))), stored);
  const store = new Map<string, string>();
  const g = globalThis as { localStorage?: unknown };
  const old = g.localStorage;
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  try {
    writeStoredFilters(stored);
    assert.deepEqual(readStoredFilters(), stored);
  } finally {
    g.localStorage = old;
  }
});

test('the old excludeLatinOnly option migrates to "Not Latin only"', () => {
  assert.deepEqual(restoreFilters({ excludeLatinOnly: true, scripts: ['Greek'] }).scripts, { Greek: 'in', [LATIN_ONLY]: 'out' });
  assert.deepEqual(restoreFilters({ excludeLatinOnly: false, scripts: ['Greek'] }).scripts, { Greek: 'in' });
  // An explicit stored value wins over the old option.
  assert.deepEqual(restoreFilters({ excludeLatinOnly: true, scripts: { [LATIN_ONLY]: 'in' } }).scripts, { [LATIN_ONLY]: 'in' });
  assert.equal('excludeLatinOnly' in restoreFilters({ excludeLatinOnly: true }), false);
});
