/**
 * Classification tags of a Google Fonts family, from `tags/all/families.csv`
 * and `METADATA.pb`. See `.sdd/artifacts/taxonomy.md` for the tree that uses them.
 *
 * Tag formats in `classTags`:
 * - Google tag paths as in families.csv, for example `/Serif/Humanist Venetian`
 *   (only the groups in `CLASS_TAG_GROUPS`).
 * - METADATA fields as `<field>:<VALUE>`, for example `category:SERIF`,
 *   `stroke:SLAB_SERIF`, `classifications:DISPLAY`.
 */

/** The minimum score (0–100) of a Google tag path (decision T-004). */
export const TAG_SCORE_MIN = 50;
/**
 * Top-level tag groups that the taxonomy uses. Other groups (`/Expressive/`,
 * `/Quality/`, `/Seasonal/`, …) describe mood or quality, not class, and are left out.
 */
export const CLASS_TAG_GROUPS = ['/Serif/', '/Slab/', '/Sans/', '/Script/', '/Theme/', '/Monospace/', '/Purpose/', '/Special use/'];
/** Tag paths that count at any score above 0 (the "Text" usage rule). */
export const ANY_SCORE_PATHS = new Set(['/Purpose/Easy Reading']);

export interface FamilyMetadata {
  name: string;
  category: string[];
  stroke: string[];
  classifications: string[];
}

/** Splits one CSV line; supports double-quoted fields with commas. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') { cur += '"'; i++; continue; }
    if (c === '"') { quoted = !quoted; continue; }
    if (c === ',' && !quoted) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out;
}

/** families.csv → family → tag path → highest score over all axis rows. */
export function parseFamiliesCsv(text: string): Map<string, Map<string, number>> {
  const byFamily = new Map<string, Map<string, number>>();
  for (const line of text.split(/\r?\n/)) {
    const [family, , tagPath, scoreText] = splitCsvLine(line);
    const score = Number(scoreText);
    if (!family || !tagPath?.startsWith('/') || !Number.isFinite(score)) continue;
    let tags = byFamily.get(family);
    if (!tags) byFamily.set(family, (tags = new Map()));
    tags.set(tagPath, Math.max(score, tags.get(tagPath) ?? -Infinity));
  }
  return byFamily;
}

/** Reads the top-level `name`, `category`, `stroke` and `classifications` of a METADATA.pb. */
export function parseMetadataPb(text: string): FamilyMetadata {
  const meta: FamilyMetadata = { name: '', category: [], stroke: [], classifications: [] };
  for (const line of text.split(/\r?\n/)) {
    const m = /^(name|category|stroke|classifications): "([^"]*)"/.exec(line);
    if (!m) continue;
    const [, field, value] = m;
    if (field === 'name') { if (!meta.name) meta.name = value; continue; }
    const list = meta[field as 'category' | 'stroke' | 'classifications'];
    if (!list.includes(value)) list.push(value);
  }
  return meta;
}

/** True when a Google tag is a class tag with a score that counts. */
export function keepsTag(tagPath: string, score: number): boolean {
  if (!CLASS_TAG_GROUPS.some((g) => tagPath.startsWith(g))) return false;
  return score >= TAG_SCORE_MIN || (ANY_SCORE_PATHS.has(tagPath) && score > 0);
}

/** The class tags of one family, sorted. */
export function classTagsFor(meta: FamilyMetadata | null, googleTags?: Map<string, number>): string[] {
  const tags = new Set<string>();
  for (const [tagPath, score] of googleTags ?? []) if (keepsTag(tagPath, score)) tags.add(tagPath);
  for (const field of ['category', 'stroke', 'classifications'] as const) {
    for (const value of meta?.[field] ?? []) tags.add(`${field}:${value}`);
  }
  return [...tags].sort();
}
