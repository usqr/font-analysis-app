// T-040: Analyze shows an error, and ways to go on, when a library font does not load.
import { test, expect, type Page } from '@playwright/test';

// Font files come from jsDelivr, or from raw.githubusercontent.com when they are over 20 MB.
const CDN = /^https:\/\/(cdn\.jsdelivr\.net\/gh\/google\/fonts@|raw\.githubusercontent\.com\/google\/fonts\/)/;
const errorHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'This font did not load' });

async function firstFontUrl(page: Page): Promise<string> {
  await page.goto('/');
  await page.locator('[data-testid="grid-card"]').first().click();
  await expect(page.getByRole('button', { name: /Change font/ })).toBeVisible({ timeout: 30_000 });
  return page.url();
}

test.describe('Analyze load errors (static build)', () => {
  test('a damaged font file shows the error, and Try again loads the font', async ({ page }) => {
    const url = await firstFontUrl(page);
    await page.route(CDN, (route) => route.fulfill({ status: 200, body: Buffer.from('damaged') }));
    await page.goto('about:blank');
    await page.goto(url);
    await expect(errorHeading(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('alert')).not.toBeEmpty();
    await expect(page.getByRole('button', { name: /Change font/ })).toHaveCount(0);
    await expect(errorHeading(page)).toBeFocused();

    await page.unroute(CDN);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('button', { name: /Change font/ })).toBeVisible({ timeout: 30_000 });
    await expect(errorHeading(page)).toHaveCount(0);
    // The app remembers the font again after the retry.
    await page.goto('about:blank');
    await page.goto('/#/analyze');
    await expect(page).toHaveURL(url);
  });

  test('a failed download shows its status', async ({ page }) => {
    const url = await firstFontUrl(page);
    await page.route(CDN, (route) => route.fulfill({ status: 404, body: '' }));
    await page.goto('about:blank');
    await page.goto(url);
    await expect(page.getByRole('alert')).toHaveText('Could not download the font file: 404', { timeout: 30_000 });
  });

  test('an unknown font id shows the error, and the user can analyze another font', async ({ page }) => {
    await page.goto('/#/analyze/00000000-0000-0000-0000-000000000000');
    await expect(errorHeading(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('alert')).toHaveText('Font not found');
    await page.getByRole('button', { name: 'Analyze another font' }).click();
    await expect(page).toHaveURL(/#\/analyze$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Analyze a Font' })).toBeVisible();
  });

  test('Open the Library goes to the Library', async ({ page }) => {
    await page.goto('/#/analyze/00000000-0000-0000-0000-000000000000');
    await page.getByRole('link', { name: 'Open the Library' }).click();
    await expect(page.locator('[data-testid="grid-card"]').first()).toBeVisible();
  });
});
