import { useEffect, useState } from 'react';
import * as opentype from '../../lib/opentype';
import type { FontData, FullAnalysis, StoredFontData, StoredFontMeta } from '../../types';
import { fetchDatabase, fetchFontData } from '../../lib/api';
import { familyKey, superFamilyName } from '../../lib/fontFamilies';
import { readLastFont, writeLastFont } from '../../lib/lastFont';

/** What the Analyze view knows about a library font and its family. */
export interface LibraryFont {
  meta: StoredFontMeta;
  members: StoredFontMeta[];
  starKey: string;
  starred: boolean;
}

function toFontData(data: StoredFontData): FontData {
  const binary = Uint8Array.from(atob(data.base64Data), (c) => c.charCodeAt(0));
  const bytes = binary.buffer as ArrayBuffer;
  const font = opentype.parse(bytes);
  return {
    font,
    fileName: `${data.familyName}-${data.subfamilyName}.${data.format}`,
    familyName: data.familyName,
    styleName: data.subfamilyName,
    unitsPerEm: font.unitsPerEm,
    ascender: font.ascender,
    descender: font.descender,
    glyphCount: font.glyphs.length,
    bytes,
  };
}

function toLibraryFont(meta: StoredFontMeta, fonts: StoredFontMeta[], starredFamilies: string[]): LibraryFont {
  const base = superFamilyName(meta);
  const starKey = familyKey(base);
  return { meta, members: fonts.filter((f) => superFamilyName(f) === base), starKey, starred: starredFamilies.includes(starKey) };
}

/**
 * Loads the library font `fontId` and gives it to `onFont`, with its stored
 * analysis when the library has one. A change of `reloadTick` loads it again.
 * If the load fails, `error` has the reason, and `onFont` is not called.
 */
export function useLibraryFont(
  fontId: string | undefined,
  reloadTick: number,
  onFont: (data: FontData, stored?: FullAnalysis) => void,
) {
  const [loading, setLoading] = useState(false);
  const [lib, setLib] = useState<LibraryFont | null>(null);
  const [failed, setFailed] = useState<{ fontId: string; message: string } | null>(null);

  useEffect(() => {
    if (!fontId) { setLib(null); setFailed(null); return; }
    let cancelled = false;
    setLoading(true);
    setFailed(null);
    Promise.all([fetchFontData(fontId), fetchDatabase()])
      .then(([data, db]) => {
        if (cancelled) return;
        // Parse first: after a failure, `lib` must not be the font that did not load.
        const fontData = toFontData(data);
        const meta = db.fonts.find((f) => f.id === fontId);
        setLib(meta ? toLibraryFont(meta, db.fonts, db.starredFamilies ?? []) : null);
        onFont(fontData, meta?.analysis);
        // A retry changes only `reloadTick`, so remember the font here too: a failure before cleared it.
        writeLastFont(fontId);
      })
      .catch((e) => {
        console.error('Failed to load font from library:', e);
        if (!cancelled) setFailed({ fontId, message: e instanceof Error ? e.message : String(e) });
        // A stale id (font deleted or DB rebuilt) must not open again next time.
        if (readLastFont() === fontId) writeLastFont(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [fontId, reloadTick, onFont]);

  // An error of an earlier id does not apply.
  const error = failed && failed.fontId === fontId ? failed.message : null;
  return { loading, lib, error };
}
