// Regression test: the top bar must not make narrow pages scroll sideways.
import { test, expect } from '@playwright/test';

const ROUTES = ['/', '/analyze', '/compare', '/design-system'];

for (const width of [320, 375]) {
  test.describe(`top bar at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const route of ROUTES) {
      test(`${route} does not overflow`, async ({ page }) => {
        await page.goto(route);
        await page.locator('.topnav').waitFor();
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth).toBeLessThanOrEqual(width);
      });
    }

    test('the focus ring of a tab is not clipped', async ({ page }) => {
      await page.goto('/compare');
      const tab = page.locator('.tabs a', { hasText: 'Library' });
      await tab.focus();
      const offset = await tab.evaluate((el) => getComputedStyle(el).outlineOffset);
      expect(parseFloat(offset)).toBeLessThanOrEqual(-2);
    });
  });
}
