// Fonts for which the automated contrast measurement gives a clearly wrong
// value. The visual tests (e2e/visual-measurements.spec.ts) and a manual review
// of the measured strokes on the "o" and "O" of decorative Google families
// found them. The app does not show a value for them, but a note.
import type { Font } from 'opentype.js';

/** A pattern that matches exactly one of the family names. */
const exact = (...names: string[]) => new RegExp(`^(${names.join('|')})$`);

export const UNRELIABLE: [family: RegExp, why: string][] = [
  [exact('Bungee Shade'), 'the letters are outline drawings on a filled shadow'],
  [exact('Rubik Vinyl'), 'the grooves cut the strokes to hairlines'],
  [exact(
    'Rubik Burned', 'Rubik Dirt', 'Rubik Doodle Triangles', 'Rubik Gemstones',
    'Rubik Glitch Pop', 'Rubik Maps', 'Rubik Moonrocks', 'Rubik Puddles',
  ), 'the texture breaks the strokes'],
  [/^Playwrite .*Guides$/, 'the glyphs include thin writing guide lines'],
  [exact('Edu AU VIC WA NT Guides', 'Betania Patmos GDL', 'Betania Patmos In GDL'), 'the glyphs include thin writing guide lines'],
  [exact('Edu AU VIC WA NT Arrows'), 'the letters are outline drawings with direction arrows'],
  [exact(
    'Micro 5', 'Micro 5 Charted', 'Tiny5', 'Tiny5 Duo',
    'Jacquard 12', 'Jacquard 24', 'Jacquarda Bastarda 9', 'Pixelify Sans', 'Silkscreen',
    'Coral Pixels', 'Geist Pixel', 'Handjet', 'Press Start 2P', 'VT323', 'Redaction 50',
  ), 'the pixel corners are not strokes'],
  [exact('Alumni Sans Collegiate One', 'Alumni Sans Collegiate One SC', 'Monofett'), 'the inline cuts the strokes'],
  [exact('Ewert'), 'the ornaments break the strokes'],
  [exact('Porter Sans Block', 'Rampart One', 'Rock 3D', 'Londrina Shadow'), 'the letters are outline drawings with a shadow'],
  [exact('Cabin Sketch', 'Fredericka the Great', 'Londrina Sketch'), 'the sketch lines are not strokes'],
  [exact('Moo Lah Lah', 'Kablammo'), 'the holes in the letters are not counters'],
  [exact('Emblema One', 'Saira Stencil One'), 'the cuts in the letters are not strokes'],
  [exact('Danfo'), 'the letters are solid blocks with a small notch'],
  [exact('Zilla Slab Highlight'), 'the letters are cut out of a filled box'],
  [exact('Splash'), 'the splatter texture breaks the strokes'],
  [/^Yarndings\b/, 'the glyphs are pictures, not letters'],
];

/** The note for a family with a wrong automated contrast value, or null. */
export function contrastNote(familyName: string | undefined): string | null {
  if (!familyName) return null;
  const hit = UNRELIABLE.find(([re]) => re.test(familyName));
  return hit ? `The automated tests could not get a good contrast value for this font: ${hit[1]}.` : null;
}

/** The family name of a parsed font (the typographic family first). */
export function familyOf(font: Font): string | undefined {
  const n = font.names as Record<string, { en?: string } | undefined>;
  return n.preferredFamily?.en ?? n.fontFamily?.en;
}
