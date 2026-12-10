declare module 'opentype.js' {
  export interface Font {
    names: {
      fontFamily?: { en: string };
      fontSubfamily?: { en: string };
      [key: string]: { en: string } | undefined;
    };
    unitsPerEm: number;
    ascender: number;
    descender: number;
    glyphs: { length: number; get(index: number): Glyph };
    charToGlyph(char: string): Glyph;
    getPath(text: string, x: number, y: number, fontSize: number, options?: object): Path;
    getAdvanceWidth(text: string, fontSize: number, options?: object): number;
    stringToGlyphs(str: string): Glyph[];
    tables: FontTables;
    getKerningValue(left: Glyph | number, right: Glyph | number): number;
    /** Set for variable fonts (opentype.js 2). */
    variation?: { getTransform(glyph: Glyph, coords: Record<string, number>): Glyph };
  }

  /** The tables that the app reads. Other tables are `unknown`: cast them where they are read. */
  export interface FontTables {
    os2?: Os2Table;
    post?: PostTable;
    gsub?: LayoutTable;
    gpos?: LayoutTable;
    fvar?: { axes?: FvarAxis[] };
    [tag: string]: unknown;
  }

  export interface Os2Table {
    usWeightClass?: number; usWidthClass?: number; sFamilyClass?: number; fsType?: number;
    panose?: number[] | string; sTypoAscender?: number; sTypoDescender?: number; sTypoLineGap?: number;
    sxHeight?: number; sCapHeight?: number;
  }

  export interface PostTable { italicAngle?: number; isFixedPitch?: number; underlinePosition?: number; underlineThickness?: number }

  /** A GSUB or GPOS table. */
  export interface LayoutTable {
    features?: { tag: string; feature?: { lookupListIndexes?: number[] } }[];
    lookups?: LayoutLookup[];
    variations?: unknown[];
  }

  export interface LayoutLookup { lookupType: number; subtables?: LayoutSubtable[] }

  export interface LayoutSubtable {
    coverage?: Coverage;
    substitute?: number[];
    deltaGlyphId?: number;
    alternateSets?: number[][];
    ligatureSets?: { ligGlyph?: number }[][];
  }

  export interface FvarAxis { tag: string; minValue: number; defaultValue: number; maxValue: number; name?: string | { en?: string } }

  export interface Coverage { glyphs?: number[]; ranges?: { start: number; end: number }[] }

  export interface Glyph {
    name: string;
    unicode: number;
    index: number;
    advanceWidth: number | undefined;
    leftSideBearing?: number;
    xMin: number;
    yMin: number;
    xMax: number;
    yMax: number;
    path: Path;
    getPath(x: number, y: number, fontSize: number, options?: object, font?: Font): Path;
    getBoundingBox(): BoundingBox;
    draw(ctx: CanvasRenderingContext2D, x: number, y: number, fontSize: number, options?: object, font?: Font): void;
  }

  export interface BoundingBox {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }

  export interface Path {
    commands: PathCommand[];
    unitsPerEm?: number;
    extend(pathOrCommands: Path | PathCommand[]): void;
    fill: string | null;
    stroke: string | null;
    strokeWidth: number;
    draw(ctx: CanvasRenderingContext2D): void;
    getBoundingBox(): BoundingBox;
    toPathData(options?: number | { decimalPlaces?: number; optimize?: boolean; flipY?: boolean }): string;
    toSVG(options?: object): string;
  }

  export type PathCommand =
    | { type: 'M'; x: number; y: number }
    | { type: 'L'; x: number; y: number }
    | { type: 'Q'; x: number; y: number; x1: number; y1: number }
    | { type: 'C'; x: number; y: number; x1: number; y1: number; x2: number; y2: number }
    | { type: 'Z' };

  export const Path: { new (): Path };
  export function parse(buffer: ArrayBuffer, options?: object): Font;
  export function load(url: string, callback?: (err: Error | null, font?: Font) => void): Promise<Font>;
}

// The ESM build of opentype.js 2 (see src/lib/opentype.ts).
declare module 'opentype.js/dist/opentype.mjs' {
  export * from 'opentype.js';
}
