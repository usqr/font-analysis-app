import { test, expect, type Page } from '@playwright/test';

const tiles = '[data-testid="grid-card"]';

/** Adds the first style of tile `i` to the tray. A family with several styles opens a menu first. */
async function addToTray(page: Page, i: number) {
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('fa:compare') ?? '[]').length as number);
  const tile = page.locator(tiles).nth(i);
  // The panel hangs below the tile. Put it in view, so that the click does not scroll.
  await tile.locator('.tile-panel').scrollIntoViewIfNeeded();
  await tile.hover();
  // Wait until the hover panel does not move. A click on a button that moves makes Playwright scroll the tile
  // away from the pointer. Then the panel closes and gets no more clicks.
  await expect(tile.locator('.tile-panel')).toHaveCSS('transform', 'none');
  await tile.locator('button.cmp-btn').click();
  const menu = page.getByRole('dialog');
  const opened = await menu.waitFor({ timeout: 1000 }).then(() => true, () => false);
  if (opened) {
    await menu.locator('input[type="checkbox"]').first().check();
    await page.keyboard.press('Escape');
  }
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('fa:compare') ?? '[]').length)).toBe(before + 1);
}

test.describe('Library state', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.locator(tiles).first()).toBeVisible({ timeout: 20000 });
  });

  test('the local app shows the source filter as the first filter group', async ({ page }) => {
    const first = page.locator('#lib-filters section.fgroup').first();
    await expect(first.locator('.group-title')).toHaveText('Source');
    const source = first.getByRole('radiogroup', { name: 'Source', exact: true });
    await expect(source.locator('label')).toHaveText(['All', 'Local', 'Google']);
  });

  test('the advanced filters are open, and Clear filters resets the stored filters', async ({ page }) => {
    await expect(page.locator('details.adv')).toHaveJSProperty('open', true);
    const clear = page.getByRole('button', { name: 'Clear filters' });
    await expect(clear).toBeDisabled();

    await page.getByPlaceholder('Search families…').fill('Roboto');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('fa:filters'))).toContain('Roboto');
    await page.reload();
    await expect(page.getByPlaceholder('Search families…')).toHaveValue('Roboto');

    await clear.click();
    await expect(page.getByPlaceholder('Search families…')).toHaveValue('');
    await expect(clear).toBeDisabled();
  });

  test('the Compare tab shows the tray, and the URL ids win', async ({ page }) => {
    await addToTray(page, 0);
    await addToTray(page, 1);
    await expect(page.locator('.dock')).toContainText('2 to compare');

    await page.getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page.locator('.page-title')).toHaveText('Comparing 2 fonts', { timeout: 20000 });

    const ids = await page.evaluate(() => (JSON.parse(localStorage.getItem('fa:compare')!) as { key: string }[])[0].key);
    await page.goto(`/compare?ids=${ids}`);
    await expect(page.locator('.page-title')).toHaveText('Comparing 1 font', { timeout: 20000 });
    // Clear on a URL selection keeps the tray.
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(page.locator('.page-title')).toHaveText('Comparing 2 fonts', { timeout: 20000 });
  });

  test('a stored entry of a deleted font does not hide the others', async ({ page }) => {
    await addToTray(page, 0);
    await page.evaluate(() => {
      const list = JSON.parse(localStorage.getItem('fa:compare')!) as unknown[];
      list.push({ key: 'gone', fontId: 'gone', family: 'Gone', label: 'Gone' });
      localStorage.setItem('fa:compare', JSON.stringify(list));
    });
    await page.goto('/compare');
    await expect(page.locator('.page-error')).toContainText('1 of 2 fonts did not load', { timeout: 20000 });
    await expect(page.locator('.canvas-cap .lg')).toHaveCount(1);

    // The Library removes the unknown entry from the tray.
    await page.goto('/');
    await expect(page.locator('.dock')).toContainText('1 to compare', { timeout: 20000 });
  });
});
