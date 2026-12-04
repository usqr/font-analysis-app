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
