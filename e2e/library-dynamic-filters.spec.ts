import { test, expect, type Page } from '@playwright/test';

const tiles = '[data-testid="grid-card"]';

/** The histogram block of one metric. */
const hist = (page: Page, label: string) =>
  page.locator('.hist').filter({ has: page.locator('.hist-label', { hasText: new RegExp(`^${label}$`) }) });

/** The scale-end labels and the histogram path of one metric. */
async function state(page: Page, label: string) {
  const h = hist(page, label);
  return {
    ends: (await h.locator('.hist-scale span').allTextContents()).join(' '),
    d: await h.locator('path.hist-bg').getAttribute('d'),
  };
}

const scriptChip = (page: Page) => page.getByRole('checkbox', { name: 'Script', exact: true });

test.describe('Library dynamic filters', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.locator(tiles).first()).toBeVisible({ timeout: 20000 });
    await expect(page.locator('details.adv')).toHaveJSProperty('open', true);
    await expect(hist(page, 'Contrast').locator('.hist-scale')).toBeVisible({ timeout: 30000 });
    await expect(hist(page, 'Weight').locator('.hist-scale')).toBeVisible();
  });

  test('the Script category changes the scale ends and the histogram, and clearing it restores them', async ({ page }) => {
    const contrast = await state(page, 'Contrast');
    const weight = await state(page, 'Weight');

    await scriptChip(page).check();
    await expect.poll(async () => (await state(page, 'Contrast')).ends).not.toBe(contrast.ends);
    await expect.poll(async () => (await state(page, 'Weight')).ends).not.toBe(weight.ends);
    expect((await state(page, 'Contrast')).d).not.toBe(contrast.d);
    expect((await state(page, 'Weight')).d).not.toBe(weight.d);

    await scriptChip(page).uncheck();
    await expect.poll(() => state(page, 'Contrast')).toEqual(contrast);
    await expect.poll(() => state(page, 'Weight')).toEqual(weight);
  });

  test('a range set before a narrowing filter survives when that filter is cleared', async ({ page }) => {
    const max = hist(page, 'Weight').getByRole('slider', { name: 'Weight maximum' });
    await max.focus();
    for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowLeft');
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('fa:filters') ?? '{}').ranges?.weight as number[] | undefined);
    await expect.poll(stored).toBeTruthy();
    const range = await stored();
    const shown = await hist(page, 'Weight').locator('.hist-val').textContent();

    const before = (await state(page, 'Weight')).ends;
    await scriptChip(page).check();
    await expect.poll(async () => (await state(page, 'Weight')).ends).not.toBe(before);
    await scriptChip(page).uncheck();

    expect(await stored()).toEqual(range);
    await expect(hist(page, 'Weight').locator('.hist-val')).toHaveText(shown!);
  });
});
