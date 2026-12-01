import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTagMode, TAG_MODE_KEY, writeTagMode } from '../src/lib/tagMode.ts';

/** Runs `fn` with `storage` as the global localStorage, then restores the old value. */
function withStorage(storage: unknown, fn: () => void) {
  const g = globalThis as { localStorage?: unknown };
  const old = g.localStorage;
  g.localStorage = storage;
  try {
    fn();
  } finally {
    // Node has no global localStorage: delete it again, so `'localStorage' in globalThis` stays false.
    if (old === undefined) delete g.localStorage;
    else g.localStorage = old;
  }
}

/** A Map-backed localStorage stub, with access to the map. */
function memoryStorage() {
  const store = new Map<string, string>();
  return { store, storage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } };
}

test('without a stored value the tag mode is "extended"', () => {
  withStorage(memoryStorage().storage, () => assert.equal(readTagMode(), 'extended'));
});

test('a written tag mode is stored under fa:tagMode and read again', () => {
  const { store, storage } = memoryStorage();
  withStorage(storage, () => {
    writeTagMode('metadata');
    assert.equal(store.get(TAG_MODE_KEY), 'metadata');
    assert.equal(readTagMode(), 'metadata');
  });
});

test('a stored value that is not valid gives "extended"', () => {
  const { store, storage } = memoryStorage();
  store.set(TAG_MODE_KEY, 'bogus');
  withStorage(storage, () => assert.equal(readTagMode(), 'extended'));
});

test('blocked storage gives "extended" and a write does not throw', () => {
  const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  withStorage(blocked, () => {
    assert.equal(readTagMode(), 'extended');
    assert.doesNotThrow(() => writeTagMode('metadata'));
  });
});
