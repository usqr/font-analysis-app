// Fonts for which the automated contrast measurement gives a clearly wrong
// value. The visual tests (e2e/visual-measurements.spec.ts) found them. The
// app does not show a value for them, but a note.
import type { Font } from 'opentype.js';

const UNRELIABLE: [family: RegExp, why: string][] = [
  [/^Bungee Shade$/, 'the letters are outline drawings on a filled shadow'],
  [/^Rubik Vinyl$/, 'the grooves cut the strokes to hairlines'],
  [/^Rubik Glitch Pop$/, 'the glitch texture breaks the strokes'],
  [/^Rubik (Burned|Dirt|Doodle Triangles|Gemstones|Maps|Moonrocks|Puddles)$/, 'the texture breaks the strokes'],
  [/^(Playwrite .*Guides|Edu AU VIC WA NT Guides|Betania Patmos (In )?GDL)$/, 'the glyphs include thin writing guide lines'],
  [/^Edu AU VIC WA NT Arrows$/, 'the letters are outline drawings with arrows'],
  [/^(Micro 5|Tiny5)\b/, 'the pixel corners are not strokes'],
  [/^(Jacquard (12|24)|Jacquarda Bastarda 9|Pixelify Sans|Silkscreen|Coral Pixels|Geist Pixel|Handjet|Press Start 2P|VT323|Redaction 50)$/, 'the pixel corners are not strokes'],
  [/^(Alumni Sans Collegiate One( SC)?|Monofett|Ewert)$/, 'the inline cuts the strokes'],
  [/^(Porter Sans Block|Rampart One|Rock 3D|Londrina Shadow)$/, 'the letters are outline drawings with a shadow'],
  [/^(Cabin Sketch|Fredericka the Great|Londrina Sketch)$/, 'the sketch lines are not strokes'],
  [/^(Moo Lah Lah|Kablammo)$/, 'the holes in the letters are not counters'],
  [/^(Emblema One|Saira Stencil One)$/, 'the cuts in the letters are not strokes'],
  [/^Danfo$/, 'the letters are solid blocks with a small notch'],
  [/^Zilla Slab Highlight$/, 'the letters are cut out of a filled box'],
  [/^Splash$/, 'the splatter texture breaks the strokes'],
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
