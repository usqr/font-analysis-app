# AGENTS.md — Font Analysis App

Desktop-oriented web app to scan, analyze, and compare font files.
React 19 + Tailwind 4 + Vite (client) / Express 5 + opentype.js (server). JSON-file DB.

## Run

```bash
npm install
npm run dev          # Vite :5173 + Express API :3001 (concurrently)
```

- Font previews/analysis need the Google Fonts repo cloned locally (gitignored, ~4 GB):
  `git clone --depth=1 https://github.com/google/fonts.git google-fonts/` — **already cloned in this workspace.**
- Other: `npm run build` (tsc + vite), `npm run lint`, `npx playwright test e2e/library-features.spec.ts`.
- Pre-existing lint: 11 `@typescript-eslint/no-explicit-any` errors in `LibraryView.tsx` (not ours). Pre-existing console error: `favicon.ico` 404.

## Layout

- `server/` — `index.ts` (API routes), `database.ts`, `scanner.ts` (metrics/classification/SVG, computed at scan time), `buildGoogleFontsDb.ts`.
- `src/components/` — views: `LibraryView.tsx` (list + grid), `AnalyzeView.tsx`, `CompareView.tsx`, etc.
- `src/lib/` — `fontFamilies.ts` (grouping helpers), `useFontFace.ts` (lazy @font-face), `api.ts`, `axisDescriptions.ts`.
- `src/types/index.ts` — `FontFamily`, `StoredFontMeta`, `VariableAxis`.
- `google-fonts-db.json` — committed pre-built ~3580-font DB (27 MB).

## Current work: library tags, filters & tile fixes (2026-11-19)

**Status: implemented, verified (unit + Playwright + browser), not committed.**

- `src/lib/extendedTags.ts`: **extended tags**, from the "H" outline in `glyphSvgs` (nonzero-winding scanlines). They correct serif/sans and add `slab`. Display/script/mono stay from the metadata. `resolveCategory()`: user override > extended > metadata. Tested against Google `METADATA.pb` (~97% on serif/sans) and `tags/all/families.csv` `/Slab/` (that list is incomplete).
- The static build strips `glyphSvgs`, so `stripForWeb` (server/staticDb.ts) precomputes `extendedTags` on each font. Server tsconfig includes `extendedTags.ts`.
- LibraryView: "Tags: file meta / extended" radios (default extended, localStorage `fa:tagMode`), "Slab" chip, All/Variable/Static switch (replaces the "Variable only" checkbox). The filter row wraps.
- `src/components/Tip.tsx`: CSS-only tooltip with `aria-describedby`. It is used on the source, vf and count tags, the weight ruler, the right axis control and the `+`. The tile root is `overflow-hidden`, so tooltips must stay inside the tile.
- Fixes: `vf` hidden under the source notch (`TopSegment overlappedEnd`), italic no longer moves `+`, fluid weight ruler hides end labels near the value, Analyze remembers its last font (`fa:lastAnalyzedFont`, cleared when the load fails).
- e2e source-badge selector now uses `aria-label`.

**Extended-tag accuracy (2026-11-19, done):**
- `isRegularH()` gate: the "H" must show two straight stems of constant width (`STEM_MAX_SPREAD` 0.4, `STEM_MAX_DRIFT` 0.02). If not (script, inline, shaded, slanted), the outline gives no result and the metadata stays. Wrong serif/sans labels on Google script/display faces: 162 → 53.
- A cupped or rounded serif edge no longer gives `thick=0` (Coustard, Sura, Wellfleet).
- Results on Google Fonts (1029 families with metadata serif/sans): serif/sans 97.6% (metadata alone 76.4%). Slab vs `/Slab/` tags: precision 68%, recall 65%. That list is incomplete (no Kreon, Trocchi, Holtwood One SC), so the real precision is higher. The slab thresholds (0.55 / 0.35) are the best F1 in a grid search.
- The 83 fonts without "H" have no "H" in the cmap (non-Latin, emoji). They keep the metadata. Nothing to do.
- Not done: `n`/`x`/`O` analysis (the remaining errors are flared sans faces, where `n` flares too; about 1 point to gain) and outline checks for script/mono.

**Gotcha:** static weight/slant swaps load a new font file asynchronously. Poll until the rendered `fontFamily` changes.

## Stored UI state (2026-11-30, PR #10)

The app keeps this state in `localStorage`. `src/lib/storage.ts` reads and writes the JSON. If storage is blocked, the state lasts for the page only.

- `fa:filters`: the last Library filters, including the search text. `restoreFilters` (`libraryFilters.ts`) changes each value that is not valid to its default value. Without the extended tags, "slab" is removed.
- `fa:compare`: the Compare tray. `restoreEntries` (`compareEntries.ts`) removes bad items and duplicates. The Library removes entries of deleted fonts when it loads.
- The Compare tab uses the `ids` URL parameter first. Without `ids`, it shows the tray. A font that does not load gets a note, and the other fonts still show.
- `fa:tagMode` and `fa:lastAnalyzedFont`: see above.
- The Advanced filters section is open by default. On the local server, the Library thus calls `computeMetrics()` each time that it opens. The call calculates only the missing metrics.
- Two browser tabs do not sync. The last write wins.
- Tests: `test/compareEntries.test.ts`, `test/libraryFilters.test.ts`, `e2e/library-state.spec.ts`.

## Measurements (2026-11-27)

The server (scan, DB build) and the browser (local fonts) use the same code in `src/lib/glyphMeasures.ts`. It has no DOM code.

- `glyphRaster.ts` fills the outline on a grid with the nonzero rule. Overlapping contours (variable fonts, for example Akshar) merge, so the result does not depend on how the font splits the outline.
- `strokeContrast.ts`: contrast of "o" / "O". The code finds the counter (largest enclosed empty region, after it closes gaps narrower than 6% of the em). Rays go out from the counter center. On each ray, the width is the diameter of the largest circle in the stroke. A stroke counts only if the empty regions on its two sides differ, so tails inside the counter (Alex Brush "O") do not count. Rays near a gap are ignored (tapered ends). A median over 9 rays removes joins and spurs. Outline faces (Almendra Display) measure the drawn line.
- Weight = filled area of "o" / its box, with overlaps counted once.
- X-height and cap height: OS/2 `sxHeight` / `sCapHeight` first (if plausible), else the top of "x" / "H". Script swashes on "T" no longer change the cap height.
- If a glyph has no counter, the contrast is `null` (the view shows only the other glyph).
- A run that ends in a closed notch of the outside, deeper than 0.02 em, is a stroke tip, not a stroke (Dancing Script wght ≥ 650). Less deep dents are rough edges (Pangolin, Skranji).
- If the thin width is less than 4 grid cells, or if no counter is found, the code measures again on a grid 3 times finer (Playfair opsz hairlines).
- Clearly wrong values are not shown. `src/lib/unreliableContrast.ts` lists about 50 families: pixel, texture, guide-line, inline, shadow, sketch and stencil faces. `measureContrast` gives null for them, and the Contrast tab shows a note. The library metric `contrast` is then `null`, not 1 (1 means monoline). An active Contrast filter hides these families.
- To find more, draw the "o"/"O" outlines with the measured strokes and look at them. A ratio alone does not show an error, because the metadata category is often wrong (Abril Fatface and Gloock have the label "sans-serif"). A unit test makes sure that each listed name is a family in the DB.
- Dot-matrix fonts such as Bitcount have no counter, so they get no value.

## opentype.js 2 and variable fonts (2026-11-27)

- Import opentype.js only from `src/lib/opentype.ts`. In Node, the package main has only a default export. `parse` also flattens `font.names`, which 2.0 groups by platform.
- Do not use `glyph.getPath` (it drops Z) or `font.getAdvanceWidth` (GSUB throws on some fonts). Use `glyphCommands` (`glyphPath.ts`) and `layoutText` (`textLayout.ts`).
- `fontAt(font, values)` (`fontInstance.ts`) gives a font at the axis values. The Analyze tabs use it, so the axis sliders change each tab. The Glyphs tab shows the sliders above the grid and uses CSS `font-variation-settings`.
- After a dependency change, Vite can serve an old optimized copy (504 "Outdated Optimize Dep"). Run `touch vite.config.ts` to restart it.

## Measurement tests

- `npm run test:unit` (CI): synthetic outlines, and an Akshar sweep (`test/fixtures/Akshar-VF.ttf`) at each step of 10 on each axis.
- `npm run test:variable` (local, about 10 min): the same sweep on 12 Google Fonts. A font file that is not there is skipped. On `opsz`, only spikes are problems, because the design changes the contrast fast.
- `npx playwright test e2e/visual-measurements.spec.ts`: screenshots of 16 risky fonts (the listed ones must show the note), and of each Analyze tab of Akshar at wght 700. Add `--update-snapshots` after an intended change, and examine the new images.

## Next steps (TODO, 2026-11-29)

Branch `fix/measurement-reliability`, PR #8. The user approved a push and a merge after these steps.

- [x] Regenerate the screenshot baselines: `npx playwright test e2e/visual-measurements.spec.ts --update-snapshots`. Run it again without the flag and make sure that 22 tests pass. The last local run took 2 hours with browser launch timeouts, so its images were discarded. Done on Linux (2026-11-29): the new baselines are `*-chromium-linux.png`, and 22 tests pass. Playwright selects the baselines by the platform, so the old `*-darwin.png` files are only for macOS. Make them again on a Mac.
- [x] Examine the new images. Bungee Shade and Rubik Vinyl must show the note and no ratio.
- [x] Run `npm run test:unit`, `npx eslint .` (33 old errors only), `npm run build:pages` and `npm run test:static`.
- [x] Commit the baselines, push, and merge PR #8. The merge deploys GitHub Pages. Done (merged 2026-11-29).
- [x] Optional: look for more families with clearly wrong values and add them to `src/lib/unreliableContrast.ts`. Then rebuild the DB (`npm run build:google-db`, about 1 hour). Done in PR #9 (40 families).

## Follow-up work (TODO, 2026-11-20)

- [ ] Split the components that are longer than the 40-line limit. AnalyzeView is done (`3fb2378`). Still open: `GlyphsView.tsx` (378 lines), `LibraryView.tsx` (273), `library/FamilyTile.tsx` (257), `ContrastView.tsx` (229).
- [ ] Remove the 33 old `no-explicit-any` lint errors (`server/`, `GlyphsView.tsx`, `lib/api.ts`, `lib/otfFeatures.ts`, `types/opentype.d.ts`, e2e specs).
- [ ] `e2e/contrast-debug.spec.ts` and `e2e/stroke-diagnosis.spec.ts` open `localhost:5175`, so they fail. Use the `baseURL` (5173) of the Playwright config.

## Conventions

Conventional commits (`feat:`, `fix:`, `chore:`, …).
