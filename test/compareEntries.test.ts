import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restoreEntries } from '../src/lib/compareEntries.ts';

test('restoreEntries keeps valid entries and rebuilds their keys', () => {
  const list = restoreEntries([
    { fontId: 'a', family: 'A', label: 'Regular', key: 'wrong' },
    { fontId: 'b', wght: 700, family: 'B', label: 'Bold' },
  ]);
  assert.deepEqual(list, [
    { fontId: 'a', key: 'a', family: 'A', label: 'Regular' },
    { fontId: 'b', wght: 700, key: 'b@700', family: 'B', label: 'Bold' },
  ]);
});

test('restoreEntries drops bad items and duplicates', () => {
  assert.deepEqual(restoreEntries(null), []);
  assert.deepEqual(restoreEntries({}), []);
  const list = restoreEntries([null, { fontId: 1 }, { fontId: 'a', family: 'A' }, { fontId: 'a', family: 'A', label: 'R' }, { fontId: 'a', family: 'A', label: 'R' }]);
  assert.deepEqual(list.map((e) => e.key), ['a']);
});
