import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compress } from 'wawoff2';
import { decompressWoff2 } from '../src/lib/woff2.ts';
import { parse } from '../src/lib/opentype.ts';

const ttf = fs.readFileSync('test/fixtures/Akshar-VF.ttf');
const bindingSource = () => Promise.resolve(fs.readFileSync('node_modules/wawoff2/build/decompress_binding.js', 'utf8'));

test('decompressWoff2 gives the font bytes, not the whole wasm memory', async () => {
  const woff2 = await compress(ttf);
  const out = await decompressWoff2(woff2, bindingSource);
  assert.ok(out instanceof ArrayBuffer);
  assert.ok(out.byteLength < 2 * ttf.length, `got ${out.byteLength} bytes for a ${ttf.length}-byte font`);
  assert.equal(parse(out).names.fontFamily?.en, 'Akshar Light');
});

test('decompressWoff2 rejects a file that is not WOFF2', async () => {
  await assert.rejects(decompressWoff2(new Uint8Array(ttf), bindingSource), /WOFF2/);
});

test('decompressWoff2 rejects a truncated WOFF2 file', async () => {
  const woff2 = await compress(ttf);
  await assert.rejects(decompressWoff2(woff2.subarray(0, woff2.length >> 1), bindingSource), /WOFF2/);
});

test('decompressWoff2 tries again after the decoder source fails to load', async () => {
  let calls = 0;
  const flaky = () => (++calls === 1 ? Promise.reject(new Error('chunk 404')) : bindingSource());
  const woff2 = await compress(ttf);
  await assert.rejects(decompressWoff2(woff2, flaky), /chunk 404/);
  const out = await decompressWoff2(woff2, flaky);
  assert.equal(parse(out).names.fontFamily?.en, 'Akshar Light');
  assert.equal(calls, 2);
});

test('decompressWoff2 rejects, and does not hang, when the wasm does not start', async () => {
  // The real binding calls Module.onAbort, then throws in a promise handler (an unhandled rejection).
  const aborts = () => Promise.resolve('Module.onAbort("CompileError: bad wasm")');
  await assert.rejects(decompressWoff2(new Uint8Array(8), aborts), /failed to start: CompileError/);
  const throws = () => Promise.resolve('throw new Error("binding crashed")');
  await assert.rejects(decompressWoff2(new Uint8Array(8), throws), /binding crashed/);
});

test('decompressWoff2 loads the decoder one time for concurrent calls', async () => {
  let calls = 0;
  const counted = () => { calls++; return bindingSource(); };
  const woff2 = await compress(ttf);
  const [a, b] = await Promise.all([decompressWoff2(woff2, counted), decompressWoff2(woff2, counted)]);
  assert.equal(a.byteLength, b.byteLength);
  assert.equal(calls, 1);
});
