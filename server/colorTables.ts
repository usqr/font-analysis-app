/**
 * Finds the color-font tables of a font file from its table directory.
 * Supports sfnt (TrueType / CFF), the first font of a collection, and WOFF 1.
 * WOFF 2 files must be decompressed first.
 */
import zlib from 'node:zlib';
import type { ColorFormat } from '../src/types/index.js';

interface TableEntry {
  offset: number;
  compLength: number;
  origLength: number;
}

const tagAt = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);

/** Reads the table directory. Returns null for an unknown file signature. */
export function readTableDirectory(bytes: Uint8Array): Map<string, TableEntry> | null {
  if (bytes.length < 12) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sig = tagAt(bytes, 0);
  if (sig === 'wOFF') return readWoffDirectory(bytes, view);
  const start = sig === 'ttcf' ? view.getUint32(12) : 0;
  const inner = tagAt(bytes, start);
  if (inner !== '\0\x01\0\0' && inner !== 'OTTO' && inner !== 'true') return null;
  const tables = new Map<string, TableEntry>();
  const count = view.getUint16(start + 4);
  for (let i = 0; i < count; i++) {
    const at = start + 12 + i * 16;
    if (at + 16 > bytes.length) break;
    const length = view.getUint32(at + 12);
    tables.set(tagAt(bytes, at), { offset: view.getUint32(at + 8), compLength: length, origLength: length });
  }
  return tables;
}

function readWoffDirectory(bytes: Uint8Array, view: DataView): Map<string, TableEntry> {
  const tables = new Map<string, TableEntry>();
  const count = view.getUint16(12);
  for (let i = 0; i < count; i++) {
    const at = 44 + i * 20;
    if (at + 20 > bytes.length) break;
    tables.set(tagAt(bytes, at), {
      offset: view.getUint32(at + 4),
      compLength: view.getUint32(at + 8),
      origLength: view.getUint32(at + 12),
    });
  }
  return tables;
}

/** The COLR version (first uint16 of the table), or null if it cannot be read. */
function colrVersion(bytes: Uint8Array, entry: TableEntry): number | null {
  let data = bytes.subarray(entry.offset, entry.offset + entry.compLength);
  if (entry.compLength < entry.origLength) {
    try { data = zlib.inflateSync(data); } catch { return null; }
  }
  return data.length >= 2 ? (data[0] << 8) | data[1] : null;
}

/**
 * The color formats of a font file, in a fixed order. COLR counts only with
 * CPAL (the palette), and CBDT only with CBLC (its location table).
 */
export function detectColorFormats(bytes: Uint8Array): ColorFormat[] {
  const tables = readTableDirectory(bytes);
  if (!tables) return [];
  const out: ColorFormat[] = [];
  const colr = tables.get('COLR');
  if (colr && tables.has('CPAL')) {
    const version = colrVersion(bytes, colr);
    if (version === 0) out.push('COLRv0');
    if (version === 1) out.push('COLRv1');
  }
  if (tables.has('SVG ')) out.push('SVG');
  if (tables.has('sbix')) out.push('sbix');
  if (tables.has('CBDT') && tables.has('CBLC')) out.push('CBDT');
  return out;
}
