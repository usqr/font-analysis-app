import type { Font, Glyph } from 'opentype.js';

export interface PlacedGlyph {
  glyph: Glyph;
  /** The left edge, in font units. */
  x: number;
}

function kerning(font: Font, left: Glyph, right: Glyph): number {
  try {
    return font.getKerningValue(left, right) || 0;
  } catch {
    return 0; // a kerning table that opentype.js cannot read
  }
}

/**
 * The glyphs of `text` on one line, with the advance widths and the pair
 * kerning, in font units. There is no shaping: `font.getAdvanceWidth` of
 * opentype.js 2 runs GSUB lookups, and it throws on the lookups that it does
 * not support. The glyphs come from `font.charToGlyph`, so a `fontAt`
 * instance gives the advances at its axis values.
 */
export function layoutText(font: Font, text: string): { glyphs: PlacedGlyph[]; advance: number } {
  const glyphs = Array.from(text, (ch) => font.charToGlyph(ch));
  const placed: PlacedGlyph[] = [];
  let x = 0;
  glyphs.forEach((glyph, i) => {
    placed.push({ glyph, x });
    x += glyph.advanceWidth ?? 0;
    if (i < glyphs.length - 1) x += kerning(font, glyph, glyphs[i + 1]);
  });
  return { glyphs: placed, advance: x };
}
