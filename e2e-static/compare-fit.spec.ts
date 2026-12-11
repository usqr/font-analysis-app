// The sample text fits the width of the Compare stage (regression: the text went past the right edge).
import { test, expect, type Page } from '@playwright/test';

const stageTexts = (page: Page) => page.locator('svg.stage text:not(.g-label)');

/** The right edge of the widest sample text, and the right edges of the stage and the canvas. */
async function edges(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const texts = await stageTexts(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
  const stage = await page.locator('svg.stage').evaluate((el) => el.getBoundingClientRect().right);
  const canvas = await page.locator('section.canvas').evaluate((el) => ({
    right: el.getBoundingClientRect().right,
    overflow: el.scrollWidth - el.clientWidth,
  }));
  return { count: texts.length, text: Math.max(...texts), stage, canvas };
}

/** The text is inside the stage. With `inCanvas`, the stage is also inside the canvas, and the canvas does not scroll. */
async function expectInside(page: Page, inCanvas: boolean) {
  await expect.poll(async () => {
    const e = await edges(page);
    if (e.count === 0 || e.text > e.stage) return false;
    return !inCanvas || (e.stage <= e.canvas.right && e.canvas.overflow <= 0);
  }, { timeout: 15_000 }).toBe(true);
}

async function openInterRoboto(page: Page) {
  await page.goto('/');
  await page.getByRole('region', { name: 'Measure every letter.' }).getByRole('link', { name: 'Compare Inter and Roboto' }).click();
  await expect(stageTexts(page)).toHaveCount(2, { timeout: 30_000 });
  await expect(page.locator('#cmp-size')).toHaveValue('120');
}

test.describe('Compare text fit (static build)', () => {
  test('at 1440 px, Inter and Roboto at 120px stay inside the canvas, in Overlay and Stacked', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openInterRoboto(page);

    await expectInside(page, true);
    await expect(page.locator('svg.stage')).toHaveAccessibleName(/at \d+px \(fitted from 120px\) in /);

    await page.getByRole('radio', { name: 'Stacked' }).check();
    await expectInside(page, true);
    // Stacked has no label gutter at the left, so the text can fit without a smaller size.
    await expect(page.locator('svg.stage')).toHaveAccessibleName(/^“Hamburgefonstiv” at \d+px( \(fitted from 120px\))?, one line for each font: Inter Regular, Roboto Regular$/);
  });

  test('at 375 px, the fit stops at 24px and the canvas scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await openInterRoboto(page);

    await expect(page.locator('svg.stage')).toHaveAccessibleName(/at 24px \(fitted from 120px\) in /);
    await expectInside(page, false);
    expect((await edges(page)).canvas.overflow).toBeGreaterThan(0);
    const sizes = await stageTexts(page).evaluateAll((els) => els.map((el) => parseFloat((el as SVGTextElement).style.fontSize)));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(23.5);
  });
});
