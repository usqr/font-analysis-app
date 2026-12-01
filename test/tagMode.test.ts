import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTagMode, TAG_MODE_KEY, writeTagMode } from '../src/lib/tagMode.ts';

/** Runs `fn` with `storage` as the global localStorage, then restores the old value. */
function withStorage(storage: unknown, fn: () => void) {
  const g = globalThis as { localStorage?: unknown };
  const old = g.localStorage;
  g.localStorage = storage;
  try { fn(); } finally { g.localStorage = old; }
}

test('the tag mode is stored and read again', () => {
  const store = new Map<string, string>();
  withStorage({ getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }, () => {
    assert.equal(readTagMode(), 'extended');
    writeTagMode('metadata');
    assert.equal(store.get(TAG_MODE_KEY), 'metadata');
    assert.equal(readTagMode(), 'metadata');
    store.set(TAG_MODE_KEY, 'bogus');
    assert.equal(readTagMode(), 'extended');
  });
});

test('blocked storage gives "extended" and a write does not throw', () => {
  const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  withStorage(blocked, () => {
    assert.equal(readTagMode(), 'extended');
    assert.doesNotThrow(() => writeTagMode('metadata'));
  });
});
