import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { compress as woff2Compress } from 'wawoff2';

function failOnApiCalls(page: Page) {
  const apiCalls: string[] = [];
  page.on('request', (req) => {
    if (new URL(req.url()).pathname.startsWith('/api')) apiCalls.push(req.url());
  });
  return apiCalls;
}

test.describe('Static (GitHub Pages) build', () => {
  test('library shows Google Fonts without local-only controls', async ({ page }) => {
    const apiCalls = failOnApiCalls(page);
    await page.goto('/');
    await expect(page.locator('[data-testid="grid-card"]').first()).toBeVisible();

    await expect(page.getByRole('button', { name: 'Scan Folder' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Clear Library' })).toHaveCount(0);
    await expect(page.locator('[data-testid="dedup-btn"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Local', exact: true })).toHaveCount(0);
    // The sidebar must be open, else the two absence checks below prove nothing.
    await expect(page.getByRole('radiogroup', { name: 'Tags source', exact: true })).toBeVisible();
    await expect(page.getByRole('radiogroup', { name: 'Source', exact: true })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Source', exact: true })).toHaveCount(0);
    expect(apiCalls).toEqual([]);
  });

  test('the UI fonts load from the app, not from Google Fonts', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (req) => { if (/fonts\.(googleapis|gstatic)\.com/.test(req.url())) external.push(req.url()); });
    await page.goto('/#/compare');
    const loaded = await page.evaluate(async () =>
      [await document.fonts.load('500 16px Geist'), await document.fonts.load('16px "Geist Mono"')].map((f) => f.length));
    expect(loaded).toEqual([1, 1]);
    expect(external).toEqual([]);
  });

  test('tile previews load font files from the CDN', async ({ page }) => {
    const fontResponse = page.waitForResponse((res) => res.url().startsWith('https://cdn.jsdelivr.net/gh/google/fonts@'));
    await page.goto('/');
    const res = await fontResponse;
    expect(res.status()).toBe(200);
  });

  test('a star persists after reload', async ({ page }) => {
    await page.goto('/');
    const star = () => page.locator('[data-testid="grid-card"]').first().getByRole('button', { name: /^Star / });
    await expect(star()).toHaveAttribute('aria-pressed', 'false');
    await star().click();
    await expect(star()).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await expect(star()).toHaveAttribute('aria-pressed', 'true');
  });

  test('analyze opens a font from the CDN in a hash route', async ({ page }) => {
    const apiCalls = failOnApiCalls(page);
    await page.goto('/');
    await page.locator('[data-testid="grid-card"]').first().click();
    await expect(page).toHaveURL(/#\/analyze\/[0-9a-f-]+$/);
    await expect(page.getByRole('button', { name: /Change font/ })).toBeVisible({ timeout: 30_000 });

    await page.reload();
    await expect(page.getByRole('button', { name: /Change font/ })).toBeVisible({ timeout: 30_000 });
    expect(apiCalls).toEqual([]);
  });

  test('analyze without a font offers an upload and samples that load from the app base', async ({ page }) => {
    const apiCalls = failOnApiCalls(page);
    await page.goto('/#/analyze');
    await expect(page.locator('input[type="file"]')).toHaveCount(1);
    await page.getByRole('button', { name: /Lato/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Lato' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('tab', { name: 'Glyphs' })).toHaveCount(0);
    expect(apiCalls).toEqual([]);
  });

  test('analyze loads an uploaded WOFF2 file', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const woff2 = Buffer.from(await woff2Compress(readFileSync('test/fixtures/Akshar-VF.ttf')));
    await page.goto('/#/analyze');
    await page.locator('input[type="file"]').setInputFiles({ name: 'Akshar.woff2', mimeType: 'font/woff2', buffer: woff2 });
    await expect(page.getByRole('heading', { level: 1, name: 'Akshar Light' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('the worker of the Axes tab runs', async ({ page }) => {
    const apiCalls = failOnApiCalls(page);
    await page.goto('/#/analyze');
    await page.locator('input[type="file"]').setInputFiles('test/fixtures/Akshar-VF.ttf');
    await page.getByRole('tab', { name: 'Axes' }).click({ timeout: 30_000 });
    const view = page.getByTestId('axes-view');
    await expect(view).toHaveAttribute('aria-busy', 'false', { timeout: 40_000 });
    await expect(view.getByRole('alert')).toHaveCount(0);
    await expect(view.getByRole('img').first().locator('circle')).toHaveCount(11);
    expect(apiCalls).toEqual([]);
  });

  test('compare shows two weights of a variable font from the tray', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: 'Variable' }).check({ force: true });
    const card = page.locator('[data-testid="grid-card"]').first();
    await card.hover();
    // Wait until the hover panel does not move. A click on a button that moves makes Playwright scroll the tile
    // away from the pointer. Then the panel closes and gets no more clicks.
    await expect(card.locator('.tile-panel')).toHaveCSS('transform', 'none');
    await card.getByRole('button', { name: /^Add .* to compare$/ }).click();
    const menu = page.getByRole('dialog', { name: 'Add styles to compare' });
    const boxes = menu.locator('input[type="checkbox"]');
    await boxes.first().check();
    await boxes.last().check();
    await page.keyboard.press('Escape');
    await page.getByRole('region', { name: 'Compare tray' }).getByRole('button', { name: 'Compare 2' }).click();
    await expect(page).toHaveURL(/#\/compare\?ids=[^,]+@wght:\d+,[^,]+@wght:\d+$/);
    await expect(page.getByRole('heading', { name: 'Comparing 2 fonts' })).toBeVisible();
    await expect(page.locator('svg.stage text')).toHaveCount(2 + 5, { timeout: 30_000 });
    // An edit of the list goes to the hash route.
    await page.getByRole('button', { name: /^Duplicate / }).first().click();
    await expect(page).toHaveURL(/#\/compare\?ids=[^,]+@[^,]+,[^,]+@[^,]+,[^,]+@[^,]+$/);
    await expect(page.locator('svg.stage text')).toHaveCount(3 + 5);
  });
});
