import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayRange, facetedMetrics } from '../src/lib/filters/facets.ts';
import { METRICS, type Extents } from '../src/lib/filters/metrics.ts';
import { DEFAULT_FILTERS, matches, type FamilyFacts, type Filters } from '../src/lib/filters/model.ts';

const fam = (name: string, cat: string, contrast: number, weight: number): FamilyFacts => ({
  name, starred: false, sources: ['google'], variable: false,
  styleCount: 1, axisCount: 0, scripts: new Set(), latinOnly: false, classes: new Set([cat]),
  metrics: { contrast, weight, width: 1, xHeight: 0.5 },
});
const facts = [
  fam('A', 'serif', 0.1, 0.2),
  fam('B', 'serif', 0.5, 0.4),
  fam('C', 'sans', 0.9, 0.6),
  fam('D', 'sans', 0.3, 0.8),
];
const ext: Extents = { contrast: [0.1, 0.9], weight: [0.2, 0.8], width: [1, 1], xHeight: [0.5, 0.5] };
const f = (extra: Partial<Filters> = {}): Filters => ({ ...DEFAULT_FILTERS, ...extra });

test('without filters, the facets are the global extents', () => {
  const r = facetedMetrics(facts, f(), ext);
  assert.deepEqual(r.contrast?.extent, [0.1, 0.9]);
  assert.deepEqual(r.weight?.values, [0.2, 0.4, 0.6, 0.8]);
});

test('the range of a metric does not change the facet of that metric', () => {
  const r = facetedMetrics(facts, f({ ranges: { contrast: [0.4, 0.6] } }), ext);
  assert.deepEqual(r.contrast?.extent, [0.1, 0.9]);
  assert.equal(r.contrast?.values.length, 4);
});

test('the range of another metric makes the facet smaller', () => {
  const r = facetedMetrics(facts, f({ ranges: { contrast: [0.2, 1] } }), ext);
  assert.deepEqual(r.weight?.extent, [0.4, 0.8]);
  assert.deepEqual(r.weight?.values, [0.4, 0.6, 0.8]);
});

test('the category filter makes the facets smaller', () => {
  const r = facetedMetrics(facts, f({ cats: { sans: 'in' } }), ext);
  assert.deepEqual(r.contrast?.extent, [0.3, 0.9]);
  assert.deepEqual(r.weight?.extent, [0.6, 0.8]);
});

test('an empty set or a set with one value gives null', () => {
  assert.equal(facetedMetrics(facts, f({ search: 'zzz' }), ext).contrast, null);
  assert.equal(facetedMetrics([], f(), ext).weight, null);
  const one = facetedMetrics(facts, f({ search: 'a' }), ext);
  assert.equal(one.contrast, null);
  assert.equal(one.width, null);
});

test('a stored range wider than the dynamic extent is clamped for the display', () => {
  assert.deepEqual(displayRange([0, 1], [0.3, 0.9]), [0.3, 0.9]);
  assert.deepEqual(displayRange([0.4, 0.5], [0.3, 0.9]), [0.4, 0.5]);
  assert.deepEqual(displayRange(undefined, [0.3, 0.9]), [0.3, 0.9]);
});

test('the global extents still decide if a range is active', () => {
  // [0.1, 0.9] is the full global contrast range, so it does not filter weight.
  const r = facetedMetrics(facts, f({ cats: { sans: 'in' }, ranges: { contrast: [0.1, 0.9] } }), ext);
  assert.deepEqual(r.weight?.extent, [0.6, 0.8]);
});

const bigFacts = () => Array.from({ length: 3600 }, (_, i) =>
  fam(`F${i}`, i % 2 ? 'serif' : 'sans', (i % 97) / 97, (i % 89) / 89));

/** The plain method: one `matches` call per family and metric, without the range of that metric. */
function naiveFacets(list: FamilyFacts[], filters: Filters, e: Extents) {
  const out: Record<string, number[]> = {};
  for (const { key } of METRICS) {
    const ranges = { ...filters.ranges };
    delete ranges[key];
    out[key] = list.filter((x) => x.metrics?.[key] != null && matches(x, { ...filters, ranges }, e)).map((x) => x.metrics![key]!);
  }
  return out;
}

test('the one-pass facets give the same values as one matches call per metric', () => {
  const list = [...bigFacts().slice(0, 300), { ...fam('N', 'serif', 0, 0), metrics: undefined }];
  const cases: Partial<Filters>[] = [
    {},
    { ranges: { contrast: [0.2, 0.8], weight: [0.1, 0.9] } },
    { cats: { serif: 'out' }, ranges: { weight: [0.3, 0.5] } },
    { search: '1', ranges: { contrast: [0.5, 0.6], weight: [0.5, 0.6] } },
  ];
  for (const c of cases) {
    const r = facetedMetrics(list, f(c), ext);
    const want = naiveFacets(list, f(c), ext);
    for (const { key } of METRICS) assert.deepEqual(r[key]?.values ?? [], new Set(want[key]).size > 1 ? want[key] : []);
  }
});

test('3,600 families take less than 10 ms per filter change', () => {
  const big = bigFacts();
  const filters = f({ cats: { serif: 'in' }, ranges: { contrast: [0.2, 0.8], weight: [0.1, 0.9] } });
  for (let i = 0; i < 5; i++) facetedMetrics(big, filters, ext); // JIT warm-up
  // The median of 21 runs: one slow run under load (parallel test files) does not fail the test.
  const times = Array.from({ length: 21 }, () => {
    const t = performance.now();
    facetedMetrics(big, filters, ext);
    return performance.now() - t;
  }).sort((a, b) => a - b);
  assert.ok(times[10] < 10, `median ${times[10].toFixed(1)} ms`);
});
