import { test, expect, type Page } from '@playwright/test';

interface DbFont { id: string; familyName: string }

async function openFont(page: Page, family: string, query = '') {
  const res = await page.request.get('/api/database');
  const { fonts } = await res.json() as { fonts: DbFont[] };
  const font = fonts.find((f) => f.familyName.startsWith(family));
  expect(font, `the database has ${family}`).toBeDefined();
  await page.goto(`/analyze/${font!.id}${query}`);
  await expect(slider(page)).toBeVisible({ timeout: 20_000 });
}

const slider = (page: Page) => page.getByRole('slider', { name: 'Weight (wght)', exact: true });
const field = (page: Page) => page.getByRole('textbox', { name: 'Weight (wght) value' });
const instance = (page: Page) => page.getByRole('combobox', { name: 'Named instance' });
const selected = (page: Page) => instance(page).locator('option:checked');
const reset = (page: Page) => page.getByRole('button', { name: 'Reset Weight', exact: true });

const axesOf = (page: Page) => new URL(page.url()).searchParams.get('axes');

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

test.describe('Axis values in the URL', () => {
  test('the URL sets the axes', async ({ page }) => {
    await openFont(page, 'Akshar', '?axes=wght:640');
    await expect(slider(page)).toHaveValue('640');
    await expect.poll(() => shownAxes(page)).toBe('wght=640,CTRS=0');
  });

  test('a reload keeps the values', async ({ page }) => {
    await openFont(page, 'Akshar');
    expect(axesOf(page)).toBeNull();
    await slider(page).fill('520');
    await page.getByRole('slider', { name: 'CTRS' }).fill('50');
    await expect.poll(() => axesOf(page)).toBe('CTRS:50;wght:520');
    await page.reload();
    await expect(slider(page)).toHaveValue('520', { timeout: 20_000 });
    await expect(page.getByRole('slider', { name: 'CTRS' })).toHaveValue('50');
  });

  test('a change replaces the history entry', async ({ page }) => {
    await openFont(page, 'Akshar');
    const before = await page.evaluate(() => history.length);
    await slider(page).fill('520');
    await expect.poll(() => axesOf(page)).toBe('wght:520');
    expect(await page.evaluate(() => history.length)).toBe(before);
  });

  test('a reset of all axes removes the parameter', async ({ page }) => {
    await openFont(page, 'Akshar', '?axes=wght:640');
    await expect(slider(page)).toHaveValue('640');
    await page.getByRole('button', { name: 'Reset axes' }).click();
    await expect.poll(() => axesOf(page)).toBeNull();
    await expect(slider(page)).toHaveValue('300');
  });

  test('a different font of the family opens at its default', async ({ page }) => {
    await openFont(page, 'Open Sans', '?axes=wght:640');
    await expect(slider(page)).toHaveValue('640');
    const url = new URL(page.url()).pathname;
    await page.getByTestId('family-style-toggle').getByRole('button', { name: 'Upright' }).click();
    await expect.poll(() => new URL(page.url()).pathname).not.toBe(url);
    await expect(slider(page)).toHaveValue('400', { timeout: 20_000 });
    // Longer than the wait before a URL write.
    await page.waitForTimeout(400);
    expect(axesOf(page)).toBeNull();
    await expect(slider(page)).toHaveValue('400');
  });

  test('Back opens the first font at the values of its URL', async ({ page }) => {
    await openFont(page, 'Open Sans', '?axes=wght:640');
    await page.getByTestId('family-style-toggle').getByRole('button', { name: 'Upright' }).click();
    await expect(slider(page)).toHaveValue('400', { timeout: 20_000 });
    await page.goBack();
    await expect(slider(page)).toHaveValue('640', { timeout: 20_000 });
    expect(axesOf(page)).toBe('wght:640');
  });

  test('a font that does not load leaves the URL without axes', async ({ page }) => {
    await openFont(page, 'Open Sans', '?axes=wght:640');
    await page.route('**/api/fonts/**', (r) => r.abort());
    const url = new URL(page.url()).pathname;
    await page.getByTestId('family-style-toggle').getByRole('button', { name: 'Upright' }).click();
    await expect.poll(() => new URL(page.url()).pathname).not.toBe(url);
    await expect(slider(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(axesOf(page)).toBeNull();
  });

  test('the axes of a link to the same font replace the values', async ({ page }) => {
    await openFont(page, 'Akshar', '?axes=wght:640');
    await expect(slider(page)).toHaveValue('640');
    // A history entry without a page load, as a link in the hash routes of the static build makes.
    await page.evaluate(() => {
      history.pushState(null, '', '?axes=wght:400');
      dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    await expect(slider(page)).toHaveValue('400');
    await page.goBack();
    await expect(slider(page)).toHaveValue('640');
    expect(axesOf(page)).toBe('wght:640');
  });

  test('a damaged URL loads the valid parts', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openFont(page, 'Akshar', '?axes=wght:9000;CTRS:abc;;:5;XXXX:1');
    await expect(slider(page)).toHaveValue('700');
    await expect.poll(() => axesOf(page)).toBe('wght:700');
    expect(errors).toEqual([]);
  });
});
