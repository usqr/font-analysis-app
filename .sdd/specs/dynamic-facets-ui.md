# Dynamic histograms and slider ends (UI)

**Ledger ID:** T-015   **Agent:** general-purpose   **Depends on:** T-014

## Goal
Show the dynamic extents and values in the Advanced filters.

## Context
- `useDynamicMetrics` and `facetedMetrics` come from T-014 (`.sdd/specs/dynamic-facets-model.md`).
- Track 2 owns `AdvancedFilters` and `HistogramFilter`.

## Change
- `HistogramFilter` uses the dynamic extent and values for its scale ends and bars. An optional faint outline shows the whole library.
- When the filtered set is empty, it shows a "no fonts match" state, not a NaN range.
- `AdvancedFilters` uses `useDynamicMetrics`.

## Out of scope
Changes to the model, except bug fixes with a test.

## Acceptance criteria
- [ ] New `e2e/library-dynamic-filters.spec.ts`: the Script category changes the Contrast and Weight scale-end labels and the histogram path `d`; clearing the filter restores the library extents; a range set before a narrowing filter survives when that filter is cleared.
- [ ] `test/histogram.test.ts` has new tests, and `npm run test:unit` passes.

## Verification
```bash
npm run test:unit
npx playwright test e2e/library-dynamic-filters.spec.ts
```
