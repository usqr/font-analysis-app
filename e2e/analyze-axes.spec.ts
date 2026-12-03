import { test, expect, type Page } from '@playwright/test';

interface DbFont { id: string; familyName: string }

async function openFont(page: Page, family: string) {
  const res = await page.request.get('/api/database');
  const { fonts } = await res.json() as { fonts: DbFont[] };
  const font = fonts.find((f) => f.familyName.startsWith(family));
  expect(font, `the database has ${family}`).toBeDefined();
  await page.goto(`/analyze/${font!.id}`);
  await expect(slider(page)).toBeVisible({ timeout: 20_000 });
}

const slider = (page: Page) => page.getByRole('slider', { name: 'Weight (wght)', exact: true });
const field = (page: Page) => page.getByRole('textbox', { name: 'Weight (wght) value' });
const instance = (page: Page) => page.getByRole('combobox', { name: 'Named instance' });
const selected = (page: Page) => instance(page).locator('option:checked');
const reset = (page: Page) => page.getByRole('button', { name: 'Reset Weight', exact: true });

const shownAxes = (page: Page) => page.evaluate(() => (window as unknown as { __FA_AXES__?: string }).__FA_AXES__);

// Akshar has wght 300-700 (default 300) and CTRS 0-100 (default 0).
test.describe('Axis controls of Akshar', () => {
  test.beforeEach(async ({ page }) => { await openFont(page, 'Akshar'); });

  test('the number field commits on Enter, clamps, and restores a bad text', async ({ page }) => {
    await expect(selected(page)).toHaveText('Light');

    await field(page).fill('640');
    await field(page).press('Enter');
    await expect(slider(page)).toHaveValue('640');
    await expect(selected(page)).toHaveText('Custom');
    await expect.poll(() => shownAxes(page)).toBe('wght=640,CTRS=0');

    await field(page).fill('9000');
    await field(page).press('Enter');
    await expect(slider(page)).toHaveValue('700');
    await expect(field(page)).toHaveValue('700');
    await expect(selected(page)).toHaveText('Bold');

    await field(page).fill('x');
    await field(page).press('Enter');
    await expect(field(page)).toHaveValue('700');
    await expect(slider(page)).toHaveValue('700');
  });

  test('the number field commits on blur', async ({ page }) => {
    await field(page).fill('500');
    await expect(slider(page)).toHaveValue('300');
    await field(page).blur();
    await expect(slider(page)).toHaveValue('500');
  });

  test('a named instance sets the axes', async ({ page }) => {
    await slider(page).fill('640');
    await instance(page).selectOption('Light');
    await expect(slider(page)).toHaveValue('300');
    await instance(page).selectOption('Bold');
    await expect(slider(page)).toHaveValue('700');
    await expect.poll(() => shownAxes(page)).toBe('wght=700,CTRS=0');
  });

  test('the reset button of an axis is disabled at the default', async ({ page }) => {
    await expect(reset(page)).toBeDisabled();
    await slider(page).fill('640');
    await reset(page).click();
    await expect(slider(page)).toHaveValue('300');
    await expect(reset(page)).toBeDisabled();
  });

  test('the preview shows the text, the size and the axis values', async ({ page }) => {
    const text = page.locator('.axis-preview-text');
    await page.getByRole('slider', { name: 'CTRS' }).scrollIntoViewIfNeeded();
    await expect(text).toBeVisible();
    await page.getByRole('textbox', { name: 'Preview text' }).fill('Hamburg');
    await page.getByRole('slider', { name: 'Preview size' }).fill('160');
    await slider(page).fill('640');
    await expect(text).toHaveText('Hamburg');
    await expect(text).toHaveCSS('font-size', '160px');
    await expect(text).toHaveCSS('font-variation-settings', /"wght" 640/);
    await expect(text).toHaveCSS('font-variation-settings', /"CTRS" 0/);
  });

  test('no note about replaced glyphs shows', async ({ page }) => {
    await expect(page.getByText('Some axis values replace glyphs')).toHaveCount(0);
  });
});

test('a font with feature variations shows the note', async ({ page }) => {
  await openFont(page, 'Fraunces');
  await expect(page.getByRole('note').filter({ hasText: 'replace glyphs' }))
    .toHaveText('Some axis values replace glyphs in this font. The measurements use the glyphs without replacement.');
});
