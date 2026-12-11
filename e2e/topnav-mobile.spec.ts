// Regression test: the top bar must not make narrow pages scroll sideways.
import { test, expect } from '@playwright/test';

const ROUTES = ['/', '/analyze', '/compare', '/design-system'];

// 320 and 375: phones. 601: the old breakpoint. 760: the new breakpoint. 761: the one-row bar.
for (const width of [320, 375, 601, 760, 761]) {
  test.describe(`top bar at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const route of ROUTES) {
      test(`${route}: the page and the top bar do not overflow`, async ({ page }) => {
        await page.goto(route);
        const nav = page.locator('.topnav');
        await nav.waitFor();
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth).toBeLessThanOrEqual(width);
        const box = await nav.boundingBox();
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      });
    }

    test('the bar has two rows, and the outbound links share the tab row', async ({ page }) => {
      test.skip(width > 760, 'the bar has one row above the breakpoint');
      await page.goto('/compare');
      const top = (sel: string) => page.locator(sel).evaluate((el) => Math.round(el.getBoundingClientRect().top));
      const [brand, theme, tabs, feedback, repo] = await Promise.all(
        ['.brand-link', '.theme-switch', '.tabs', '.feedback-link', '.repo-link'].map(top));
      expect(theme).toBeLessThan(tabs);
      expect(Math.abs(brand - theme)).toBeLessThan(10);
      expect(Math.abs(feedback - tabs)).toBeLessThan(10);
      expect(Math.abs(repo - tabs)).toBeLessThan(10);
    });

    test('draws the tab focus ring inside the tab row', async ({ page }) => {
      // From 761px the tab row does not clip, so the ring can be outside the tab.
      test.skip(width > 760, 'the tab row clips only below the breakpoint');
      await page.goto('/compare');
      const tab = page.locator('.tabs a', { hasText: 'Library' });
      // Use the keyboard, so that :focus-visible applies.
      for (let i = 0; i < 10 && !(await tab.evaluate((el) => el === document.activeElement)); i++) {
        await page.keyboard.press('Tab');
      }
      await expect(tab).toBeFocused();
      const fits = await tab.evaluate((el) => {
        const style = getComputedStyle(el);
        const ring = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
        const r = el.getBoundingClientRect();
        const row = el.parentElement!.getBoundingClientRect();
        return {
          top: r.top - ring >= row.top,
          bottom: r.bottom + ring <= row.bottom,
        };
      });
      expect(fits).toEqual({ top: true, bottom: true });
    });
  });
}
