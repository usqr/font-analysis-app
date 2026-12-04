import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addState, COMPARE_MAX, compareParam, duplicateRef, entryKey, parseCompareParam, replaceRef, restoreEntries } from '../src/lib/compareEntries.ts';

test('restoreEntries keeps valid entries and rebuilds their keys', () => {
  const list = restoreEntries([
    { fontId: 'a', family: 'A', label: 'Regular', key: 'wrong' },
    { fontId: 'b', wght: 700, family: 'B', label: 'Bold' },
  ]);
  assert.deepEqual(list, [
    { fontId: 'a', key: 'a', family: 'A', label: 'Regular' },
    { fontId: 'b', axes: { wght: 700 }, key: 'b@wght:700', family: 'B', label: 'Bold' },
  ]);
});

test('restoreEntries drops bad items and duplicates', () => {
  assert.deepEqual(restoreEntries(null), []);
  assert.deepEqual(restoreEntries({}), []);
  const list = restoreEntries([null, { fontId: 1 }, { fontId: 'a', family: 'A' }, { fontId: 'a', family: 'A', label: 'R' }, { fontId: 'a', family: 'A', label: 'R' }]);
  assert.deepEqual(list.map((e) => e.key), ['a']);
});

test('the URL form round-trips and sorts the tags', () => {
  const refs = [{ fontId: 'a' }, { fontId: 'b', axes: { wght: 700, CTRS: 50 } }, { fontId: 'c', axes: { slnt: -10 } }];
  assert.equal(compareParam(refs), 'a,b@CTRS:50;wght:700,c@slnt:-10');
  assert.deepEqual(parseCompareParam(compareParam(refs)), refs);
});

test('the URL form keeps a tag with URL characters', () => {
  for (const tag of ['A&BC', 'A#BC', 'A%BC', 'A+BC', 'A BC']) {
    const refs = [{ fontId: 'b', axes: { [tag]: 5, wght: 700 } }];
    const url = new URL(`http://localhost/compare?ids=${compareParam(refs)}`);
    assert.deepEqual(parseCompareParam(url.searchParams.get('ids')), refs, tag);
  }
});

test('the old weight form is an input', () => {
  assert.deepEqual(parseCompareParam('b@700'), [{ fontId: 'b', axes: { wght: 700 } }]);
  assert.deepEqual(parseCompareParam('b@700,b@wght:700').length, 1, 'the two forms have one key');
  assert.deepEqual(restoreEntries([{ fontId: 'b', wght: 700, family: 'B', label: 'Bold' }]),
    [{ fontId: 'b', axes: { wght: 700 }, key: 'b@wght:700', family: 'B', label: 'Bold' }]);
});

test('bad axis parts are dropped', () => {
  assert.deepEqual(parseCompareParam('b@wght:abc;;:5;wdth:90'), [{ fontId: 'b', axes: { wdth: 90 } }]);
  assert.deepEqual(parseCompareParam('b@wght:,b@'), [{ fontId: 'b' }]);
});

test('restoreEntries keeps the valid axes only', () => {
  const entry = (axes: unknown) => restoreEntries([{ fontId: 'b', axes, family: 'B', label: 'L' }])[0];
  assert.deepEqual(entry({ wght: 640, CTRS: '50', toolong: 1 }), { fontId: 'b', axes: { wght: 640 }, key: 'b@wght:640', family: 'B', label: 'L' });
  for (const bad of [null, 'wght', [700], {}, { wght: null }]) {
    assert.deepEqual(entry(bad), { fontId: 'b', key: 'b', family: 'B', label: 'L' });
  }
  assert.equal(entryKey({ fontId: 'b', axes: {} }), 'b');
});

test('addState tells if an entry can be added', () => {
  const entry = (key: string) => ({ key, fontId: key, family: 'F', label: key });
  const others = ['a', 'b', 'c', 'd', 'e'].map(entry);
  assert.equal(others.length, COMPARE_MAX);
  assert.equal(addState([], 'x'), 'add');
  assert.equal(addState(others.slice(1), 'x'), 'add');
  assert.equal(addState([entry('x')], 'x'), 'in');
  assert.equal(addState(others, 'x'), 'full');
  assert.equal(addState(others, 'a'), 'in', 'a full list can have the key');
  assert.equal(addState([...others, entry('f')], 'x'), 'full', 'the Library tray can have more entries than the maximum');
});

const wght = { tag: 'wght', minValue: 300, defaultValue: 300, maxValue: 700 };

test('replaceRef changes the axis values of one ref', () => {
  const refs = [{ fontId: 'a' }, { fontId: 'b', axes: { wght: 300 } }];
  assert.deepEqual(replaceRef(refs, 1, { wght: 640 }), [{ fontId: 'a' }, { fontId: 'b', axes: { wght: 640 } }]);
  assert.deepEqual(replaceRef(refs, 1), [{ fontId: 'a' }, { fontId: 'b' }]);
  assert.equal(replaceRef(refs, 1, { wght: 640 })[0], refs[0], 'the other refs stay the same objects');
  assert.deepEqual(refs[1], { fontId: 'b', axes: { wght: 300 } });
});

test('duplicateRef inserts a version after the ref, with the axis at its maximum', () => {
  const refs = [{ fontId: 'b', axes: { CTRS: 50, wght: 300 } }, { fontId: 'a' }];
  assert.deepEqual(duplicateRef(refs, 0, wght), [refs[0], { fontId: 'b', axes: { CTRS: 50, wght: 700 } }, refs[1]]);
  assert.equal(refs.length, 2);
  assert.deepEqual(duplicateRef([{ fontId: 'b' }], 0, wght)[1], { fontId: 'b', axes: { wght: 700 } }, 'no value is the default');
});

test('duplicateRef uses the minimum when the axis is at its maximum', () => {
  assert.deepEqual(duplicateRef([{ fontId: 'b', axes: { wght: 700 } }], 0, wght)[1], { fontId: 'b', axes: { wght: 300 } });
});

test('duplicateRef uses the middle when the list has the version', () => {
  const list = (...values: number[]) => values.map((v) => ({ fontId: 'b', axes: { wght: v } }));
  assert.deepEqual(duplicateRef(list(300, 700), 0, wght)[1], { fontId: 'b', axes: { wght: 500 } });
  assert.deepEqual(duplicateRef(list(300, 700), 1, wght)[2], { fontId: 'b', axes: { wght: 500 } });
});

test('each duplicate has a key that is not in the list', () => {
  for (const start of [300, 400, 500, 600, 640, 700]) {
    let refs = [{ fontId: 'b', axes: { wght: start } }] as ReturnType<typeof duplicateRef>;
    while (refs.length < COMPARE_MAX) {
      const next = duplicateRef(refs, 0, wght);
      assert.equal(new Set(next.map(entryKey)).size, refs.length + 1);
      refs = next;
    }
  }
});

test('duplicateRef returns the same list when it is full or the axis has no range', () => {
  const full = [300, 400, 500, 600, 700].map((v) => ({ fontId: 'b', axes: { wght: v } }));
  assert.equal(duplicateRef(full, 0, wght), full);
  const one = [{ fontId: 'b', axes: { wght: 300 } }];
  assert.equal(duplicateRef(one, 0, { ...wght, maxValue: 300 }), one);
});

test('duplicateRef does not give a version that the list has without its default value', () => {
  const ctrs = { tag: 'CTRS', minValue: 0, defaultValue: 0, maxValue: 100 };
  const refs = [{ fontId: 'b', axes: { wght: 300 } }, { fontId: 'b', axes: { CTRS: 100, wght: 300 } }];
  assert.deepEqual(duplicateRef(refs, 1, ctrs)[2], { fontId: 'b', axes: { CTRS: 50, wght: 300 } });
  assert.deepEqual(duplicateRef([refs[1]], 0, ctrs)[1], refs[0]);
});
