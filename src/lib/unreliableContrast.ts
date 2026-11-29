// Fonts for which the automated contrast measurement gives a clearly wrong
// value. The visual tests (e2e/visual-measurements.spec.ts) found them. The
// app does not show a value for them, but a note.
import type { Font } from 'opentype.js';

const UNRELIABLE: [family: RegExp, why: string][] = [
  [/^Bungee Shade$/, 'the letters are outline drawings on a filled shadow'],
  [/^Rubik Vinyl$/, 'the grooves cut the strokes to hairlines'],
  [/^Rubik Glitch Pop$/, 'the glitch texture breaks the strokes'],
  [/^Playwrite .*Guides$/, 'the glyphs include thin writing guide lines'],
  [/^(Micro 5|Tiny5)\b/, 'the pixel corners are not strokes'],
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
