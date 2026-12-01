/**
 * Patches `classTags` and `colorFormats` into google-fonts-db.json, without a
 * full rebuild. It reads the cloned google-fonts/ repo: tags/all/families.csv,
 * the METADATA.pb of each family folder, and the table directory of each font file.
 *
 * Usage: npm run enrich:google-db
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { FontDatabase, StoredFont } from './database.js';
import { classTagsFor, parseFamiliesCsv, parseMetadataPb, type FamilyMetadata } from './classTags.js';
import { detectColorFormats } from './colorTables.js';

export interface EnrichStats {
  /** Family folders without METADATA.pb: their fonts keep their old `classTags`. */
  missingMeta: number;
  /** Fonts whose file is missing: they keep their old `colorFormats`. */
  missingFiles: number;
}

function readMetadata(repoDir: string, dir: string): FamilyMetadata | null {
  const file = path.join(repoDir, dir, 'METADATA.pb');
  return fs.existsSync(file) ? parseMetadataPb(fs.readFileSync(file, 'utf8')) : null;
}

/** Sets `key` to `value`, or removes it when the list is empty. */
function withList<K extends 'classTags' | 'colorFormats'>(font: StoredFont, key: K, value: NonNullable<StoredFont[K]>): StoredFont {
  const out = { ...font };
  delete out[key];
  return value.length > 0 ? { ...out, [key]: value } : out;
}

/**
 * Returns the fonts with fresh `classTags` and `colorFormats`. A font keeps its
 * old value when the source (METADATA.pb or the font file) is missing.
 */
export function enrichFonts(fonts: StoredFont[], repoDir: string): { fonts: StoredFont[]; stats: EnrichStats } {
  const csvFile = path.join(repoDir, 'tags/all/families.csv');
  // Without the CSV, each font would lose its Google tags. Stop, and keep the DB as it is.
  if (!fs.existsSync(csvFile)) throw new Error(`Missing ${csvFile}: the Google tags would be lost.`);
  const googleTags = parseFamiliesCsv(fs.readFileSync(csvFile, 'utf8'));
  const tagsByDir = new Map<string, string[] | null>();
  const stats: EnrichStats = { missingMeta: 0, missingFiles: 0 };

  const out = fonts.map((font) => {
    const dir = path.dirname(font.filePath);
    if (!tagsByDir.has(dir)) {
      const meta = readMetadata(repoDir, dir);
      if (!meta) stats.missingMeta++;
      tagsByDir.set(dir, meta ? classTagsFor(meta, googleTags.get(meta.name)) : null);
    }
    const tags = tagsByDir.get(dir);
    const next = tags ? withList(font, 'classTags', tags) : font;

    const file = path.join(repoDir, font.filePath);
    if (!fs.existsSync(file)) { stats.missingFiles++; return next; }
    return withList(next, 'colorFormats', detectColorFormats(fs.readFileSync(file)));
  });
  return { fonts: out, stats };
}

function main() {
  const repoDir = path.resolve(process.cwd(), 'google-fonts');
  const dbFile = path.resolve(process.cwd(), 'google-fonts-db.json');
  if (!fs.existsSync(path.join(repoDir, 'tags/all/families.csv'))) {
    console.error(`Google Fonts repo not found at ${repoDir}`);
    console.error('Run: git clone --depth=1 https://github.com/google/fonts.git google-fonts/');
    process.exit(1);
  }
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8')) as FontDatabase;
  const sizeBefore = fs.statSync(dbFile).size;
  const { fonts, stats } = enrichFonts(db.fonts, repoDir);
  db.fonts = fonts;
  fs.writeFileSync(dbFile, JSON.stringify(db));

  const withTags = fonts.filter((f) => f.classTags).length;
  const withColor = fonts.filter((f) => f.colorFormats);
  const mb = (n: number) => (n / (1024 * 1024)).toFixed(2);
  console.log(`Fonts: ${fonts.length}. With classTags: ${withTags}. Folders without METADATA.pb: ${stats.missingMeta}. Missing font files: ${stats.missingFiles}.`);
  console.log(`With colorFormats: ${withColor.length} (${[...new Set(withColor.map((f) => f.familyName))].join(', ')})`);
  console.log(`DB size: ${mb(sizeBefore)} MB -> ${mb(fs.statSync(dbFile).size)} MB`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
