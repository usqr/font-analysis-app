import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { detectColorFormats, readTableDirectory } from '../server/colorTables.ts';

type Tables = Record<string, Uint8Array>;
/** A COLR table head; the zero padding makes it compressible in WOFF. */
const colr = (version: number) => { const t = new Uint8Array(64); t[1] = version; return t; };
const empty = new Uint8Array(4);

/** A minimal sfnt: header, table records, then the table data. */
function sfnt(tables: Tables, sig = '\0\x01\0\0'): Uint8Array {
  const tags = Object.keys(tables);
  const dataStart = 12 + tags.length * 16;
  const size = dataStart + tags.reduce((n, t) => n + tables[t].length, 0);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  out.set(Buffer.from(sig, 'latin1'), 0);
  view.setUint16(4, tags.length);
  let offset = dataStart;
  tags.forEach((tag, i) => {
    const at = 12 + i * 16;
    out.set(Buffer.from(tag, 'latin1'), at);
    view.setUint32(at + 8, offset);
    view.setUint32(at + 12, tables[tag].length);
    out.set(tables[tag], offset);
    offset += tables[tag].length;
  });
  return out;
}

/** A minimal WOFF 1 file; as in the spec, a table is compressed only if that makes it smaller. */
function woff(tables: Tables): Uint8Array {
  const tags = Object.keys(tables);
  const packed = tags.map((t) => {
    const z = new Uint8Array(zlib.deflateSync(tables[t]));
    return z.length < tables[t].length ? z : tables[t];
  });
  const dataStart = 44 + tags.length * 20;
  const out = new Uint8Array(dataStart + packed.reduce((n, p) => n + p.length, 0));
  const view = new DataView(out.buffer);
  out.set(Buffer.from('wOFF', 'latin1'), 0);
  view.setUint16(12, tags.length);
  let offset = dataStart;
  tags.forEach((tag, i) => {
    const at = 44 + i * 20;
    out.set(Buffer.from(tag, 'latin1'), at);
    view.setUint32(at + 4, offset);
    view.setUint32(at + 8, packed[i].length);
    view.setUint32(at + 12, tables[tag].length);
    out.set(packed[i], offset);
    offset += packed[i].length;
  });
  return out;
}

test('a plain font has no color format', () => {
  assert.deepEqual(detectColorFormats(sfnt({ glyf: empty, head: empty })), []);
});

test('finds COLR v0 and v1 from the table version', () => {
  assert.deepEqual(detectColorFormats(sfnt({ COLR: colr(0), CPAL: empty })), ['COLRv0']);
  assert.deepEqual(detectColorFormats(sfnt({ COLR: colr(1), CPAL: empty }, 'OTTO')), ['COLRv1']);
});

test('COLR without CPAL and CBDT without CBLC do not count', () => {
  assert.deepEqual(detectColorFormats(sfnt({ COLR: colr(0), CBDT: empty })), []);
});

test('finds SVG, sbix and CBDT', () => {
  const t = sfnt({ 'SVG ': empty, sbix: empty, CBDT: empty, CBLC: empty });
  assert.deepEqual(detectColorFormats(t), ['SVG', 'sbix', 'CBDT']);
});

test('reads the first font of a collection', () => {
  // Table offsets in a collection are from the start of the file.
  const shifted = sfnt({ COLR: colr(1), CPAL: empty });
  const ttc = new Uint8Array(16 + shifted.length);
  const view = new DataView(ttc.buffer);
  ttc.set(Buffer.from('ttcf', 'latin1'), 0);
  view.setUint32(8, 1);
  view.setUint32(12, 16);
  const sv = new DataView(shifted.buffer);
  for (let i = 0; i < 2; i++) sv.setUint32(12 + i * 16 + 8, sv.getUint32(12 + i * 16 + 8) + 16);
  ttc.set(shifted, 16);
  assert.deepEqual(detectColorFormats(ttc), ['COLRv1']);
});

test('reads a WOFF 1 file and inflates COLR', () => {
  assert.deepEqual(detectColorFormats(woff({ COLR: colr(1), CPAL: empty, 'SVG ': empty })), ['COLRv1', 'SVG']);
});

test('an unknown signature or a short file gives no result', () => {
  assert.equal(readTableDirectory(new Uint8Array(4)), null);
  assert.deepEqual(detectColorFormats(new TextEncoder().encode('not a font at all')), []);
});

test('the Akshar fixture has no color tables', () => {
  const bytes = fs.readFileSync(new URL('./fixtures/Akshar-VF.ttf', import.meta.url));
  assert.ok(readTableDirectory(bytes)?.has('glyf'));
  assert.deepEqual(detectColorFormats(bytes), []);
});
