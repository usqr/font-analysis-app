/**
 * Patches `classTags` and `colorFormats` into google-fonts-db.json, without a
 * full rebuild. It reads the cloned google-fonts/ repo: tags/all/families.csv,
 * the METADATA.pb of each family folder, and the table directory of each font file.
 *
 * Usage: npm run enrich:google-db
 */
import fs from 'node:fs';
import path from 'node:path';
import type { FontDatabase, StoredFont } from './database.js';
import { classTagsFor, parseFamiliesCsv, parseMetadataPb, type FamilyMetadata } from './classTags.js';
import { detectColorFormats } from './colorTables.js';

const REPO_DIR = path.resolve(process.cwd(), 'google-fonts');
const DB_FILE = path.resolve(process.cwd(), 'google-fonts-db.json');
const TAGS_CSV = path.join(REPO_DIR, 'tags/all/families.csv');

function readMetadata(dir: string): FamilyMetadata | null {
  const file = path.join(REPO_DIR, dir, 'METADATA.pb');
  return fs.existsSync(file) ? parseMetadataPb(fs.readFileSync(file, 'utf8')) : null;
}

/** Returns a copy of the font with fresh `classTags` and `colorFormats` (empty lists are left out). */
function enrichFont(font: StoredFont, classTags: string[]): StoredFont {
  const rest = { ...font };
  delete rest.classTags;
  delete rest.colorFormats;
  const file = path.join(REPO_DIR, font.filePath);
  const colorFormats = fs.existsSync(file) ? detectColorFormats(fs.readFileSync(file)) : [];
  return {
    ...rest,
    ...(classTags.length > 0 ? { classTags } : {}),
    ...(colorFormats.length > 0 ? { colorFormats } : {}),
  };
}

function main() {
  if (!fs.existsSync(TAGS_CSV)) {
    console.error(`Google Fonts repo not found at ${REPO_DIR}`);
    console.error('Run: git clone --depth=1 https://github.com/google/fonts.git google-fonts/');
    process.exit(1);
  }
  const googleTags = parseFamiliesCsv(fs.readFileSync(TAGS_CSV, 'utf8'));
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as FontDatabase;
  const sizeBefore = fs.statSync(DB_FILE).size;

  const tagsByDir = new Map<string, string[]>();
  let missingMeta = 0;
  db.fonts = db.fonts.map((font) => {
    const dir = path.dirname(font.filePath);
    let tags = tagsByDir.get(dir);
    if (!tags) {
      const meta = readMetadata(dir);
      if (!meta) missingMeta++;
      tags = classTagsFor(meta, meta ? googleTags.get(meta.name) : undefined);
      tagsByDir.set(dir, tags);
    }
    return enrichFont(font, tags);
  });

  fs.writeFileSync(DB_FILE, JSON.stringify(db));
  const withTags = db.fonts.filter((f) => f.classTags).length;
  const withColor = db.fonts.filter((f) => f.colorFormats);
  const mb = (n: number) => (n / (1024 * 1024)).toFixed(2);
  console.log(`Fonts: ${db.fonts.length}. With classTags: ${withTags}. Folders without METADATA.pb: ${missingMeta}.`);
  console.log(`With colorFormats: ${withColor.length} (${[...new Set(withColor.map((f) => f.familyName))].join(', ')})`);
  console.log(`DB size: ${mb(sizeBefore)} MB -> ${mb(fs.statSync(DB_FILE).size)} MB`);
}

main();
