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
    await page.goto(`/compare?ids=${id}@300,${id}@wght:700`);

    await expect(page.locator('.page-title')).toHaveText('Comparing 2 fonts', { timeout: 20000 });
    await expect(xHeights(page)).toHaveText(['500', '520']);

    const texts = stageTexts(page);
    await expect(texts).toHaveCount(2);
    const settings = await texts.evaluateAll((els) => els.map((el) => (el as SVGTextElement).style.fontVariationSettings));
    for (const [i, wght] of [300, 700].entries()) {
      expect(settings[i]).toMatch(new RegExp(`["']wght["'] ${wght}\\b`));
      expect(settings[i]).toMatch(/["']CTRS["'] 0\b/);
    }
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
