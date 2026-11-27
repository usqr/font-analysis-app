// The one entry point to opentype.js 2 for the server and the browser.
// - In Node, the package entry is a UMD build with only a default export.
//   The ESM build has the named exports, so import it directly.
// - opentype.js 2 groups the names by platform (names.windows, ...). The code
//   reads the flat form of opentype.js 1 (names.fontFamily.en), so parse()
//   adds it.
import { parse as parseRaw, Path } from 'opentype.js/dist/opentype.mjs';
import type { Font } from 'opentype.js';

export { Path };
export type { Font, Glyph } from 'opentype.js';

type NameRecord = Record<string, string>;
type NamesByPlatform = Partial<Record<'unicode' | 'macintosh' | 'windows', Record<string, NameRecord>>>;

/** Merges the platform names into one flat table. Windows names win, as in opentype.js 1. */
export function flattenNames(names: NamesByPlatform): Record<string, NameRecord> {
  const flat: Record<string, NameRecord> = {};
  for (const platform of ['unicode', 'macintosh', 'windows'] as const) {
    for (const [key, record] of Object.entries(names[platform] ?? {})) {
      flat[key] = { ...flat[key], ...record };
    }
  }
  return flat;
}

export function parse(buffer: ArrayBuffer): Font {
  const font = parseRaw(buffer);
  Object.assign(font.names, flattenNames(font.names as NamesByPlatform));
  return font;
}
