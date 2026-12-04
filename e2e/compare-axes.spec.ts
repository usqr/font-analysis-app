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

  for (const full of [false, true]) {
    test(`the header keeps its height at 1280 px${full ? ' with a full tray' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      const id = await aksharId(page);
      const entries = [310, 320, 330, 340, 350].map((wght) => ({ fontId: id, axes: { wght }, family: 'Akshar', label: `Akshar wght ${wght}` }));
      if (full) await page.addInitScript((json) => localStorage.setItem('fa:compare', json), JSON.stringify(entries));
      const res = await page.request.get('/api/database');
      const { fonts } = await res.json() as { fonts: { id: string; familyName: string; subfamilyName: string }[] };
      const playfair = fonts.find((f) => f.familyName === 'Playfair Display' && f.subfamilyName === 'Regular')!;
      await page.goto(`/analyze/${playfair.id}`);
      await expect(addButton(page)).toBeVisible({ timeout: 20000 });
      await expect(page.getByTestId('family-nav')).toBeVisible();
      const height = (selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().height);
      expect(await height('.font-name')).toBeLessThan(30);
      expect(await height('.font-head')).toBeLessThan(80);
      if (full) await expect(page.getByText('Compare has 5 styles, which is the maximum.')).toBeVisible();
    });
  }

  test('a blocked storage gives a reason, and the button does not say that the style is in Compare', async ({ page }) => {
    const id = await aksharId(page);
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; });
    await page.goto(`/analyze/${id}`);
    await addButton(page).click({ timeout: 20000 });
    await expect(page.getByRole('alert')).toHaveText('The browser did not save the style.');
    await expect(inButton(page)).toHaveCount(0);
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
    await expect(page.locator('.mtable thead th')).toHaveText(['Metric', 'Akshar Bold', 'Akshar Light']);
    await expect(page.locator('svg.stage')).toHaveAccessibleName(/in Akshar Bold, Akshar Light$/);
    await expect(page.locator('.canvas-cap')).toContainText('Labels show Akshar Bold.');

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

/** The row of a font in the panel, by its style. */
const fontRow = (page: Page, style: string) => page.locator('.font-list > li').filter({ hasText: style });
const duplicate = (page: Page, style: string) => fontRow(page, style).getByRole('button', { name: /^Duplicate/ });
const editAxes = (page: Page, style: string) => fontRow(page, style).getByRole('button', { name: /^Edit axes/ });
const weightField = (page: Page) => page.getByRole('textbox', { name: 'Weight (wght) value' });
const weights = (page: Page) => stageTexts(page).evaluateAll((els) =>
  els.map((el) => Number(/["']wght["'] ([\d.]+)/.exec((el as SVGTextElement).style.fontVariationSettings)?.[1])));

async function openTray(page: Page, entries: { fontId: string; axes?: Record<string, number>; label: string }[]) {
  await page.goto('/compare');
  await page.evaluate((json) => localStorage.setItem('fa:compare', json), JSON.stringify(entries.map((e) => ({ ...e, family: 'Akshar' }))));
  await page.reload();
  await expect(page.locator('.mtable')).toBeVisible({ timeout: 20000 });
}

test.describe('Edit and duplicate in Compare', () => {
  test('a duplicate and an edit go to the URL, and both versions stay after a reload', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto('/');
    await page.goto(`/compare?ids=${id}@wght:300`);
    await expect(stageTexts(page)).toHaveCount(1, { timeout: 20000 });
    await duplicate(page, 'Light').click();
    await expect(duplicate(page, 'Light')).toBeFocused();
    await expect.poll(() => weights(page)).toEqual([300, 700]);

    await editAxes(page, 'Bold').click();
    await weightField(page).fill('640');
    await weightField(page).press('Enter');
    await expect(weightField(page)).toBeFocused();
    await expect.poll(() => weights(page)).toEqual([300, 640]);
    await expect(page).toHaveURL(new RegExp(`ids=${id}@wght:300,${id}@wght:640$`));
    await expect(weightField(page), 'the URL write keeps the editor and its focus').toBeFocused();

    await page.reload();
    await expect(page.locator('.page-title')).toHaveText('Comparing 2 fonts', { timeout: 20000 });
    await expect.poll(() => weights(page), { timeout: 20000 }).toEqual([300, 640]);
    // The edits replaced the history entry.
    await page.goBack();
    await expect(page).not.toHaveURL(/compare/);
  });

  test('an edit does not load the file again, and the hidden font and the baseline stay', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=${id}@wght:300,${id}@wght:700`);
    await expect(stageTexts(page)).toHaveCount(2, { timeout: 20000 });
    let requests = 0;
    await page.route('**/api/fonts/**', (route) => { requests++; return route.continue(); });
    await page.evaluate(() => {
      new MutationObserver(() => { if (document.querySelector('.spinner')) document.title = 'spinner'; })
        .observe(document.body, { childList: true, subtree: true });
    });
    await baseline(page).selectOption({ label: 'Akshar Bold' });
    await fontRow(page, 'Bold').getByRole('checkbox').uncheck();
    await editAxes(page, 'Bold').click();
    const slider = page.getByRole('slider', { name: 'Weight (wght)' });
    await slider.focus();
    for (let i = 0; i < 5; i++) await slider.press('ArrowLeft');
    await expect(page).toHaveURL(/wght:695$/);
    await expect(slider).toBeFocused();
    await expect(page.locator('.font-list input[type="checkbox"]').nth(1)).not.toBeChecked();
    await expect(stageTexts(page)).toHaveCount(1);
    await expect(baseline(page).locator('option:checked')).not.toHaveText('None');
    await expect(cells(page, 'Contrast')).toHaveText([/^\d+\.\d+ /, /^\d+\.\d+$/]);
    expect(requests).toBe(0);
    expect(await page.title()).not.toBe('spinner');
  });

  test('two versions that become equal are merged on the next load only', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=${id}@wght:300,${id}@wght:700`);
    await expect(stageTexts(page)).toHaveCount(2, { timeout: 20000 });
    await editAxes(page, 'Bold').click();
    await weightField(page).fill('300');
    await weightField(page).press('Enter');
    await expect(page).toHaveURL(/wght:300,.*wght:300$/);
    await expect.poll(() => weights(page)).toEqual([300, 300]);
    await page.reload();
    await expect(page.locator('.page-title')).toHaveText('Comparing 1 font', { timeout: 20000 });
    await expect(stageTexts(page)).toHaveCount(1);
  });

  test('a link to the tray while the URL has edits shows the tray and does not change it', async ({ page }) => {
    const id = await aksharId(page);
    await openTray(page, [{ fontId: id, axes: { wght: 500 }, label: 'Akshar Medium' }]);
    await page.goto(`/compare?ids=${id}@wght:300`);
    await expect(stageTexts(page)).toHaveCount(1, { timeout: 20000 });
    await duplicate(page, 'Light').click();
    await page.getByRole('link', { name: 'Compare', exact: true }).click();
    await expect.poll(() => weights(page), { timeout: 20000 }).toEqual([500]);
    expect((await tray(page)).map((e) => e.label)).toEqual(['Akshar Medium']);
    await expect(page).toHaveURL(/compare$/);
    // Back gives the edited versions again, or the first ones if the edit was not in the URL yet.
    await page.goBack();
    await expect.poll(async () => (await weights(page))[0], { timeout: 20000 }).toBe(300);
  });

  test('without ids, an edit goes to the tray and the other entries stay', async ({ page }) => {
    const id = await aksharId(page);
    const entries = [300, 320, 340, 360, 380, 400].map((wght) => ({ fontId: id, axes: { wght }, label: `W${wght}` }));
    await openTray(page, entries);
    const first = page.locator('.font-list > li').first();
    await first.getByRole('button', { name: /^Edit axes/ }).click();
    await weightField(page).fill('640');
    await weightField(page).press('Enter');
    await expect.poll(async () => (await tray(page)).map((e) => e.label))
      .toEqual(['Akshar wght 640', 'W320', 'W340', 'W360', 'W380', 'W400']);
    await expect(page).toHaveURL(/compare$/);
    // The page shows 5 fonts, which is the maximum.
    const button = first.getByRole('button', { name: /^Duplicate/ });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAccessibleDescription('Compare has 5 styles, which is the maximum.');
    await button.press('Enter');
    expect(await tray(page)).toHaveLength(6);
    await page.reload();
    await expect.poll(() => weights(page), { timeout: 20000 }).toEqual([640, 320, 340, 360, 380]);
  });

  test('a font that does not load stays in the URL after an edit', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=missing-font,${id}@wght:700`);
    await expect(stageTexts(page)).toHaveCount(1, { timeout: 20000 });
    await editAxes(page, 'Bold').click();
    await weightField(page).fill('640');
    await weightField(page).press('Enter');
    await expect(page).toHaveURL(new RegExp(`ids=missing-font,${id}@wght:640$`));
    await expect(page.locator('[role="alert"]')).toContainText('1 of 2 fonts did not load');
  });

  test('a static font has no axis buttons, and a font with feature variations shows the note', async ({ page }) => {
    const res = await page.request.get('/api/database');
    const { fonts } = await res.json() as { fonts: { id: string; familyName: string; isVariable?: boolean }[] };
    const lato = fonts.find((f) => f.familyName === 'Lato' && !f.isVariable)!;
    const fraunces = fonts.find((f) => f.familyName.startsWith('Fraunces') && f.isVariable)!;
    await page.goto(`/compare?ids=${lato.id}`);
    await expect(stageTexts(page)).toHaveCount(1, { timeout: 20000 });
    await expect(page.getByRole('button', { name: /^(Edit axes|Duplicate)/ })).toHaveCount(0);
    await expect(page.getByRole('note')).toHaveCount(0);

    await page.goto(`/compare?ids=${fraunces.id}@wght:400,${fraunces.id}@wght:700`);
    await expect(stageTexts(page)).toHaveCount(2, { timeout: 20000 });
    const note = page.getByRole('note').filter({ hasText: 'replace glyphs' });
    await expect(note).toHaveCount(1);
    await expect(note).toContainText('Some axis values replace glyphs in this font. The measurements use the glyphs without replacement.');
  });

  test('Stacked draws one line for each visible font, with its label and the same scale', async ({ page }) => {
    const id = await aksharId(page);
    await page.goto(`/compare?ids=${id}@wght:300,${id}@wght:500,${id}@wght:700`);
    await expect(stageTexts(page)).toHaveCount(3, { timeout: 20000 });
    const baselines = () => stageTexts(page).evaluateAll((els) => els.map((el) => Number(el.getAttribute('y'))));
    expect(new Set(await baselines()).size).toBe(1);

    await page.getByRole('radio', { name: 'Stacked' }).check();
    await expect(stageTexts(page)).toHaveCount(3);
    const ys = await baselines();
    expect(ys[0]).toBeLessThan(ys[1]);
    expect(ys[1]).toBeLessThan(ys[2]);
    const sizes = await stageTexts(page).evaluateAll((els) => els.map((el) => (el as SVGTextElement).style.fontSize));
    expect(new Set(sizes).size).toBe(1);
    await expect(page.locator('svg.stage .g-label')).toHaveText(['Akshar Light', 'Akshar Medium', 'Akshar Bold']);

    await fontRow(page, 'Medium').getByRole('checkbox').uncheck();
    await expect(stageTexts(page)).toHaveCount(2);
    await page.getByRole('radio', { name: 'Overlay' }).check();
    expect(new Set(await baselines()).size).toBe(1);
  });
});
