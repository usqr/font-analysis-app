# Receipt — T-015 Dynamic histograms and slider ends (UI)

**Agent:** histo   **Status:** done   **Attempt:** 1

## What changed
- `src/components/HistogramFilter.tsx` — new props `facet` (from `facetedMetrics`), `all` (library extent and values), `stored` (the stored range). The scale ends, the bars and the slider use the dynamic extent. `displayRange` clamps the stored range for the display only. A dashed faint outline shows the whole library on the same x scale. A `null` facet shows "No fonts match the other filters." and no slider (no NaN). Split into `HistogramSvg` and `RangeInputs` (40-line limit).
- `src/lib/histogram.ts` — `binValues(..., clamp = true)`: with `clamp=false` it skips values outside the extent (for the outline). New `nextRange(stored, which, v, dyn, all)`: the other end keeps its stored (not clamped) value; a thumb at a dynamic end stores the library end.
- `src/components/library/AdvancedFilters.tsx` — new `facts` prop, calls `useDynamicMetrics`. The T-011 `LATIN_ONLY` shim is not changed.
- `src/styles/library.css` — `.hist-all`, `.hist-empty` (2 lines).
- Pass-through wiring, outside the owned files (one token each): `useLibraryFilters.ts` returns `facts`; `LibraryView.tsx` and `FilterSidebar.tsx` pass `facts` to `AdvancedFilters`. Necessary, because `AdvancedFilters` had no access to the facts.
- `test/histogram.test.ts` — 6 new tests (skip-binning, path change, `nextRange` x4).
- `e2e/library-dynamic-filters.spec.ts` — new, 2 tests.

## Acceptance criteria
- [x] e2e: Script changes the Contrast and Weight end labels and the path `d`; unchecking restores both; a Weight range set before Script survives in `fa:filters` and in the shown value — 2/2 pass.
- [x] `test/histogram.test.ts` extended — all pass. `npm run test:unit`: 161/162. The one failure is the T-014 timing test in `test/dynamicFacets.test.ts` (160–190 ms vs < 10 ms) in the full run only; alone it passes 8/8. Not my file; filed T-018.

## Verification run
```
$ npx playwright test e2e/library-dynamic-filters.spec.ts
  2 passed (31.1s)
$ npm run test:unit
ℹ tests 162  ℹ pass 161  ℹ fail 1   (3,600 families take less than 10 ms ... 192 ms)
$ npx tsx --test test/dynamicFacets.test.ts
ℹ pass 8  ℹ fail 0
$ npx tsc --noEmit -p tsconfig.app.json   (no output)
$ npx eslint <changed files>   (no output)
$ npx playwright test e2e/library-features.spec.ts e2e/library-state.spec.ts
  19 passed, 2 failed (glyphs tab, category assignments); both pass on a rerun (flaky under parallel load)
```

## Not done / deliberately deferred
- A facet is `null` also when all matching fonts have one value; the note then says "No fonts match the other filters", which is not exact. A fix needs a model change (T-014 territory).
- The outline has its own height scale (shape comparison), not the count scale of the dynamic bars.

## For the reviewer
- `nextRange`: a thumb dragged to a dynamic end stores the library end (removes the limit on that side). Check that this is the wanted behavior.
- Wiring edits in `LibraryView.tsx`, `FilterSidebar.tsx`, `useLibraryFilters.ts` (not owned by track 2).

## Follow-ups filed
- T-018 Fix flaky 10 ms timing test in dynamicFacets.test.ts
