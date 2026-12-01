# Receipt: T-017 Integration check and documentation

**Agent:** integrator   **Status:** done   **Attempt:** 1

## What changed
- `src/components/library/AdvancedFilters.tsx`: the title "Require scripts" is now "Scripts" (T-013 nit).
- `src/components/HistogramFilter.tsx`: the note without a facet is now "Too few fonts to show a range." (the old text was false for one value). The comment of the outline now says "library values inside the dynamic extent" (T-016 nits).
- `src/components/library/useFamilyFacts.ts`: `classifyFamily` runs in a new `classes` memo (families, tag mode). A star change does not classify all families again (T-008 nit).
- `src/lib/filters/model.ts`: dead `FamilyFacts.color` and dead `toggleItem` removed (T-008, T-002 nits). The test fixtures and the `toggleItem` test are removed with them.
- `test/libraryFilters.test.ts`: test name "keeps the order" (T-002 nit).
- `src/components/library/FilterSidebar.tsx`: import order (`../ui/*` before `./*`) (T-002 nit).
- `e2e/library-include-exclude.spec.ts`: new touch-screen test. `test.use({ hasTouch: true })` makes Chromium match `(hover: none)` (probe: `{}` false, `hasTouch` true, CDP `hover` feature does not work). The test checks the match, the ✕ opacity 1 and width 32px without hover, and a tap that excludes.
- `AGENTS.md`: new section "Library filters: category tree, include/exclude, dynamic facets". The `fa:filters` line in "Stored UI state" no longer says that slab is removed. No item of "Follow-up work" is done, so none is marked.

## Serif/Sans counts (T-019 check)
Script: `npx tsx .sdd/artifacts/T-017/count-nodes.ts` and `count-gap.ts` (read only).
- Extended tags: Serif 517, Sans 1016, Slab 95, Text 160 (2037 families). Metadata tags: Serif 490, Sans 1016, Slab 64.
- taxonomy.md "Union": Serif 514, Sans 1526.
- Reason: the "Ext" column of taxonomy.md (and so the Union) counts the extended `category` for each family, also when it is only the default `category` of the font file (origin `metadata`). That default is "sans-serif" for about 496 display and script families (for example Allura, Agbalumo). `treeNodes` uses the resolved category only without class tags, or with origin `analysis` / `override`. Thus the app does not count them. This is the intended rule (T-006), not a regression.
- The T-019 change (`textCategory` ignores `stroke:` values) affects only Text, not the tree. Serif +3 comes from the outline analysis (`origin: analysis`) and the 2037 vs 2041 grouping.

## Checks run
- `npm run test:unit`: 166 pass, 0 fail (`unit.log`; 167 before, minus the `toggleItem` test).
- `npx playwright test e2e/library-*.spec.ts`: 35 passed (`e2e.log`).
- `npm run build && npm run build:pages && npm run test:static`: exit 0, static 7 passed (`build.log`).
- `npx eslint .`: 33 errors, all old `no-explicit-any`. `npx tsc -b --noEmit`: exit 0.

## Open review nits (not done)
- `server/enrichGoogleDb.ts:29`: removes the old `colorFormats` when the font file is missing. The module calls `main()` on import, so a regression test needs a refactor. `main()` has no test.
- `server/colorTables.ts:72`: COLR version > 1 gives no format (documented in AGENTS.md).
- `taxonomy.ts` `nodeMatches`: used only by tests; `model.ts` `treePasses` duplicates the rule.
- `categories.ts` `collapse`: the parent replaces all children, so parent-only families join (T-004 decision 2; documented).
- No UI test of the histogram note (null facet). A stored range outside the dynamic extent shows as one value at the left end.
- `storage.ts` `restoreSelection`: integer-like keys lose the pick order (no effect with real names).
- `LibraryView.tsx` counts `'out'` category keys when it decides if metrics are needed (harmless).
- Human check still open: monospace wins over Easy Reading (applied as T-004 says).
- Not committed (as the brief says).
