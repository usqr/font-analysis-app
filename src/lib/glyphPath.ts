import type { Glyph, PathCommand } from 'opentype.js';

/**
 * The outline of `glyph` at (x, y) and `fontSize`, in canvas coordinates
 * (y down), as `glyph.getPath` gives it. `glyph.getPath` of opentype.js 2
 * drops the Z commands, so strokes do not close and contours do not end.
 * This function keeps them.
 */
export function glyphCommands(glyph: Glyph, x: number, y: number, fontSize: number): PathCommand[] {
  const s = fontSize / (glyph.path.unitsPerEm || 1000);
  return glyph.path.commands.map((c): PathCommand => {
    switch (c.type) {
      case 'M':
      case 'L':
        return { type: c.type, x: x + c.x * s, y: y - c.y * s };
      case 'Q':
        return { type: 'Q', x1: x + c.x1 * s, y1: y - c.y1 * s, x: x + c.x * s, y: y - c.y * s };
      case 'C':
        return { type: 'C', x1: x + c.x1 * s, y1: y - c.y1 * s, x2: x + c.x2 * s, y2: y - c.y2 * s, x: x + c.x * s, y: y - c.y * s };
      default:
        return { type: 'Z' };
    }
  });
}
