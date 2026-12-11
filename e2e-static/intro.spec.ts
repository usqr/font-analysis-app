// The first-visit path on GitHub Pages: the intro, its example links, and the feedback links.
import { test, expect } from '@playwright/test';

const intro = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Measure every letter.' });

test.describe('Library intro (static build)', () => {
  test('shows the value proposition, the examples and the feedback link', async ({ page }) => {
    await page.goto('/');
    await expect(intro(page)).toBeVisible();
    await expect(intro(page)).toContainText(/of [\d,]+ fonts/);
    await expect(intro(page).getByRole('link')).toHaveText([
      'Analyze Fraunces', 'Compare Inter and Roboto', 'Compare two weights of Roboto Slab', 'Give feedback (opens in a new tab)',
    ]);
    await expect(intro(page).getByRole('link', { name: /Give feedback/ }))
      .toHaveAttribute('href', 'https://github.com/usqr/fontgauge/issues/new/choose');
  });

  test('the Analyze example opens Fraunces', async ({ page }) => {
    await page.goto('/');
    await intro(page).getByRole('link', { name: 'Analyze Fraunces' }).click();
    await expect(page).toHaveURL(/#\/analyze\/[0-9a-f-]+$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Fraunces' })).toBeVisible({ timeout: 30_000 });
  });

  test('the Compare examples open two fonts and two weights', async ({ page }) => {
    await page.goto('/');
    await intro(page).getByRole('link', { name: 'Compare Inter and Roboto' }).click();
    await expect(page.getByRole('heading', { name: 'Comparing 2 fonts' })).toBeVisible();
    await expect(page.locator('svg.stage text')).toHaveCount(2 + 5, { timeout: 30_000 });

    await page.goto('/');
    await intro(page).getByRole('link', { name: 'Compare two weights of Roboto Slab' }).click();
    await expect(page).toHaveURL(/#\/compare\?ids=[^,]+@wght:300,[^,]+@wght:800$/);
    await expect(page.locator('svg.stage text')).toHaveCount(2 + 5, { timeout: 30_000 });
  });

  test('a closed intro stays closed after reload', async ({ page }) => {
    await page.goto('/');
    const close = page.getByRole('button', { name: 'Close the introduction' });
    await close.focus();
    await page.keyboard.press('Enter');
    await expect(intro(page)).toHaveCount(0);
    // The focus goes to the search box, not to the page.
    await expect(page.getByRole('searchbox', { name: 'Search families' })).toBeFocused();
    await page.reload();
    await expect(page.locator('[data-testid="grid-card"]').first()).toBeVisible();
    await expect(intro(page)).toHaveCount(0);
  });
});

test.describe('Feedback and navigation (static build)', () => {
  test('the top bar links to feedback and has no Design system tab', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Send feedback (opens in a new tab)' }))
      .toHaveAttribute('href', 'https://github.com/usqr/fontgauge/issues/new/choose');
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link')).toHaveText(['Library', 'Analyze', 'Compare']);
  });

  test('the category menu of a tile links to a filled "Wrong category" form', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('searchbox', { name: 'Search families' }).fill('Roboto Slab');
    const card = page.locator('[data-testid="grid-card"]').first();
    await card.hover();
    await expect(card.locator('.tile-panel')).toHaveCSS('transform', 'none');
    await card.getByRole('button', { name: /^Set category of Roboto Slab, now / }).click();
    const report = page.getByRole('menuitem', { name: /Report a wrong category/ });
    const href = new URL(await report.getAttribute('href') ?? '');
    expect(href.pathname).toBe('/usqr/fontgauge/issues/new');
    expect(href.searchParams.get('template')).toBe('classification.yml');
    expect(href.searchParams.get('family')).toBe('Roboto Slab');
    // The text that the tile shows, not the file category ("Serif").
    expect(href.searchParams.get('shown')).toBe('Slab');
  });

  test('the bulk category menu has no report link', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Bulk Edit' }).click();
    await page.locator('[data-testid="grid-card"]').first().click();
    await page.getByRole('button', { name: 'Set category…' }).click();
    await expect(page.getByRole('menu', { name: 'Set category' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /Report a wrong category/ })).toHaveCount(0);
  });
});
