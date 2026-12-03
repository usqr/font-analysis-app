import type { Font } from 'opentype.js';
import { glyphsVary } from '../../lib/fontAxes';

/** The note for a font whose axis values can replace glyphs. */
export function GlyphsVaryNote({ font }: { font: Font }) {
  if (!glyphsVary(font)) return null;
  return (
    <p className="axis-note" role="note">
      Some axis values replace glyphs in this font. The measurements use the glyphs without replacement.
    </p>
  );
}
