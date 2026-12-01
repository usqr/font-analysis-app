import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { enrichFonts } from '../server/enrichGoogleDb.ts';
import type { StoredFont } from '../server/database.ts';

/** An sfnt with a COLR v1 table and a CPAL table (4 bytes each). */
function colorFont(): Uint8Array {
  const out = new Uint8Array(12 + 2 * 16 + 8);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x00010000);
  view.setUint16(4, 2);
  ['COLR', 'CPAL'].forEach((tag, i) => {
    const at = 12 + i * 16;
    out.set(Buffer.from(tag, 'latin1'), at);
    view.setUint32(at + 8, 44 + i * 4);
    view.setUint32(at + 12, 4);
  });
  out[45] = 1; // COLR version 1
  return out;
}

/** A small google-fonts/ tree: one family with METADATA.pb and a color font. */
const repos: string[] = [];
after(() => repos.forEach((r) => fs.rmSync(r, { recursive: true, force: true })));

function makeRepo(): string {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'enrich-'));
  repos.push(repo);
  fs.mkdirSync(path.join(repo, 'tags/all'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'tags/all/families.csv'), 'Nabla,,/Theme/Shaded,80\nNabla,,/Expressive/Loud,90\n');
  fs.mkdirSync(path.join(repo, 'ofl/nabla'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'ofl/nabla/METADATA.pb'), 'name: "Nabla"\ncategory: "DISPLAY"\n');
  fs.writeFileSync(path.join(repo, 'ofl/nabla/Nabla.ttf'), colorFont());
  return repo;
}

const font = (filePath: string, extra: Partial<StoredFont> = {}) => ({ id: filePath, filePath, ...extra }) as StoredFont;

test('adds classTags and colorFormats from the repo', () => {
  const repo = makeRepo();
  const { fonts, stats } = enrichFonts([font('ofl/nabla/Nabla.ttf', { classTags: ['old'] })], repo);
  assert.deepEqual(fonts[0].classTags, ['/Theme/Shaded', 'category:DISPLAY']);
  assert.deepEqual(fonts[0].colorFormats, ['COLRv1']);
  assert.deepEqual(stats, { missingMeta: 0, missingFiles: 0 });
});

test('a missing font file keeps the old colorFormats', () => {
  const repo = makeRepo();
  const { fonts, stats } = enrichFonts([font('ofl/nabla/Gone.ttf', { colorFormats: ['SVG'] })], repo);
  assert.deepEqual(fonts[0].colorFormats, ['SVG']);
  assert.deepEqual(fonts[0].classTags, ['/Theme/Shaded', 'category:DISPLAY']);
  assert.equal(stats.missingFiles, 1);
});

test('a folder without METADATA.pb keeps the old classTags', () => {
  const repo = makeRepo();
  const { fonts, stats } = enrichFonts([font('ofl/other/Other.ttf', { classTags: ['category:SERIF'] })], repo);
  assert.deepEqual(fonts[0].classTags, ['category:SERIF']);
  assert.equal(stats.missingMeta, 1);
});

test('a file without color tables loses a stale colorFormats', () => {
  const repo = makeRepo();
  const plain = new Uint8Array(12); // sfnt header with no tables
  plain[1] = 1;
  fs.writeFileSync(path.join(repo, 'ofl/nabla/Plain.ttf'), plain);
  const { fonts } = enrichFonts([font('ofl/nabla/Plain.ttf', { colorFormats: ['SVG'] })], repo);
  assert.equal(fonts[0].colorFormats, undefined);
});

test('a repo without tags/all/families.csv throws, so no Google tags are lost', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'enrich-nocsv-'));
  assert.throws(() => enrichFonts([font('ofl/nabla/Nabla.ttf', { classTags: ['/Theme/Shaded'] })], repo), /families\.csv/);
  fs.rmSync(repo, { recursive: true, force: true });
});

test('a METADATA.pb that gives no tags removes a stale classTags', () => {
  const repo = makeRepo();
  fs.mkdirSync(path.join(repo, 'ofl/empty'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'ofl/empty/METADATA.pb'), 'name: "Empty"\n');
  const { fonts, stats } = enrichFonts([font('ofl/empty/Empty.ttf', { classTags: ['category:SERIF'] })], repo);
  assert.equal(fonts[0].classTags, undefined);
  assert.equal(stats.missingMeta, 0);
});

test('missingMeta counts folders, not fonts', () => {
  const repo = makeRepo();
  const { stats } = enrichFonts([font('ofl/other/A.ttf'), font('ofl/other/B.ttf')], repo);
  assert.equal(stats.missingMeta, 1);
  assert.equal(stats.missingFiles, 2);
});
