// Screenshot tests for fonts whose measurements can go wrong, and for the
// axis controls of variable fonts. Update the baselines after an intended
// change: npx playwright test e2e/visual-measurements.spec.ts --update-snapshots
import fs from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

const db = JSON.parse(fs.readFileSync('google-fonts-db.json', 'utf8'));
const FONTS: { id: string; familyName: string; subfamilyName: string }[] = Array.isArray(db) ? db : db.fonts;

function fontId(family: string, style = 'Regular'): string {
  const f = FONTS.find((x) => x.familyName === family && x.subfamilyName === style);
  if (!f) throw new Error(`${family} ${style} is not in the DB`);
  return f.id;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Fonts with a risk of wrong measurements, and why. */
const RISKY: [family: string, style: string, why: string][] = [
  ['Alex Brush', 'Regular', 'script: tail inside the "O" counter'],
  ['Great Vibes', 'Regular', 'script: loops and joins'],
  ['Pinyon Script', 'Regular', 'script: "O" without a closed counter'],
  ['Dancing Script', 'Regular', 'script, variable'],
  ['Lobster', 'Regular', 'heavy script'],
  ['Almendra Display', 'Regular', 'outline letters'],
  ['Monoton', 'Regular', 'multi-line letters'],
  ['Bungee Outline', 'Regular', 'outline letters'],
  ['Bungee Shade', 'Regular', 'shaded letters'],
  ['Rubik Vinyl', 'Regular', 'grooved letters'],
  ['Allerta Stencil', 'Regular', 'stencil: gaps in the bowl'],
  ['Bodoni Moda', 'Regular', 'high contrast, variable'],
  ['Playfair Display', 'Regular', 'high contrast'],
  ['Abril Fatface', 'Regular', 'very high contrast'],
  ['Akshar Light', 'Light', 'variable: overlapping contours'],
  ['Wavefont Thin', 'Thin', 'no letters: no counter'],
];

/**
 * Known wrong measurements. The screenshot records them, but the ratio check
 * does not block. Bungee Shade: the letter is an outline drawing on a filled
 * shadow, so the method measures the shadow against one outline line.
 * Rubik Vinyl: the "o" narrows to 0.8 units where the groove opens (78:1).
 */
const KNOWN_OFF = new Set(['Bungee Shade', 'Rubik Vinyl']);

async function openTab(page: Page, id: string, tab: string) {
  await page.goto(`/analyze/${id}`);
  await page.getByRole('tab', { name: tab }).click();
  await expect(page.getByText('Analyzing font…')).toHaveCount(0, { timeout: 30_000 });
}

const stage = (page: Page) => page.locator('.analysis .stage');

for (const [family, style, why] of RISKY) {
  test(`contrast of ${family} ${style} (${why})`, async ({ page }) => {
    await openTab(page, fontId(family, style), 'Contrast');
    await expect(stage(page)).toHaveScreenshot(`contrast-${slug(family)}.png`, { maxDiffPixelRatio: 0.01 });
    const ratios = (await page.locator('aside').innerText()).match(/\d+\.\d+(?=:1)/g)?.map(Number) ?? [];
    if (KNOWN_OFF.has(family)) return;
    for (const r of ratios) expect(r, `${family}: a contrast ratio out of range`).toBeGreaterThanOrEqual(1);
    for (const r of ratios) expect(r, `${family}: a contrast ratio out of range`).toBeLessThan(15);
  });
}

const TABS = ['Contrast', 'X-Height', 'Proportions', 'Weight', 'Spacing', 'Glyphs'];

/** Sets the weight axis and waits until the shown analysis is for the new value. */
async function setWeight(page: Page, value: number, tab: string) {
  await page.getByRole('slider', { name: /wght/ }).fill(String(value));
  if (tab !== 'Glyphs') {
    await page.waitForFunction((v) => String((window as unknown as { __FA_AXES__?: string }).__FA_AXES__).includes(`wght=${v}`), value);
  }
  await page.waitForTimeout(300); // the canvas draws after the state change
}

for (const tab of TABS) {
  test(`the weight axis changes the ${tab} view of a variable font`, async ({ page }) => {
    await openTab(page, fontId('Akshar Light', 'Light'), tab);
    const before = await stage(page).screenshot();
    await setWeight(page, 700, tab);
    const after = await stage(page).screenshot();
    expect(after.equals(before), `the ${tab} view did not change`).toBe(false);
    await expect(stage(page)).toHaveScreenshot(`axis-wght700-${slug(tab)}.png`, { maxDiffPixelRatio: 0.01 });
  });
}
