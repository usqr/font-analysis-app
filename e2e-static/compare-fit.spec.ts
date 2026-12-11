// The sample text fits the width of the Compare stage (regression: the text went past the right edge).
import { test, expect, type Page } from '@playwright/test';

const stageTexts = (page: Page) => page.locator('svg.stage text:not(.g-label)');

/** The right edge of each sample text, and the right edges of the stage and the canvas. */
async function edges(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const texts = await stageTexts(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
  const stage = await page.locator('svg.stage').evaluate((el) => el.getBoundingClientRect().right);
  const canvas = await page.locator('section.canvas').evaluate((el) => ({
    right: el.getBoundingClientRect().right,
    overflow: el.scrollWidth - el.clientWidth,
  }));
  return { text: Math.max(...texts), stage, canvas };
}

async function expectFit(page: Page) {
  await expect.poll(async () => {
    const e = await edges(page);
    return e.text <= e.stage && e.stage <= e.canvas.right && e.canvas.overflow <= 0;
  }, { timeout: 15_000 }).toBe(true);
}

test.describe('Compare text fit (static build)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('Inter and Roboto at 120px stay inside the stage, in Overlay and Stacked', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('region', { name: 'Measure every letter.' }).getByRole('link', { name: 'Compare Inter and Roboto' }).click();
    await expect(stageTexts(page)).toHaveCount(2, { timeout: 30_000 });
    await expect(page.locator('#cmp-size')).toHaveValue('120');

    await expectFit(page);
    await expect(page.locator('svg.stage')).toHaveAccessibleName(/at \d+px \(fitted from 120px\) in /);

    await page.getByRole('radio', { name: 'Stacked' }).check();
    await expectFit(page);
  });
});
