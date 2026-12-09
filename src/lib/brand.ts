// The Fontgauge logo as data: the "f" mark, the outlined wordmark and the lockup.
// Layout.tsx and the design-system page render it. server/buildBrandAssets.ts writes the SVG files.
import { WORDMARK_PATHS } from './brandPaths';

export type BrandVariant = 'mark' | 'wordmark' | 'lockup';
export type BrandTheme = 'light' | 'dark';
/** sm: the outlines at opsz 24, for small sizes. lg: the outlines at opsz 144, for large sizes. */
export type BrandSize = 'sm' | 'lg';

export const MARK_PATH = 'M13 27V11a6 6 0 0 1 6-6h5v4h-5a2 2 0 0 0-2 2v16z';
/** The crossbar of the "f": the one vermilion accent. Its top (y 13) is the x-height of the word. */
export const CROSSBAR = { x: 10, y: 13, width: 12, height: 3 } as const;

export const BRAND_COLORS = {
  light: { ink: '#171A1E', accent: '#C8381A' },
  dark: { ink: '#F6F7F8', accent: '#FF6A45' },
} as const;

const HEIGHT = 36;
/** The space between the ink and the edge of the box, in u. */
const PAD = 2;

interface BrandParts {
  viewBox: string;
  width: number;
  height: number;
  ink: string[];
  accent: typeof CROSSBAR | null;
}

function viewBox(x: number, y: number, w: number, h: number): Pick<BrandParts, 'viewBox' | 'width' | 'height'> {
  return { viewBox: `${x} ${y} ${w} ${h}`, width: w, height: h };
}

/** Round to 2 decimals, to keep the float noise out of the SVG text. */
const round2 = (n: number) => Math.round(n * 100) / 100;

export function brandParts(variant: BrandVariant, size: BrandSize = 'sm'): BrandParts {
  if (variant === 'mark') return { ...viewBox(1, 0, 32, 32), ink: [MARK_PATH], accent: CROSSBAR };
  const word = WORDMARK_PATHS[size];
  // The two sides get the same pad. In the lockup, the ink starts at the crossbar.
  const left = variant === 'wordmark' ? round2(word.left - PAD) : CROSSBAR.x - PAD;
  const box = viewBox(left, 0, round2(word.right + PAD - left), HEIGHT);
  if (variant === 'wordmark') return { ...box, ink: [word.font, word.gauge], accent: null };
  return { ...box, ink: [MARK_PATH, word.font, word.gauge], accent: CROSSBAR };
}

/** The file name of a logo in public/brand/. The suffix -lg marks the opsz 144 outlines. */
export function brandFileName(variant: BrandVariant, theme: BrandTheme, size: BrandSize = 'sm'): string {
  const suffix = size === 'lg' ? '-lg' : '';
  return `fontgauge-${variant}${suffix}-${theme}.svg`;
}

/** The logo files that server/buildBrandAssets.ts writes, in each theme. */
export const BRAND_FILES: ReadonlyArray<readonly [BrandVariant, BrandSize]> = [
  ['mark', 'sm'],
  ['wordmark', 'sm'],
  ['wordmark', 'lg'],
  ['lockup', 'sm'],
  ['lockup', 'lg'],
];

/** A standalone SVG file with fixed colors. */
export function brandSvg(variant: BrandVariant, theme: BrandTheme, size: BrandSize = 'sm'): string {
  const parts = brandParts(variant, size);
  const colors = BRAND_COLORS[theme];
  const paths = parts.ink.map((d) => `<path d="${d}"/>`).join('');
  const a = parts.accent;
  const bar = a ? `<rect fill="${colors.accent}" x="${a.x}" y="${a.y}" width="${a.width}" height="${a.height}"/>` : '';
  const dims = `viewBox="${parts.viewBox}" width="${parts.width}" height="${parts.height}"`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ${dims} role="img" aria-label="Fontgauge">` +
    `<title>Fontgauge</title><g fill="${colors.ink}">${paths}</g>${bar}</svg>\n`
  );
}
