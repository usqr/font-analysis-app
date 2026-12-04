import * as opentype from '../../lib/opentype';
import { fetchFontData } from '../../lib/api';
import { comparedMetrics, versionStyle } from '../../lib/comparedFont';
import { entryKey, type CompareRef } from '../../lib/compareEntries';
import { allAxisValues, canonicalAxes, fontAt, variationSettings } from '../../lib/fontInstance';
import type { StoredFontData } from '../../types';
import type { ComparedFont } from './types';

export interface ParsedFont {
  data: StoredFontData;
  base: opentype.Font;
  css: string;
}

/** The result of the load of each font file, by font id. */
export type LoadResults = Map<string, PromiseSettledResult<ParsedFont>>;

const parsed = new Map<string, Promise<ParsedFont>>();

async function parseStored(fontId: string): Promise<ParsedFont> {
  const data = await fetchFontData(fontId);
  const bytes = Uint8Array.from(atob(data.base64Data), (c) => c.charCodeAt(0)).buffer as ArrayBuffer;
  const base = opentype.parse(bytes);
  // SVG text can use the file only as a registered CSS font.
  const css = `__cmp_${fontId}`;
  document.fonts.add(await new FontFace(css, bytes).load());
  return { data, base, css };
}

/** Loads and parses each font file once, also when several versions use it. */
function loadParsed(fontId: string): Promise<ParsedFont> {
  let p = parsed.get(fontId);
  if (!p) {
    p = parseStored(fontId);
    // A failed load must not stay cached, so that a later visit tries again.
    p.catch(() => parsed.delete(fontId));
    parsed.set(fontId, p);
  }
  return p;
}

/** A font that fails to load (for example, deleted since it was selected) must not hide the others. */
export async function loadFonts(fontIds: string[]): Promise<LoadResults> {
  const ids = [...new Set(fontIds)];
  const results = await Promise.allSettled(ids.map(loadParsed));
  return new Map(ids.map((id, i) => [id, results[i]]));
}

/** The font file of a version, or undefined if it did not load. */
export function loadedFont(results: LoadResults, fontId: string): ParsedFont | undefined {
  const result = results.get(fontId);
  return result?.status === 'fulfilled' ? result.value : undefined;
}

type Version = Omit<ComparedFont, 'id' | 'color'>;

/** A ref does not change, so an edit of one version does not measure the others again. */
const versions = new WeakMap<CompareRef, Version>();

function makeVersion(ref: CompareRef, { data, base, css }: ParsedFont): Version {
  const axes = canonicalAxes(base, ref.axes ?? {});
  const values = allAxisValues(base, axes);
  const font = fontAt(base, values);
  return {
    ...comparedMetrics(font),
    key: entryKey({ fontId: ref.fontId, axes }),
    fontId: ref.fontId,
    family: data.familyName,
    style: versionStyle(base, axes, data.subfamilyName),
    variable: Object.keys(values).length > 0,
    variation: variationSettings(values),
    css,
    font,
    base,
    axes,
  };
}

export function versionOf(ref: CompareRef, file: ParsedFont): Version {
  let version = versions.get(ref);
  if (!version) {
    version = makeVersion(ref, file);
    versions.set(ref, version);
  }
  return version;
}
