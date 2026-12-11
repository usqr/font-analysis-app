// Writes public/og.png, the 1200 × 630 link preview. Run: npm run build:og
// Link previews do not show SVG, so this draws the brand SVG in Chromium and saves a PNG.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { BRAND_COLORS, brandSvg } from '../src/lib/brand.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const geist = readFileSync(join(ROOT, 'src/assets/fonts/geist-latin.woff2')).toString('base64');
const { ink, accent } = BRAND_COLORS.light;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Geist; font-weight: 400 600; src: url(data:font/woff2;base64,${geist}) format("woff2"); }
html, body { margin: 0; width: 1200px; height: 630px; }
body { display: flex; flex-direction: column; justify-content: center; gap: 48px; padding: 0 96px; box-sizing: border-box;
  background: #FAFAF9; color: ${ink}; font-family: Geist; border-bottom: 12px solid ${accent}; }
svg { width: 640px; height: auto; }
p { margin: 0; font-size: 44px; line-height: 1.25; font-weight: 500; letter-spacing: -0.01em; max-width: 940px; text-wrap: balance; }
</style>${brandSvg('lockup', 'light', 'lg')}
<p>Measure every letter. Analyze and compare contrast, x-height, weight and width of 3,500+ font files.</p>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  // A string, because the server tsconfig has no DOM types.
  await page.evaluate('document.fonts.ready');
  await page.screenshot({ path: join(ROOT, 'public/og.png') });
} finally {
  await browser.close();
}
console.log('wrote public/og.png');
