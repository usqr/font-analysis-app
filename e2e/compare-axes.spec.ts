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

const addButton = (page: Page) => page.getByRole('button', { name: 'Add to Compare' });
const inButton = (page: Page) => page.getByRole('button', { name: 'In Compare' });
const tray = (page: Page) => page.evaluate(() =>
  (JSON.parse(localStorage.getItem('fa:compare') ?? '[]') as { key: string; family: string; label: string }[])
    .map(({ key, family, label }) => ({ key, family, label })));

async function setWeight(page: Page, value: string) {
  const field = page.getByRole('textbox', { name: 'Weight (wght) value' });
  await field.fill(value);
  await field.press('Enter');
}

test.describe('Add to Compare from Analyze', () => {
  test('two versions of one font go to Compare', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/analyze/${id}`);
    await setWeight(page, '640');
    await addButton(page).click();
    await expect(inButton(page)).toBeDisabled();
    await expect(inButton(page)).toBeFocused();

    await setWeight(page, '500');
    await addButton(page).click();
    await expect(inButton(page)).toBeVisible();
    // A version that is in the tray already does not go in again.
    await setWeight(page, '640');
    await expect(inButton(page)).toBeDisabled();
    await inButton(page).press('Enter');
    expect(await tray(page)).toEqual([
      { key: `${id}@wght:640`, family: 'Akshar', label: 'Akshar wght 640' },
      { key: `${id}@wght:500`, family: 'Akshar', label: 'Akshar wght 500' },
    ]);

    await page.getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page.locator('.page-title')).toHaveText('Comparing 2 fonts', { timeout: 20000 });
    // The title shows the count before the fonts load.
    await expect(stageTexts(page)).toHaveCount(2, { timeout: 20000 });
    const settings = await stageTexts(page).evaluateAll((els) => els.map((el) => (el as SVGTextElement).style.fontVariationSettings));
    expect(settings).toHaveLength(2);
    expect(settings[0]).toMatch(/["']wght["'] 640\b/);
    expect(settings[1]).toMatch(/["']wght["'] 500\b/);
  });

  test('a full tray disables the button and shows the reason', async ({ page }) => {
    const id = await aksharId(page);
    const entries = [310, 320, 330, 340, 350].map((wght) => ({ fontId: id, axes: { wght }, family: 'Akshar', label: `Akshar wght ${wght}` }));
    await page.addInitScript((json) => localStorage.setItem('fa:compare', json), JSON.stringify(entries));
    await page.goto(`/analyze/${id}`);
    await expect(addButton(page)).toBeDisabled({ timeout: 20000 });
    await expect(addButton(page)).toHaveAccessibleDescription('Compare has 5 styles, which is the maximum.');
    await expect(page.getByText('Compare has 5 styles, which is the maximum.')).toBeVisible();
    await addButton(page).press('Enter');
    expect(await tray(page)).toHaveLength(5);

    await setWeight(page, '320');
    await expect(inButton(page)).toBeDisabled();
    await expect(page.getByText('which is the maximum')).toHaveCount(0);
  });

  test('an uploaded font has no button', async ({ page }) => {
    await page.goto('/analyze');
    await page.locator('input[type="file"]').first().setInputFiles('test/fixtures/Akshar-VF.ttf');
    await expect(page.locator('.font-name')).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole('button', { name: 'Export JSON' })).toBeVisible();
    await expect(addButton(page)).toHaveCount(0);
  });
});

/** The cells of one row of the metrics table. */
const cells = (page: Page, name: string) =>
  page.locator('.mtable tbody tr').filter({ has: page.getByRole('rowheader', { name, exact: true }) }).locator('td');
const baseline = (page: Page) => page.getByRole('combobox', { name: 'Baseline' });

test.describe('Compare metrics', () => {
  test('the ratio rows get their values, and a baseline shows the differences', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=${id}@700,${id}@wght:300`);
    await expect(baseline(page)).toHaveValue('', { timeout: 20000 });
    await expect(baseline(page).locator('option')).toHaveText(['None', 'Akshar Bold', 'Akshar Light']);
    for (const name of ['Contrast', 'Weight', 'o-width', 'Spacing']) {
      await expect(cells(page, name)).toHaveText([/^\d+\.\d+$/, /^\d+\.\d+$/]);
    }
    await expect(page.locator('.mtable .diff')).toHaveCount(0);

    await baseline(page).selectOption({ label: 'Akshar Light' });
    await expect(xHeights(page)).toHaveText(['520 +20', '500']);
    await expect(cells(page, 'Weight')).toHaveText([/^\d\.\d{3} \+\d\.\d{3}$/, /^\d\.\d{3}$/]);
    await baseline(page).selectOption({ label: 'None' });
    await expect(xHeights(page)).toHaveText(['520', '500']);
  });

  test('a font without a contrast value shows a dash and no difference', async ({ page }) => {
    const id = await aksharId(page);
    const res = await page.request.get('/api/database');
    const { fonts } = await res.json() as { fonts: { id: string; familyName: string }[] };
    const shade = fonts.find((f) => f.familyName === 'Bungee Shade');
    expect(shade, 'the database has Bungee Shade').toBeDefined();
    await page.goto(`/compare?ids=${id}@700,${shade!.id}`);
    await expect(cells(page, 'Contrast')).toHaveText([/^\d+\.\d+$/, '–'], { timeout: 20000 });
    await baseline(page).selectOption({ label: 'Akshar Bold' });
    await expect(cells(page, 'Contrast')).toHaveText([/^\d+\.\d+$/, '–']);
    await expect(cells(page, 'Weight').nth(1).locator('.diff')).toHaveCount(1);
  });
});
