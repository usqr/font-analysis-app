import type { Font } from 'opentype.js';

export interface SampleFont {
  name: string;
  category: 'serif' | 'sans-serif' | 'monospace' | 'handwriting';
  path: string;
}

export interface FontData {
  font: Font;
  fileName: string;
  familyName: string;
  styleName: string;
  unitsPerEm: number;
  ascender: number;
  descender: number;
  glyphCount: number;
  /** The parsed file, not compressed. The worker of the Axes tab parses it again. */
  bytes?: ArrayBuffer;
}

export interface StrokeWidthSample {
  outerPoint: { x: number; y: number };
  innerPoint: { x: number; y: number };
  width: number;
  lengthAlongPath: number;
}

export interface ContrastResult {
  glyph: string;
  maxWidth: number;
  minWidth: number;
  contrastRatio: number;
  thickestSample: StrokeWidthSample;
  thinnestSample: StrokeWidthSample;
  allSamples: StrokeWidthSample[];
}

export interface XHeightResult {
  xHeight: number;
  capHeight: number;
  ascender: number;
  descender: number;
  unitsPerEm: number;
  xHeightToCapHeight: number;
  xHeightToEm: number;
  capHeightToEm: number;
}

export interface ProportionsResult {
  glyphWidth: number;
  glyphHeight: number;
  widthToHeightRatio: number;
  advanceWidth: number;
}

export interface WeightResult {
  filledPixels: number;
  totalPixels: number;
  fillRatio: number;
  fillPercentage: number;
}

export interface SpacingResult {
  testString: string;
  totalAdvanceWidth: number;
  mAdvanceWidth: number;
  ratio: number;
  charCount: number;
  avgCharWidth: number;
}

export interface FullAnalysis {
  contrastLower: ContrastResult | null;
  contrastUpper: ContrastResult | null;
  xHeight: XHeightResult | null;
  proportions: ProportionsResult | null;
  weight: WeightResult | null;
  spacing: SpacingResult | null;
}

export type AnalysisTab =
  | 'contrast'
  | 'xheight'
  | 'proportions'
  | 'weight'
  | 'spacing'
  | 'axes'
  | 'glyphs';

// --- Library / Database types ---

export type FontCategory = 'serif' | 'sans-serif' | 'monospace' | 'display' | 'script';
export type FontSource = 'local' | 'google';

export interface FontMetrics {
  /** null: the font is in unreliableContrast.ts, or it has no measurable "o". */
  contrast: number | null;
  weight: number;
  width: number;
  xHeight: number;
}

export interface GlyphSvg {
  d: string;
  advWidth: number;
}

export interface VariableAxis {
  tag: string;
  minValue: number;
  defaultValue: number;
  maxValue: number;
  name?: string;
}

export interface StoredFontMeta {
  id: string;
  filePath: string;
  fileName: string;
  familyName: string;
  preferredFamilyName?: string;
  subfamilyName: string;
  weight: number;
  style: 'normal' | 'italic' | 'oblique';
  format: string;
  fileSize: number;
  glyphCount: number;
  unitsPerEm: number;
  ascender: number;
  descender: number;
  lastModified: string;
  addedAt: string;
  metrics?: FontMetrics;
  category?: FontCategory;
  categoryOverride?: FontCategory;
  tags?: string[];
  source?: FontSource;
  glyphSvgs?: Record<string, GlyphSvg>;
  analysis?: FullAnalysis;
  scriptSupport?: string[];
  isVariable?: boolean;
  variableAxes?: VariableAxis[];
  /** Precomputed extended tags, for builds that strip `glyphSvgs`. */
  extendedTags?: ExtendedTags;
  /**
   * Classification tags (Google fonts only): Google tag paths with a score of
   * 50 or more (for example `/Serif/Humanist Venetian`; `/Purpose/Easy Reading`
   * at any score) and METADATA.pb fields as `<field>:<VALUE>`
   * (for example `category:SERIF`, `stroke:SLAB_SERIF`).
   */
  classTags?: string[];
  /** Color-font tables in the file (COLR needs CPAL, CBDT needs CBLC). */
  colorFormats?: ColorFormat[];
}

export type ColorFormat = 'COLRv0' | 'COLRv1' | 'SVG' | 'sbix' | 'CBDT';

/** Tags from glyph-outline analysis, in addition to the file metadata. */
export interface ExtendedTags {
  category?: FontCategory;
  slab: boolean;
}

export interface StoredFontData {
  id: string;
  familyName: string;
  subfamilyName: string;
  format: string;
  base64Data: string;
}

export interface FontFamily {
  familyName: string;
  fonts: StoredFontMeta[];
  source?: FontSource;
  sources?: FontSource[];
  starred?: boolean;
  hasVariable?: boolean;
}

export interface FontDatabaseResponse {
  version: number;
  fonts: StoredFontMeta[];
  starredFamilies?: string[];
}

export interface ScanResult {
  added: number;
  total: number;
}
