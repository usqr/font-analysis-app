// Writes the logo SVG files to public/brand/. Run: npm run build:brand
// The source of truth is src/lib/brand.ts. Do not edit the SVG files by hand.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND_FILES, brandFileName, brandSvg } from '../src/lib/brand.js';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'brand');

mkdirSync(OUT, { recursive: true });
for (const [variant, size] of BRAND_FILES) {
  for (const theme of ['light', 'dark'] as const) {
    const name = brandFileName(variant, theme, size);
    writeFileSync(join(OUT, name), brandSvg(variant, theme, size));
    console.log(`wrote public/brand/${name}`);
  }
}
