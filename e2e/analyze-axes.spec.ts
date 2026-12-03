import { test, expect, type Page } from '@playwright/test';

interface DbFont { id: string; familyName: string }

async function openFont(page: Page, family: string, query = '', ready = slider) {
  const res = await page.request.get('/api/database');
  const { fonts } = await res.json() as { fonts: DbFont[] };
  const font = fonts.find((f) => f.familyName.startsWith(family));
  expect(font, `the database has ${family}`).toBeDefined();
  await page.goto(`/analyze/${font!.id}${query}`);
  await expect(ready(page)).toBeVisible({ timeout: 20_000 });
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

test('the Glyphs tab draws every axis at the shown value', async ({ page }) => {
  await openFont(page, 'Fraunces');
  const controls = page.locator('.axis-bar');
  await page.getByRole('tab', { name: 'Glyphs' }).click();
  await expect(controls).toBeVisible();
  const sliders = controls.getByRole('slider');
  const shown = await sliders.evaluateAll((els) => els.map((el) => {
    const tag = /\((\w{4})\)/.exec(el.getAttribute('aria-label') ?? '')?.[1];
    return `'${tag}' ${(el as HTMLInputElement).value}`;
  }));
  expect(shown.length).toBeGreaterThan(1);
  const drawn = () => page.getByTestId('glyph-grid').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--glyph-variation'));
  expect((await drawn()).split(', ').sort()).toEqual(shown.sort());

  await slider(page).fill('500');
  await expect.poll(drawn).toContain("'wght' 500");
  expect(await drawn()).toContain("'opsz'");
});

test('the Glyphs tab shows the note about replaced glyphs', async ({ page }) => {
  await openFont(page, 'Fraunces');
  await page.getByRole('tab', { name: 'Glyphs' }).click();
  await expect(page.getByTestId('glyph-grid')).toBeVisible();
  await expect(page.getByRole('note').filter({ hasText: 'replace glyphs' })).toBeVisible();
});

test('the preview text and size stay after a visit to the Glyphs tab', async ({ page }) => {
  await openFont(page, 'Akshar');
  const text = page.getByRole('textbox', { name: 'Preview text' });
  await page.getByRole('slider', { name: 'CTRS' }).scrollIntoViewIfNeeded();
  await text.fill('Hamburg');
  await page.getByRole('slider', { name: 'Preview size' }).fill('160');
  await page.getByRole('tab', { name: 'Glyphs' }).click();
  await expect(page.getByTestId('glyph-grid')).toBeVisible();
  await page.getByRole('tab', { name: 'Contrast' }).click();
  await page.getByRole('slider', { name: 'CTRS' }).scrollIntoViewIfNeeded();
  await expect(text).toHaveValue('Hamburg');
  await expect(page.getByRole('slider', { name: 'Preview size' })).toHaveValue('160');
});

// Jaro has five "Regular" instances, one for each `opsz`.
test('instances with equal names can each be selected', async ({ page }) => {
  await openFont(page, 'Jaro', '', instance);
  const labels = await instance(page).locator('option:not([disabled])').allTextContents();
  expect(labels.length).toBeGreaterThan(1);
  expect(new Set(labels).size).toBe(labels.length);
  for (const label of [labels[2], labels[0]]) {
    await instance(page).selectOption({ label });
    await expect(selected(page)).toHaveText(label);
  }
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

  test('Back to an entry that the app wrote restores its values', async ({ page }) => {
    await openFont(page, 'Akshar');
    await slider(page).fill('520');
    await expect.poll(() => axesOf(page)).toBe('wght:520');
    await page.evaluate(() => {
      history.pushState(null, '', '?axes=wght:400');
      dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    await expect(slider(page)).toHaveValue('400');
    await page.goBack();
    await expect(slider(page)).toHaveValue('520');
    await page.waitForTimeout(400);
    expect(axesOf(page)).toBe('wght:520');
    await page.goForward();
    await expect(slider(page)).toHaveValue('400');
    await page.waitForTimeout(400);
    expect(axesOf(page)).toBe('wght:400');
  });

  test('a damaged font file leaves the URL without axes', async ({ page }) => {
    await openFont(page, 'Open Sans', '?axes=wght:640');
    await page.route('**/api/fonts/**', async (route) => {
      const response = await route.fetch();
      const json = await response.json() as object;
      await route.fulfill({ response, json: { ...json, base64Data: Buffer.from('damaged').toString('base64') } });
    });
    const failed = page.waitForEvent('console', (m) => m.text().includes('Failed to load font'));
    await page.getByTestId('family-style-toggle').getByRole('button', { name: 'Upright' }).click();
    await failed;
    await expect(slider(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(axesOf(page)).toBeNull();
  });

  test('a pending write does not undo a navigation', async ({ page }) => {
    await openFont(page, 'Akshar');
    await slider(page).evaluate(async (el: HTMLInputElement) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, '520');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      // The change is shown, and the write waits. React does not see this navigation.
      await new Promise((r) => setTimeout(r, 10));
      history.pushState(null, '', '?other=1');
    });
    // The analysis of the new values runs after the same wait as the write.
    await expect.poll(() => shownAxes(page)).toBe('wght=520,CTRS=0');
    await page.waitForTimeout(400);
    expect(new URL(page.url()).search).toBe('?other=1');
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

test.describe('Axes tab', () => {
  const METRICS = ['Contrast', 'Weight', 'X-height', 'Width', 'Spacing'];
  const tab = (page: Page) => page.getByRole('tab', { name: 'Axes', exact: true });
  const view = (page: Page) => page.getByTestId('axes-view');
  const charts = (page: Page) => view(page).getByRole('img');
  const axis = (page: Page) => view(page).getByRole('combobox', { name: 'Axis' });
  const idle = (page: Page) => expect(view(page)).toHaveAttribute('aria-busy', 'false', { timeout: 40_000 });
  const ends = (page: Page) => charts(page).first().locator('.sweep-x').allTextContents();
  /** The marker of each chart, as a part of the width of the plot. */
  const markers = (page: Page) => charts(page).evaluateAll((els) => els.map((el) => {
    const box = (s: string) => el.querySelector(s)!.getBoundingClientRect();
    const [plot, marker] = [box('.sweep-plot'), box('.sweep-marker')];
    return Math.round(((marker.x + marker.width / 2 - plot.x) / plot.width) * 100) / 100;
  }));

  async function openAxes(page: Page, query = '') {
    await openFont(page, 'Akshar', query);
    await tab(page).click();
  }

  test('shows five charts and a table row for each metric', async ({ page }) => {
    await openAxes(page);
    await expect(charts(page)).toHaveCount(5);
    await idle(page);
    for (const name of METRICS) {
      await expect(view(page).getByRole('img', { name: new RegExp(`^${name} across Weight \\(wght\\).*minimum .*maximum `) })).toBeVisible();
      await expect(view(page).getByRole('row', { name: new RegExp(`^${name} `) }).getByRole('cell')).toHaveCount(3);
    }
    await expect(charts(page).first().locator('circle')).toHaveCount(11);
    await expect(page.getByRole('button', { name: 'Export Image' })).toBeDisabled();
  });

  test('a fast axis change shows only the last axis', async ({ page }) => {
    await openAxes(page);
    await axis(page).selectOption('CTRS');
    await axis(page).selectOption('wght');
    await idle(page);
    expect(await ends(page)).toEqual(['300', '700']);
    await expect(charts(page).first().locator('circle')).toHaveCount(11);
    await axis(page).selectOption('CTRS');
    await expect(charts(page).first().locator('circle')).toHaveCount(0);
    await idle(page);
    expect(await ends(page)).toEqual(['0', '100']);
  });

  test('the swept axis moves the markers and does not start a worker', async ({ page }) => {
    let workers = 0;
    page.on('worker', () => { workers += 1; });
    await openAxes(page);
    await idle(page);
    expect(await markers(page)).toEqual([0, 0, 0, 0, 0]);
    const started = workers;
    await slider(page).fill('500');
    await field(page).fill('640');
    await field(page).press('Enter');
    await expect.poll(() => markers(page)).toEqual([0.85, 0.85, 0.85, 0.85, 0.85]);
    await page.waitForTimeout(400);
    expect(workers).toBe(started);
    await expect(view(page)).toHaveAttribute('aria-busy', 'false');

    await page.getByRole('slider', { name: 'CTRS' }).fill('50');
    await expect(view(page)).toHaveAttribute('aria-busy', 'true');
    await idle(page);
    expect(workers).toBe(started + 1);
  });

  test('a font with no contrast value has a gap and a dash', async ({ page }) => {
    // This font is in unreliableContrast.ts.
    await openFont(page, 'Pixelify Sans', '', tab);
    await tab(page).click();
    await idle(page);
    await expect(view(page).getByRole('img', { name: /^Contrast .*no value/ }).locator('circle')).toHaveCount(0);
    await expect(view(page).getByRole('row', { name: /^Contrast / }).getByRole('cell')).toHaveText(['–', '–', '–']);
  });

  test('a worker that fails shows the error', async ({ page }) => {
    await page.addInitScript(() => {
      window.Worker = class extends EventTarget {
        postMessage() { this.dispatchEvent(new ErrorEvent('error', { message: 'Test failure' })); }
        terminate() {}
      } as unknown as typeof Worker;
    });
    await openAxes(page);
    await expect(view(page).getByRole('alert')).toHaveText('The axis analysis did not finish. Test failure');
    await idle(page);
  });

  test('a static font has no Axes tab, also after a variable font', async ({ page }) => {
    await openAxes(page);
    const res = await page.request.get('/api/database');
    const { fonts } = await res.json() as { fonts: (DbFont & { isVariable?: boolean })[] };
    const lato = fonts.find((f) => f.familyName === 'Lato' && !f.isVariable)!;
    // A navigation without a page load, as a link in the app makes.
    await page.evaluate((id) => {
      history.pushState(null, '', `/analyze/${id}`);
      dispatchEvent(new PopStateEvent('popstate', { state: null }));
    }, lato.id);
    await expect(page.getByRole('heading', { level: 1, name: 'Lato' })).toBeVisible({ timeout: 20_000 });
    await expect(tab(page)).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Contrast' })).toHaveAttribute('aria-selected', 'true');
  });
});
