import type { Font } from 'opentype.js';
import type { SpacingResult } from '../types';
import { layoutText } from '../lib/textLayout';
import { hasGlyphs, realGlyph } from '../lib/glyphMeasures';

const TEST_STRING = 'Hamburgerfonsz';

/**
 * Advance of the test text, relative to the "M". The server scan and the
 * browser use this function. Null if "M" or a letter of the text is missing,
 * because .notdef would add its own advance.
 */
export function analyzeSpacing(font: Font): SpacingResult | null {
  const mAdvanceWidth = realGlyph(font, 'M')?.advanceWidth ?? 0;
  if (mAdvanceWidth <= 0 || !hasGlyphs(font, TEST_STRING)) return null;

  const totalAdvanceWidth = layoutText(font, TEST_STRING).advance;
  const charCount = TEST_STRING.length;

  return {
    testString: TEST_STRING,
    totalAdvanceWidth,
    mAdvanceWidth,
    ratio: totalAdvanceWidth / mAdvanceWidth,
    charCount,
    avgCharWidth: totalAdvanceWidth / charCount,
  };
}
