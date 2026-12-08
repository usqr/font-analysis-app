import { test, expect, type Page } from '@playwright/test';

/** The id of the variable Akshar file (wght 300–700, CTRS 0–100). */
async function aksharId(page: Page): Promise<string> {
  const res = await page.request.get('/api/database');
  const { fonts } = await res.json() as { fonts: { id: string; familyName: string }[] };
  const akshar = fonts.find((f) => f.familyName.startsWith('Akshar'));
  expect(akshar, 'the database has Akshar').toBeDefined();
  return akshar!.id;
}

const xHeights = (page: Page) =>
  page.locator('.mtable tbody tr').filter({ has: page.getByRole('rowheader', { name: 'x-height', exact: true }) }).locator('td');

const stageTexts = (page: Page) => page.locator('svg.stage text:not(.g-label)');

test.describe('Compare axes', () => {
  test('two versions of one font keep their own metrics and axis values', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=${id}@700,${id}@wght:300`);

    await expect(page.locator('.page-title')).toHaveText('Comparing 2 fonts', { timeout: 20000 });
    await expect(xHeights(page)).toHaveText(['520', '500']);

    const texts = stageTexts(page);
    await expect(texts).toHaveCount(2);
    const settings = await texts.evaluateAll((els) => els.map((el) => (el as SVGTextElement).style.fontVariationSettings));
    for (const [i, wght] of [700, 300].entries()) {
      expect(settings[i]).toMatch(new RegExp(`["']wght["'] ${wght}\\b`));
      expect(settings[i]).toMatch(/["']CTRS["'] 0\b/);
    }
  });

  test('two versions that are equal after the load show one time', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=${id}@9000,${id}@700`);

    await expect(page.locator('.page-title')).toHaveText('Comparing 1 font', { timeout: 20000 });
    await expect(stageTexts(page)).toHaveCount(1);
    await expect(xHeights(page)).toHaveText(['520']);
  });

  test('a file loads one time for two versions, and again after a failed load', async ({ page }) => {
    const id = await aksharId(page);
    let requests = 0;
    let fail = true;
    await page.route(`**/api/fonts/${id}/data`, (route) => {
      requests++;
      return fail ? route.abort() : route.continue();
    });
    await page.goto(`/compare?ids=${id}@700,${id}@wght:300`);
    await expect(page.locator('[role="alert"]')).toContainText('2 of 2 fonts did not load', { timeout: 20000 });

    // A visit to the Library and back, without a page reload, so the cache stays.
    fail = false;
    requests = 0;
    await page.getByRole('link', { name: 'Library', exact: true }).click();
    await expect(page).not.toHaveURL(/compare/);
    // The URL changes before React renders the Library. If the test goes back earlier, Compare stays mounted and does not load again.
    await expect(page.locator('.compare-page')).toHaveCount(0);
    await page.goBack();
    await expect(page.locator('.page-title')).toHaveText('Comparing 2 fonts', { timeout: 20000 });
    await expect(xHeights(page)).toHaveText(['520', '500']);
    expect(requests).toBe(1);
  });

  test('a font that does not load does not change the color of the next font', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=missing-font,${id}@700`);

    await expect(page.locator('[role="alert"]')).toContainText('1 of 2 fonts did not load', { timeout: 20000 });
    await expect(stageTexts(page)).toHaveCount(1);
    expect(await stageTexts(page).evaluate((el) => (el as SVGTextElement).style.fill)).toBe('var(--font-2)');
  });

  test('a damaged URL shows the font and no error', async ({ page }) => {
    const id = await aksharId(page);
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await page.goto(`/compare?ids=${id}@wght:abc;;:5`);

    await expect(page.locator('.canvas-cap .lg')).toHaveCount(1, { timeout: 20000 });
    await expect(page.locator('.page-title')).toHaveText('Comparing 1 font');
    await expect(stageTexts(page)).toHaveCount(1);
    await expect(xHeights(page)).toHaveText(['500']);
    await expect(page.locator('[role="alert"]')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
});
