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

- `fa:filters`: the last Library filters, including the search text. `restoreFilters` (`libraryFilters.ts`) changes each value that is not valid to its default value. The stored filters migrate to the category tree (see "Library filters" below).
- `fa:compare`: the Compare tray. `restoreEntries` (`compareEntries.ts`) removes bad items and duplicates. The Library removes entries of deleted fonts when it loads.
- A Compare version is a font id plus axis values: `id@CTRS:50;wght:700` (`entryKey`, sorted tags). The old form `id@700` is still an input. Bad axis items are dropped. Stored entries have `axes`, and old entries with only a `wght` still load.
- `CompareView` parses each file one time. It measures and draws each version at its own axis values (`comparedMetrics`, `fontAt`). After the load, `canonicalAxes` gives one key for each version, so a version shows one time only.
- Analyze has "Add to Compare" for a library font (`AddToCompare.tsx`, `addState`, `versionEntry`). It adds the version at the current axis values to the tray. The button says "In Compare" if the tray has the version. If the tray has 5 entries, the button is disabled and shows the reason.
- The Compare table (`MetricsTable.tsx`, `compareMetrics.ts`) also shows contrast, weight, o-width and spacing. `useCompareAnalysis` measures them after the first paint and keeps them by entry key. A baseline shows the differences. Rows in font units show a difference only if the UPM is the same. Test: `test/compareMetrics.test.ts`.
- In the Compare panel, each variable font has "Edit axes" and "Duplicate" (`compare/FontList.tsx`, `VersionEditor.tsx`, `replaceRef`, `duplicateRef`). `useCompareRefs.ts` holds the rows. The id of a row stays the same during an edit, and React, `hidden` and the baseline use it. An edit does not load the file again. With `ids`, the URL changes after 80 ms with `replace`. Without `ids`, the tray changes at once, and its entries after the fifth one stay. A link or Back wins over the edits. Equal versions merge on the next load only. With 5 rows (also rows that did not load), "Duplicate" is disabled and shows the reason.
- Compare measures 80 ms after the last change (`useCompareAnalysis`), thus a slider drag does not measure. `parsedFonts.ts` keeps the parsed files and the versions.
- The Layout switch selects Overlay (`CompareStage.tsx`) or Stacked (`StackedStage.tsx`: one line for each visible font, with the same scale). The note about replaced glyphs shows one time for each file, in the font list.
- The Compare tab uses the `ids` URL parameter first. Without `ids`, it shows the tray. A font that does not load gets a note, and the other fonts still show.
- The Analyze URL holds the axis values of a library font: `?axes=wght:640` (`useAxesUrl.ts`). A change replaces the history entry after 80 ms. No parameter means that all axes are at their defaults. A link to a different font opens its defaults. An uploaded font has no URL state. If the parameter of the same font changes (link, Back), the URL wins. Test: `e2e/analyze-axes.spec.ts`.
- The Axes tab (variable fonts only) shows five metrics at 11 samples across one axis. `axisSweep.worker.ts` parses `FontData.bytes` again and measures the samples (`axisSweep.ts`). `useAxisSweep.ts` waits 80 ms, and ends the old worker at each new request. The request leaves out the value of the swept axis, so a drag of that axis moves only the markers. If a sample fails, the ready points stay with the error. "Export JSON" is off while its results are for other axis values (also on the Glyphs tab). A `null` value gives a gap in the chart and "–" in the table. A static font that loads on this tab opens the Contrast tab. Tests: `test/axisSweepLib.test.ts`, `e2e/analyze-axes.spec.ts`, and the worker in `e2e-static/static-build.spec.ts`.
- `fa:tagMode` and `fa:lastAnalyzedFont`: see above.
- The Advanced filters section is open by default. On the local server, the Library thus calls `computeMetrics()` each time that it opens. The call calculates only the missing metrics.
- Two browser tabs do not sync. The last write wins.
- Tests: `test/compareEntries.test.ts`, `test/libraryFilters.test.ts`, `e2e/library-state.spec.ts`. For the versions: `test/comparedFont.test.ts`, `test/fontInstance.test.ts`, `e2e/compare-axes.spec.ts`.

## Library filters: category tree, include/exclude, dynamic facets (2026-12-01, branch `feat/library-filters`)

The filter code is in `src/lib/filters/`. `src/lib/libraryFilters.ts` only re-exports it. All files are pure functions, so `node --test` runs them.

- `taxonomy.ts`: the tree and the classifier. `categories.ts`: the tree selection and the old-key migration. `model.ts`: `Filters`, `FamilyFacts`, `matches`, chips. `metrics.ts`: the metric ranges. `facets.ts`: the dynamic facets. `storage.ts`: `fa:filters`. `familyCategory.ts`: the category node of a family for the tile and the Analyze header (`regularOf`, `familyCategoryNode`).
- Runtime imports go one way: `facets` → `model` → `categories` → `taxonomy`. `familyCategory` imports `taxonomy` and `../extendedTags`. `metrics` and `taxonomy` have only type imports. Do not add a cycle.
- The tag mode (`fa:tagMode`) is in `src/lib/tagMode.ts`. The Library and the Analyze header read it.
- The SDD record (specs, receipts, reviews) is in `.sdd/`. The research for the tree is `.sdd/artifacts/taxonomy.md`.

### Category tree

- Nodes: Serif (Humanist, Garalde, Transitional, Didone, Slab › Clarendon / Geometric / Humanist), Sans (Grotesque, Neo-grotesque, Geometric, Humanist, Rounded), Glyphic, Script (Formal, Informal / Handwritten, Upright), Blackletter, Display (Stencil, Inline / Shaded, Pixel, Woodtype, Brush), Monospace, and Usage (Text, Color). Node ids are paths, for example `serif/slab/clarendon`.
- The nodes overlap. A family can have more than one node. The tree is a set of filters, not a partition.
- `classifyFamily()` gives the nodes of a family from its `classTags`, then adds the ancestors. Without class tags (local fonts), only the resolved category gives a node, at the parent level. There is no name heuristic.
- When a family has class tags, the resolved category adds a node only if the "H" outline changed the category (`origin: 'analysis'`) or the user set an override. An override removes each other top-level node. An outline correction between serif and sans removes the other one of the two (PR #12 review S2).
- The tile category comes from the tree: `tileNode(classes, resolved)` (`taxonomy.ts`). It is the node of the resolved category if the family has it, else the first of monospace, blackletter, script, glyphic, display, serif, sans. Thus the tile label and the Category filter always agree. The tile category menu checks the same category (`nodeCategory`).
- Tree rows use the path (`nodeLabel`, for example "Serif › Humanist") as the accessible name. An inherited ✕ has `aria-description` "Excluded by …". A checked parent with an excluded descendant shows as mixed. A branch with any set descendant opens when the tree loads.
- User decisions (T-004): Superellipse is under Sans › Geometric. Medieval is not under Blackletter. Glyphic and Monospace are top-level nodes. A Google tag counts from a score of 50. There is no "Other" row: a family without a leaf tag matches only when its whole parent is selected.
- When the user selects each child of a parent, the parent replaces the children. Then the families without a leaf tag also match. This is intended (T-004 decision 2).
- Text rule (`TEXT_RULES`): the `METADATA` category is SERIF or SANS_SERIF (a `stroke` value alone does not count). No DISPLAY, HANDWRITING, SYMBOLS or MONOSPACE value, and no `/Script/`, `/Theme/` or `/Special use/` tag. Contrast ≥ 0.25, x-height 0.40–0.58, weight 0.25–0.48 on the regular style. At least 4 styles, and an italic. The `/Purpose/Easy Reading` tag (any score) also gives Text.
- A monospace family is never Text, also with Easy Reading (Atkinson Hyperlegible Mono).
- Color: a font of the family has `colorFormats` (COLR with CPAL, `SVG `, sbix, or CBDT with CBLC). `server/colorTables.ts` reads the sfnt table directory. A COLR version other than 0 or 1 gives no format.
- Usage nodes combine with the tree with AND. Tree nodes combine with OR, and usage nodes combine with OR.
- Counts on the Google DB (2037 families, extended tags): Serif 517, Sans 1002, Slab 92, Text 177, Color 23 (file meta: Serif 490, Sans 1016, Slab 64). `taxonomy.md` gives Sans 1526 and Serif 514 in its "Union" column. That column also counts the default `category` of the font file, which is "sans-serif" for about 500 display and script families. The app does not use that default when a family has class tags.

### `npm run enrich:google-db`

- `server/enrichGoogleDb.ts` adds `classTags` and `colorFormats` to `google-fonts-db.json`. It does not rebuild the DB. It needs the `google-fonts/` clone.
- `classTags` come from `tags/all/families.csv` (score ≥ 50, `server/classTags.ts`) and from `METADATA.pb` (`category:`, `stroke:`, `classifications:` values).
- `stripForWeb` keeps both fields, so the static build has them.
- Run it again after `npm run build:google-db`, because the full build does not write these fields.
- If a source is missing, the font keeps its old value: no `METADATA.pb` keeps `classTags`, no font file keeps `colorFormats`. `enrichFonts()` holds the logic. `test/enrichGoogleDb.test.ts` runs it on a small temporary repo.

### Include and exclude (design B, T-010)

- `FacetSelection` is `Record<string, 'in' | 'out'>`. The Category tree and the Scripts group use it.
- The checkbox includes. The ✕ button at the end of the row excludes (`aria-pressed`). The ✕ shows on hover and on focus. On a touch screen (`(hover: none)`), it always shows and is 32 px.
- The X key on a focused row (checkbox or ✕) changes the exclusion. Both have `aria-keyshortcuts="x"`.
- Excluded items show as "Not X" chips above the grid.
- Categories: the included nodes combine with OR. The excluded nodes combine with AND NOT.
- Scripts: the included scripts combine with AND (all scripts must be present). The excluded scripts combine with AND NOT.
- The more specific node wins. "Not Script" + "Script › Formal" shows all non-script families and the formal scripts.
- The children of an excluded node are not checked, and they show an inherited ✕ hint.
- "Latin only" is a normal item in the Scripts group. The user can include or exclude it.
- The reference model is `design/include-exclude/shared.js`.

### Dynamic facets

- Each metric histogram (contrast, weight, width, x-height) shows the families that pass all other filters, but not the range of that metric (`facetedMetrics`, `facets.ts`). The scale ends are this dynamic extent. The faint outline shows the library values in the same extent.
- `facetedMetrics` calls `matches` one time for each family, then uses a bit mask of the failed ranges. 3,600 families take about 3–5 ms. A unit test fails above a median of 10 ms.
- The stored range keeps its value when the extent becomes smaller. The display clamps it only. Thus a range survives when the user clears a narrowing filter (`nextRange`, `src/lib/histogram.ts`).
- A thumb at an end of the dynamic extent stores the end of the whole library, so that side has no limit.
- If the other filters let through no family or only one value, the histogram shows "Too few fonts to show a range." and no slider.

### `fa:filters` migration

`restoreFilters` (`storage.ts`) reads the old formats and writes the new format on the next change.

- An old `string[]` for `cats` or `scripts` becomes a selection with each item `'in'`.
- The old flat category keys become node ids: `sans-serif` → `sans`, `slab` → `serif/slab`. Unknown keys are removed. Slab now comes from the Google tags too, so it stays in both tag modes.
- The old `excludeLatinOnly: true` becomes "Not Latin only" in the scripts.
- States other than `'in'` and `'out'` are removed.

### Tests

- Unit: `test/taxonomy.test.ts` (tree, Text and Color rules, real DB families), `test/categories.test.ts` (tree selection, check states, migration), `test/classTags.test.ts`, `test/colorTables.test.ts` (synthetic sfnt headers), `test/dynamicFacets.test.ts` (faceted extents, one-pass equivalence, timing), plus new cases in `test/libraryFilters.test.ts` and `test/histogram.test.ts`.
- e2e: `e2e/library-categories.spec.ts`, `e2e/library-include-exclude.spec.ts` (with a touch-screen test: `hasTouch: true` makes Chromium match `(hover: none)`), `e2e/library-dynamic-filters.spec.ts`.
- Open items (not done): The note state of the histogram (no facet) has no UI test. A stored range outside the dynamic extent shows as one value at the left end. No dynamic counts in the tree (T-004 decision 5).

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
- `fontAt(font, values)` (`fontInstance.ts`) gives a font at the axis values. The Analyze tabs use it, so the axis sliders change each tab. The Glyphs tab shows the sliders above the grid and uses CSS `font-variation-settings` with a value for each axis (`allAxisValues`). Without them, the browser applies its own `wght` and `opsz`.
- After a dependency change, Vite can serve an old optimized copy (504 "Outdated Optimize Dep"). Run `touch vite.config.ts` to restart it.

## Measurement tests

- `npm run test:unit` (CI): synthetic outlines, and an Akshar sweep (`test/fixtures/Akshar-VF.ttf`) at each step of 10 on each axis.
- `npm run test:variable` (local, about 10 min): the same sweep on 12 Google Fonts. A font file that is not there is skipped. On `opsz`, only spikes are problems, because the design changes the contrast fast.
- `npx playwright test e2e/visual-measurements.spec.ts`: screenshots of 16 risky fonts (the listed ones must show the note), and of each Analyze tab of Akshar at wght 700. Add `--update-snapshots` after an intended change, and examine the new images.

## Next steps (TODO, 2026-11-29)

Branch `fix/measurement-reliability`, PR #8. The user approved a push and a merge after these steps.

- [x] Regenerate the screenshot baselines: `npx playwright test e2e/visual-measurements.spec.ts --update-snapshots`. Run it again without the flag and make sure that 22 tests pass. The last local run took 2 hours with browser launch timeouts, so its images were discarded. Done on Linux (2026-11-29): the new baselines are `*-chromium-linux.png`, and 22 tests pass. Playwright selects the baselines by the platform, so the old `*-darwin.png` files are only for macOS. Make them again on a Mac. `axis-wght700-glyphs-chromium-darwin.png` also shows the old axis controls.
- [x] Examine the new images. Bungee Shade and Rubik Vinyl must show the note and no ratio.
- [x] Run `npm run test:unit`, `npx eslint .` (33 old errors only), `npm run build:pages` and `npm run test:static`.
- [x] Commit the baselines, push, and merge PR #8. The merge deploys GitHub Pages. Done (merged 2026-11-29).
- [x] Optional: look for more families with clearly wrong values and add them to `src/lib/unreliableContrast.ts`. Then rebuild the DB (`npm run build:google-db`, about 1 hour). Done in PR #9 (40 families).

## Follow-up work (TODO, 2026-11-20)

- [ ] Split the components that are longer than the 40-line limit. AnalyzeView is done (`3fb2378`). Still open: `GlyphsView.tsx` (378 lines), `LibraryView.tsx` (273), `library/FamilyTile.tsx` (257), `ContrastView.tsx` (229).
- [ ] Remove the 33 old `no-explicit-any` lint errors (`server/`, `GlyphsView.tsx`, `lib/api.ts`, `lib/otfFeatures.ts`, `types/opentype.d.ts`, e2e specs).
- [ ] `e2e/contrast-debug.spec.ts` and `e2e/stroke-diagnosis.spec.ts` open `localhost:5175`, so they fail. Use the `baseURL` (5173) of the Playwright config.

## Design system: Fontgauge (2026-12-08, branch `feat/fontgauge-design-system`)

The app name is Fontgauge. The design system is in CSS only. It has no new dependencies.

- `src/styles/tokens.css` holds all the tokens:
  - The neutral palette is `--n-0` to `--n-950`. The brand accent palette is `--vermilion-*`.
  - The roles (`--bg`, `--surface`, `--surface-2`, `--line*`, `--text`, `--text-2`, `--text-3`, `--series-1` to `--series-6`) use `light-dark()`.
  - `:root` sets `color-scheme: light dark`. The old names (`--border`, `--text-muted`, `--font-1`, …) point to the roles.
- The theme switch is in `Layout.tsx`. It is CSS only: three radios with `name="theme"` and the ids `theme-system`, `theme-light` and `theme-dark`.
  - `tokens.css` reads the selected radio with `:root:has(#theme-light:checked)` and `:root:has(#theme-dark:checked)`.
  - The value goes into localStorage `fa:theme`.
- The canvases cannot read `light-dark()` through `getPropertyValue`. `cssColor()` in `src/lib/analyzeCanvasStyle.ts` puts the expression on a hidden probe element and reads the computed color.
  - `CANVAS_COLORS` and `GLYPH_LOOK` use getters, so each draw gets the colors of the current theme.
  - `useCanvasResize.ts` draws the canvases again when the theme radio or `prefers-color-scheme` changes.
- The logo (2026-12-09, design G) has three variants: the mark, the wordmark and the lockup.
  - The mark is the "f" path `MARK_PATH`. Its crossbar (`CROSSBAR`, x 10, y 13, 12 by 3) is the only vermilion. There are no gauge ticks.
  - The wordmark is lowercase `fontgauge`: "font" in Fraunces Italic (wght 500, SOFT 100, WONK 1, tracking -0.01em) and "gauge" in JetBrains Mono 400 (calt 0).
  - The letters are outlined paths, so the app loads no brand fonts. Do not put the brand fonts in `public/fonts`.
  - There are two outline sizes: `sm` (Fraunces opsz 24) below 48px and `lg` (opsz 144) at 48px and more.
- The logo files:
  - `src/lib/brand.ts` holds the logo data: `brandParts`, `brandSvg`, `brandFileName`, `BRAND_FILES` and `BRAND_COLORS`.
  - `src/lib/brandPaths.ts` holds the outlines. Copy them from the `design/brand/outline.py` output. Do not change the values in another way.
  - `src/components/Brand.tsx` renders a variant. Without `theme`, it fills with `--text` and `--accent` (the `.brand-*` classes in `ui.css`). With `theme`, it uses the fixed colors.
  - `npm run build:brand` (`server/buildBrandAssets.ts`) writes the 10 SVG files in `public/brand/`, in light and dark. `design/brand/README.md` tells how.
  - The favicon is `public/favicon.svg`: the 16 px "f" master.
- The logo rules:
  - The clear space is 14 units around the 36-unit logo height.
  - The lockup is at least `--brand-min-lockup` (20px) high. The mark is at least `--brand-min-mark` (16px). Below 16px, use `favicon.svg`. The top bar lockup is `--brand-h` (24px).
- The page `/design-system` (`DesignSystemView.tsx`, `ds.css`) shows the logo, the clear space, the rules, the downloads, the palette, the roles, the type and the tokens.
  - It reads `src/lib/designTokens.ts`. When you change a token in `tokens.css`, change it in `designTokens.ts` too. `test/designTokens.test.ts` compares the two files.
- The brand guide (2026-12-09) sets these rules. Use the tokens and do not write raw values:
  - Type: use the `--fs-12` to `--fs-48` sizes with the `--lh-*` pair of the same number. The roles are display 48, h1 32, h2 24, h3 20, body-lg 16, body 14, control 14 (`--fs-md`) and label 12 (mono). `--fs-13` is reserved for dense controls. `--fs-xs/md/lg` are aliases.
  - Specimen glyphs show a font. They are not UI text, so they are outside the type scale. Use only the specimen tokens for them: `--fs-specimen` (56px, library tile), `--fs-specimen-md` with `--lh-specimen-md` (40/56, Analyze sample "Aa") and `--fs-specimen-sm` (36px, library list row). Do not put a specimen size on UI text.
  - Write values in Geist Mono with a unit.
  - Spacing: use the 4px grid steps `--sp-1` to `--sp-6`, `--sp-8`, `--sp-12` and `--sp-16`.
  - Radius: `--r-1` for chips and swatches, `--r-2` for controls, `--r-3` for cards, panels and bars, and `--r-pill` only for filter pills and toggles. `--r-lg` is a legacy alias of `--r-3`.
  - Controls: use `--h-md` (32px) for buttons, tabs, inputs and menu items. Use `--h-sm` (28px) for small buttons.
  - Do not make a control lower than `--h-sm`. `.chip-sm`, `.slider`, `.select`, `.axis-head .num` and `.axis-head .icon-btn` are 28px high. `--ctl-h` is an alias of `--h-sm`. The slider track stays 2px and the thumb stays 12px. Some older controls are still lower: `.info-btn`, `.seg`, `.fchip`, `.tchip .icon-btn`, `.facet-x`, `.cat-pill`, `.range2`, `.tree-twisty` (18px), `.switch` (18px) and `.bulk-check` (16px). When you change one of these controls, make it `--h-sm` high. A `.check` checkbox is 16px, but its full label row is the hit target.
  - Focus rings use `--focus`. Motion uses `--dur-in` (200ms) with `--ease-out` to show, and `--dur-out` (140ms) with `--ease-in` to hide.
  - Vermilion (`--accent`) goes only on the primary action, the measured point, focus and the baseline. Give each chart series a dash pattern.
  - On the Analyze canvases, `CANVAS_COLORS.baseline` is the only vermilion. Use it for the baseline and for the measured points, for example the endpoint dots in `ContrastView`.
  - Draw each series with its `DASH` pattern from `analyzeCanvasStyle.ts`. Series 1 (`C.thick`) is solid. Series 4 (`C.thin`) uses `[10,3,2,3]`.
  - Draw guides with `C.guide` and `DASH.guide`. Draw boxes and advance lines with `DASH.box`.
  - Write canvas labels in `C.text`. Put a 16x2 key from `drawKey()` next to a label to show its series. If a series guide line is next to its label, the guide line is the key, for example in `XHeightView`. Do not color the label text with a series color.
  - The tagline is "Measure every letter." The wordmark is lowercase `fontgauge`.

## Conventions

Conventional commits (`feat:`, `fix:`, `chore:`, …).

## First visit and feedback (2026-12-11)

- `library/Intro.tsx`: the Library banner with the value proposition, example links and "Give feedback". It shows on the Pages build only (`IS_STATIC`). The close state is in `localStorage` (`fa:intro`). If storage is blocked, the intro shows again on each load.
- The "Report a wrong category" link sends the text that the tile shows (`tileCategoryText`), for example "Slab" or "Untagged", not the file category.
- `src/lib/examples.ts` finds the example font ids by family name at runtime, because `build:google-db` gives new ids. A missing family gives no link.
- Feedback goes to the GitHub issue forms in `.github/ISSUE_TEMPLATE/` (`src/lib/feedback.ts`). The category menu of a tile links to `classification.yml` with the `family` and `shown` fields filled from the URL.
- The top bar has no "Design system" tab. The route `/design-system` still works.
- `public/og.png` is the link preview. Make it again with `npm run build:og` after a brand change.
- Analyze load errors (T-040): `useLibraryFont` returns `error` for the current id only. `AnalyzeView` then shows `analyze/LoadError.tsx` ("Try again", "Analyze another font", "Open the Library"), never the font from before.
- README screenshots: `npm run build:shots` against a running Pages preview (needs `cwebp`).
