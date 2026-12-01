import { test, expect, type Page } from '@playwright/test';

const tiles = (page: Page) => page.locator('[data-testid="grid-card"]');
const names = (page: Page) => page.locator('.tile-name').allTextContents();
const tree = (page: Page) => page.getByRole('list', { name: 'Category' });
const box = (page: Page, name: string) => tree(page).getByRole('checkbox', { name, exact: true });
const cross = (page: Page, name: string) => tree(page).getByRole('button', { name: `Exclude ${name}`, exact: true });
const search = (page: Page, text: string) => page.getByPlaceholder('Search families…').fill(text);

/** The names that the search shows with only `node` included. Then it clears the include. */
async function namesIn(page: Page, node: string): Promise<string[]> {
  await box(page, node).check();
  await expect.poll(async () => (await names(page)).length).toBeGreaterThan(0);
  const list = await names(page);
  await box(page, node).uncheck();
  return list;
}

test.describe('Library include / exclude', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(tiles(page).first()).toBeVisible({ timeout: 20000 });
  });

  test('Exclude Script hides the script families, and the "Not Script" chip clears it', async ({ page }) => {
    await search(page, 'Script');
    const scripts = await namesIn(page, 'Script');
    await expect.poll(async () => (await names(page)).length).toBeGreaterThan(scripts.length);

    await tree(page).getByText('Script', { exact: true }).hover();
    await cross(page, 'Script').click();
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'true');
    await expect(box(page, 'Script')).not.toBeChecked();
    await expect.poll(async () => (await names(page)).filter((n) => scripts.includes(n))).toEqual([]);
    expect((await names(page)).length).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Remove filter Not Script' }).click();
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => names(page)).toEqual(expect.arrayContaining(scripts));
  });

  test('Sans with Sans › Rounded excluded shows no rounded families', async ({ page }) => {
    await search(page, 'Round');
    await page.getByRole('button', { name: 'Sans subcategories' }).click();
    const rounded = await namesIn(page, 'Sans › Rounded');

    await box(page, 'Sans').check();
    await expect.poll(() => names(page)).toEqual(expect.arrayContaining(rounded));
    await cross(page, 'Sans › Rounded').click();
    await expect(page.getByRole('button', { name: 'Remove filter Not Sans › Rounded' })).toBeVisible();
    await expect.poll(async () => (await names(page)).filter((n) => rounded.includes(n))).toEqual([]);
  });

  test('children of an excluded node are not checked, and a click on one does not change its siblings', async ({ page }) => {
    await box(page, 'Serif').check();
    await page.getByRole('button', { name: 'Serif subcategories' }).click();
    // The X key on the focused ✕ excludes Slab.
    await cross(page, 'Serif › Slab').focus();
    await page.keyboard.press('x');
    await expect(page.getByRole('button', { name: 'Remove filter Not Serif › Slab' })).toBeVisible();
    // The checked parent shows as mixed, because a node under it is excluded.
    await expect(box(page, 'Serif')).toBeChecked();
    expect(await box(page, 'Serif').evaluate((el) => (el as HTMLInputElement).indeterminate)).toBe(true);
    await page.getByRole('button', { name: 'Slab subcategories' }).click();
    const slab = page.getByRole('group', { name: 'Slab subcategories' });
    const leaf = (name: string) => slab.getByRole('checkbox', { name: `Serif › Slab › ${name}`, exact: true });
    for (const n of ['Clarendon', 'Geometric', 'Humanist']) await expect(leaf(n)).not.toBeChecked();
    await expect(slab.locator('.facet-toggle.is-inh-out')).toHaveCount(3);
    await expect(leaf('Humanist')).toHaveAttribute('aria-description', 'Excluded by Serif › Slab');

    // An explicit include under the excluded node wins, and the siblings stay as they are.
    await leaf('Clarendon').check();
    await expect(page.getByRole('button', { name: 'Remove filter Serif › Slab › Clarendon' })).toBeVisible();
    await expect(leaf('Geometric')).not.toBeChecked();
    await leaf('Clarendon').uncheck();
    for (const n of ['Clarendon', 'Geometric', 'Humanist']) await expect(leaf(n)).not.toBeChecked();
    const chips = await page.locator('.active-bar .fchip').allTextContents();
    expect(chips.map((c) => c.trim()).sort()).toEqual(['Not Serif › Slab', 'Serif']);
  });

  test('an exclusion survives a reload', async ({ page }) => {
    await cross(page, 'Script').click();
    await expect(page.getByRole('button', { name: 'Remove filter Not Script' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Remove filter Not Script' })).toBeVisible({ timeout: 20000 });
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'true');
  });

  test('a stored excluded child opens its branch after a reload', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('fa:filters', JSON.stringify({ cats: { 'serif/slab': 'out' } })));
    await page.reload();
    await expect(page.getByRole('button', { name: 'Remove filter Not Serif › Slab' })).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole('button', { name: 'Serif subcategories' })).toHaveAttribute('aria-expanded', 'true');
    await expect(cross(page, 'Serif › Slab')).toHaveAttribute('aria-pressed', 'true');
  });

  test('rows with the same label have distinct accessible names', async ({ page }) => {
    await page.getByRole('button', { name: 'Serif subcategories' }).click();
    await page.getByRole('button', { name: 'Sans subcategories' }).click();
    await expect(box(page, 'Serif › Humanist')).toHaveCount(1);
    await expect(box(page, 'Sans › Humanist')).toHaveCount(1);
    await expect(cross(page, 'Sans › Humanist')).toHaveCount(1);
  });

  test('keyboard only: Tab, Space and the X key', async ({ page }) => {
    // Tab from "Reset all" in the sidebar to the Script checkbox.
    await page.getByRole('complementary', { name: 'Filters' }).getByRole('button', { name: 'Reset all' }).focus();
    const focusedName = () => page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el?.getAttribute('aria-label') ?? el?.closest('label')?.textContent ?? '';
    });
    for (let i = 0; i < 40 && (await focusedName()) !== 'Script'; i++) await page.keyboard.press('Tab');
    await expect(box(page, 'Script')).toBeFocused();

    await page.keyboard.press('Space');
    await expect(box(page, 'Script')).toBeChecked();

    // The next Tab stop is the ✕ of the same row. Space excludes the row.
    await page.keyboard.press('Tab');
    await expect(cross(page, 'Script')).toBeFocused();
    await expect(cross(page, 'Script')).toHaveCSS('opacity', '1');
    await page.keyboard.press('Space');
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'true');
    await expect(box(page, 'Script')).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Remove filter Not Script' })).toBeVisible();

    // X on the checkbox toggles the exclusion off and on again.
    await page.keyboard.press('Shift+Tab');
    await expect(box(page, 'Script')).toBeFocused();
    await page.keyboard.press('x');
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Remove filter Not Script' })).toHaveCount(0);
    await page.keyboard.press('x');
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'true');

    // Space on the excluded checkbox includes the row.
    await page.keyboard.press('Space');
    await expect(box(page, 'Script')).toBeChecked();
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'false');
  });

  test('the "Latin only" script item can be excluded', async ({ page }) => {
    const scripts = page.locator('#g-req').locator('..');
    // The ✕ segment of a chip opens on hover.
    await scripts.getByRole('checkbox', { name: 'Latin only', exact: true }).hover();
    await scripts.getByRole('button', { name: 'Exclude Latin only', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Remove filter Not Latin only' })).toBeVisible();
    await expect(scripts.getByRole('checkbox', { name: 'Latin only', exact: true })).not.toBeChecked();
  });
});

// A touch screen has no hover, so the ✕ of design B must show without a hover or a focus.
// With `hasTouch`, Chromium matches `(hover: none)`.
test.describe('Library include / exclude on a touch screen', () => {
  test.use({ hasTouch: true });

  test('the ✕ shows without hover, and a tap excludes the row', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(tiles(page).first()).toBeVisible({ timeout: 20000 });
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true);

    await expect(cross(page, 'Script')).toHaveCSS('opacity', '1');
    await expect(cross(page, 'Script')).toHaveCSS('width', '32px');
    await cross(page, 'Script').tap();
    await expect(cross(page, 'Script')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Remove filter Not Script' })).toBeVisible();
  });
});
