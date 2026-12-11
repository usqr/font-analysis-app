// Writes the README screenshots to docs/screenshots/*.webp. Needs `cwebp` (brew install webp).
// Run the Pages build first: npm run build:pages && npx vite preview --port 4173
// Then: npm run build:shots [base URL, default http://localhost:4173/]
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs/screenshots');
const BASE = process.argv[2] ?? 'http://localhost:4173/';

/** Opens the Library, then follows the intro example link `example`, if there is one. */
async function open(page: Page, example?: string) {
  await page.goto(BASE);
  await page.locator('[data-testid="grid-card"]').first().waitFor();
  if (example) await page.getByRole('link', { name: example }).click();
}

const SHOTS: [name: string, example: string | undefined, ready: (page: Page) => Promise<unknown>][] = [
  ['library', undefined, (p) => p.waitForTimeout(2000)],
  ['analyze', 'Analyze Fraunces', (p) => p.getByRole('button', { name: /Change font/ }).waitFor({ timeout: 30_000 })],
  ['compare', 'Compare Inter and Roboto', (p) => p.locator('svg.stage text').nth(6).waitFor({ timeout: 30_000 })],
];

mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'fontgauge-shots-'));
const browser = await chromium.launch();
try {
  for (const [name, example, ready] of SHOTS) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, colorScheme: 'light' });
    await open(page, example);
    await ready(page);
    await page.waitForTimeout(1000); // Let the font previews and the analysis paint.
    const png = join(tmp, `${name}.png`);
    await page.screenshot({ path: png });
    execFileSync('cwebp', ['-quiet', '-q', '85', png, '-o', join(OUT, `${name}.webp`)]);
    console.log(`wrote docs/screenshots/${name}.webp`);
    await page.close();
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
