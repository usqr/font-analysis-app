import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkState, excludedBy, inheritedOut, migrateCats, setBelow, tileLabel, tileCategoryText, nodeCounts, nodeLabel, restoreFilters, setNode, type FacetSelection,
} from '../src/lib/libraryFilters.ts';

const click = (sel: FacetSelection, id: string) => setNode(sel, id, checkState(sel, id) === 'checked' ? undefined : 'in');

test('a checked parent selects its whole branch', () => {
  const sel = click({}, 'serif');
  assert.deepEqual(sel, { serif: 'in' });
  assert.equal(checkState(sel, 'serif/slab'), 'checked');
  assert.equal(checkState(sel, 'serif/slab/clarendon'), 'checked');
  assert.equal(checkState(sel, 'sans'), 'unchecked');
});

test('unchecking one child of a checked parent makes the parent mixed', () => {
  const sel = click(click({}, 'serif'), 'serif/didone');
  assert.equal(checkState(sel, 'serif'), 'mixed');
  assert.equal(checkState(sel, 'serif/didone'), 'unchecked');
  assert.equal(checkState(sel, 'serif/garalde'), 'checked');
  assert.equal(checkState(sel, 'serif/slab'), 'checked');
  assert.deepEqual(Object.keys(sel).sort(), ['serif/garalde', 'serif/humanist', 'serif/slab', 'serif/transitional']);
});

test('unchecking a deep node keeps the siblings at each level', () => {
  const sel = click({ serif: 'in' }, 'serif/slab/clarendon');
  assert.equal(checkState(sel, 'serif'), 'mixed');
  assert.equal(checkState(sel, 'serif/slab'), 'mixed');
  assert.equal(checkState(sel, 'serif/slab/geometric'), 'checked');
  assert.equal(checkState(sel, 'serif/didone'), 'checked');
  assert.equal(sel['serif/slab'], undefined);
});

test('one child alone makes the parent mixed; checking the rest gives the parent', () => {
  let sel = click({}, 'serif/slab');
  assert.deepEqual(sel, { 'serif/slab': 'in' });
  assert.equal(checkState(sel, 'serif'), 'mixed');
  for (const id of ['serif/humanist', 'serif/garalde', 'serif/transitional', 'serif/didone']) sel = click(sel, id);
  assert.deepEqual(sel, { serif: 'in' });
});

test('a mixed parent becomes checked, and a second click clears the branch', () => {
  const mixed: FacetSelection = { 'serif/slab': 'in', sans: 'in' };
  const sel = click(mixed, 'serif');
  assert.deepEqual(sel, { sans: 'in', serif: 'in' });
  assert.deepEqual(click(sel, 'serif'), { sans: 'in' });
});

test('usage rows do not merge into a "usage" parent', () => {
  const sel = click(click({}, 'usage/text'), 'usage/color');
  assert.deepEqual(sel, { 'usage/text': 'in', 'usage/color': 'in' });
});

test('an excluded value changes only its own key', () => {
  assert.deepEqual(setNode({ serif: 'in' }, 'serif/slab', 'out'), { serif: 'in', 'serif/slab': 'out' });
  assert.deepEqual(setNode({ serif: 'in', 'serif/slab': 'out' }, 'serif/slab', undefined), { serif: 'in' });
  // Checking a parent keeps an excluded child.
  assert.deepEqual(setNode({ 'serif/slab': 'out' }, 'serif', 'in'), { 'serif/slab': 'out', serif: 'in' });
});

test('old flat keys migrate to node ids, and unknown keys are dropped', () => {
  assert.deepEqual(migrateCats({ slab: 'in', 'sans-serif': 'out', serif: 'in', usage: 'in', nope: 'in' }), {
    'serif/slab': 'in', sans: 'out', serif: 'in',
  });
  assert.deepEqual(migrateCats({ slab: 'in', 'serif/slab': 'out' }), { 'serif/slab': 'in' });
  assert.deepEqual(restoreFilters({ cats: ['slab', 'monospace', 'display'] }).cats, { 'serif/slab': 'in', monospace: 'in', display: 'in' });
  assert.deepEqual(restoreFilters({ cats: { 'sans/humanist': 'in', 'usage/color': 'in' } }).cats, { 'sans/humanist': 'in', 'usage/color': 'in' });
});

test('node labels show the path below the top, and counts include the ancestors', () => {
  assert.equal(nodeLabel('serif'), 'Serif');
  assert.equal(nodeLabel('serif/slab/clarendon'), 'Serif › Slab › Clarendon');
  assert.equal(nodeLabel('usage/color'), 'Color');
  const counts = nodeCounts([new Set(['serif', 'serif/slab']), new Set(['serif']), new Set(['sans'])]);
  assert.deepEqual([counts.get('serif'), counts.get('serif/slab'), counts.get('sans')], [2, 1, 1]);
});

test('a node under an excluded node is not checked, and a click on it does not change its siblings (T-013)', () => {
  const sel: FacetSelection = { serif: 'in', 'serif/slab': 'out' };
  assert.equal(checkState(sel, 'serif/slab/clarendon'), 'unchecked');
  assert.equal(inheritedOut(sel, 'serif/slab/clarendon'), true);
  assert.equal(inheritedOut(sel, 'serif/slab'), false);
  assert.equal(inheritedOut(sel, 'serif/didone'), false);
  assert.deepEqual(setNode(sel, 'serif/slab/clarendon', undefined), sel);
  // An explicit include under the excluded node: the more specific node wins.
  const withClarendon = setNode(sel, 'serif/slab/clarendon', 'in');
  assert.deepEqual(withClarendon, { ...sel, 'serif/slab/clarendon': 'in' });
  assert.equal(checkState(withClarendon, 'serif/slab/clarendon'), 'checked');
  assert.equal(inheritedOut(withClarendon, 'serif/slab/clarendon'), false);
  // Unchecking it again removes only its own key.
  assert.deepEqual(setNode(withClarendon, 'serif/slab/clarendon', undefined), sel);
});

test('including every child of an excluded node keeps the exclusion on the parent', () => {
  let sel: FacetSelection = { 'serif/slab': 'out' };
  for (const c of ['clarendon', 'geometric', 'humanist']) sel = setNode(sel, `serif/slab/${c}`, 'in');
  assert.equal(sel['serif/slab'], 'out');
});

test('including an excluded node that an included ancestor covers drops its key', () => {
  assert.deepEqual(setNode({ sans: 'in', 'sans/rounded': 'out' }, 'sans/rounded', 'in'), { sans: 'in' });
});

test('setBelow finds an included or excluded descendant (the tree opens and marks that branch, S1)', () => {
  const sel: FacetSelection = { serif: 'in', 'serif/slab': 'out' };
  assert.equal(checkState(sel, 'serif'), 'checked', 'the check state itself does not change');
  assert.ok(setBelow(sel, 'serif', 'out'));
  assert.ok(!setBelow(sel, 'serif', 'in'));
  assert.ok(setBelow({ 'serif/slab': 'out' }, 'serif'), 'a reload opens Serif for an excluded Slab');
  assert.ok(!setBelow({ 'serif/slab': 'out' }, 'serif/slab'));
  assert.ok(!setBelow({ serif: 'out' }, 'sans'));
});

test('excludedBy names the excluded ancestor of an inherited ✕', () => {
  const sel: FacetSelection = { serif: 'out', 'serif/slab/clarendon': 'in' };
  assert.equal(excludedBy(sel, 'serif/slab'), 'serif');
  assert.equal(excludedBy(sel, 'serif/slab/clarendon'), undefined);
  assert.equal(excludedBy(sel, 'serif'), undefined);
  assert.equal(inheritedOut(sel, 'serif/didone'), true);
});

test('tile labels are short node labels', () => {
  assert.equal(tileLabel('monospace'), 'Mono');
  assert.equal(tileLabel('serif/slab'), 'Slab');
  // The tile and the "Report a wrong category" link use this text.
  assert.equal(tileCategoryText('serif/slab'), 'Slab');
  assert.equal(tileCategoryText('blackletter'), 'Blackletter');
  assert.equal(tileCategoryText(undefined), 'Untagged');
  assert.equal(tileLabel('script'), 'Script');
});
