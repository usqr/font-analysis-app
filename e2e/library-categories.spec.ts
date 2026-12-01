import { test, expect, type Page } from '@playwright/test';

const tiles = (page: Page) => page.locator('[data-testid="grid-card"]');
const names = (page: Page) => page.locator('.tile-name').allTextContents();
const tree = (page: Page) => page.getByRole('list', { name: 'Category' });
const box = (page: Page, name: string) => tree(page).getByRole('checkbox', { name, exact: true });
const isMixed = (page: Page, name: string) => box(page, name).evaluate((el) => (el as HTMLInputElement).indeterminate);

test.describe('Library category tree', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(tiles(page).first()).toBeVisible({ timeout: 20000 });
    // The Roboto families cover sans, serif, slab and mono.
    await page.getByPlaceholder('Search families…').fill('Roboto');
    await expect.poll(() => names(page)).toContain('Roboto Mono');
  });

  test('Serif shows only the serif families, with the slab branch', async ({ page }) => {
    await box(page, 'Serif').check();
    await expect.poll(async () => (await names(page)).sort()).toEqual(['Roboto Serif', 'Roboto Slab']);
    await expect(page.getByRole('button', { name: 'Remove filter Serif' })).toBeVisible();
    await page.getByRole('button', { name: 'Serif subcategories' }).click();
    await expect(box(page, 'Serif › Slab')).toBeChecked();
  });

  test('Slab alone shows the slab families, and Serif is mixed', async ({ page }) => {
    await page.getByRole('button', { name: 'Serif subcategories' }).click();
    await box(page, 'Serif › Slab').check();
    await expect.poll(() => names(page)).toEqual(['Roboto Slab']);
    await expect(box(page, 'Serif')).not.toBeChecked();
    expect(await isMixed(page, 'Serif')).toBe(true);
    await expect(page.getByRole('button', { name: 'Remove filter Serif › Slab' })).toBeVisible();

    // A click on the mixed parent selects the whole branch.
    await box(page, 'Serif').check();
    expect(await isMixed(page, 'Serif')).toBe(false);
    await expect.poll(async () => (await names(page)).length).toBe(2);
  });

  test('unchecking a child of a checked parent makes the parent mixed', async ({ page }) => {
    await box(page, 'Serif').check();
    await page.getByRole('button', { name: 'Serif subcategories' }).click();
    await box(page, 'Serif › Slab').uncheck();
    expect(await isMixed(page, 'Serif')).toBe(true);
    // Roboto Serif has no leaf tag, so it matches only the whole Serif branch.
    await expect.poll(() => names(page)).toEqual([]);
  });

  test('the tile category matches the tree: Allura says Script and Script keeps it (M1)', async ({ page }) => {
    await page.getByPlaceholder('Search families…').fill('Allura');
    const tile = tiles(page).filter({ hasText: 'Allura' }).first();
    await expect(tile.locator('.tile-meta')).toContainText('Script');
    await box(page, 'Script').check();
    await expect.poll(() => names(page)).toContain('Allura');
  });

  test('Color shows the color fonts', async ({ page }) => {
    await page.getByPlaceholder('Search families…').fill('');
    await page.getByRole('list', { name: 'Usage' }).getByRole('checkbox', { name: 'Color', exact: true }).check();
    await expect.poll(() => names(page)).toContain('Nabla');
    const shown = await names(page);
    expect(shown.length).toBeLessThan(40);
    expect(shown).not.toContain('Roboto');
  });

  test('a stored flat "slab" key restores as Serif › Slab', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('fa:filters', JSON.stringify({ cats: ['slab'] })));
    await page.reload();
    await expect(page.getByRole('button', { name: 'Remove filter Serif › Slab' })).toBeVisible({ timeout: 20000 });
    await expect(box(page, 'Serif › Slab')).toBeChecked();
    expect(await isMixed(page, 'Serif')).toBe(true);
  });
});

test('the Analyze header shows the tile category: Allura is Script', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByPlaceholder('Search families…').fill('Allura');
  const tile = tiles(page).filter({ hasText: 'Allura' }).first();
  await expect(tile.locator('.tile-meta')).toContainText('Script', { timeout: 20000 });
  await tile.locator('.tile-open').click();
  await expect(page.getByTestId('analyze-category-badge')).toHaveText('Script', { timeout: 20000 });
});
