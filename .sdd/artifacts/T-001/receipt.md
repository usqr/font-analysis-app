# Receipt — T-001 Split filter modules and add shared interfaces (no behavior change)

**Agent:** seams   **Status:** review   **Attempt:** 1

## What changed
- `src/lib/filters/categories.ts` — new. `CatKey`, `CAT_ORDER`, `CAT_LABELS`, `CAT_COLOR`, `catKeyOf`, and the new guard `isCatKey`.
- `src/lib/filters/metrics.ts` — new. `MetricKey`, `Range`, `Extents`, `METRICS`, `rangeActive`, `passesMetrics`, `metricExtents`.
- `src/lib/filters/model.ts` — new. `Filters`, `DEFAULT_FILTERS`, `FamilyFacts`, `FacetState`, `FacetSelection`, `included`, `setFacet`, `matches`, `activeChips`, `clearChip`, `setVf`, `parseCount`, `orderCounts`, `toggleItem`.
- `src/lib/filters/storage.ts` — new. `restoreFilters`, `restoreSelection` (the migration), `withoutSlab`, `readStoredFilters`, `writeStoredFilters`.
- `src/lib/libraryFilters.ts` — now a re-export barrel only. All old imports still work.
- `src/types/index.ts` — `StoredFontMeta.classTags?`, `StoredFontMeta.colorFormats?`, and the type `ColorFormat`.
- `src/components/library/FacetControl.tsx` — new. The `FacetControl` render prop, `FacetControlProps`, and the default `CheckboxChip`. The props are `id`, `label`, `state`, `onChange`, and two additions: `prefix` (the category dot) and `className` (`chip` or `chip chip-sm`). The doc comment in the file describes the shape.
- `src/components/library/CategorySection.tsx`, `AdvancedFilters.tsx` — split out of `FilterSidebar.tsx`. Each takes an optional `Control?: FacetControl` (default `CheckboxChip`). The DOM output is the same as before.
- `src/components/library/useLibraryFilters.ts` — new hook. It holds the tag mode, the stored filters, `useFamilyFacts`, `visible`, `chips`, `update`, `resetFilters` and `setTagMode`. `LibraryView.tsx` calls it.
- `src/components/library/useFamilyFacts.ts` — `classes: new Set()` and `color: false` on each `FamilyFacts`.
- `test/libraryFilters.test.ts` — see "For the reviewer".

## Acceptance criteria
- [x] `npm run test:unit` passes (102 tests). The new test "restoreFilters migrates a stored string[] ..." shows that `cats: ['serif']` restores as `{serif: 'in'}`.
- [x] `npx playwright test e2e/library-features.spec.ts e2e/library-state.spec.ts`: 21 passed. The specs did not change. Log: `.sdd/artifacts/T-001/e2e.log`.
- [x] `npm run build` passes.
- [x] `npx eslint src/lib/filters src/components/library`: no errors. `npx eslint .`: 33 errors, the same as the baseline.

## Verification run
```
$ npm run test:unit
ℹ pass 102
ℹ fail 0
$ npx playwright test e2e/library-features.spec.ts e2e/library-state.spec.ts
  21 passed (3.4m)
$ npm run build
✓ built in 2.82s
$ npx eslint .
✖ 33 problems (33 errors, 0 warnings)
```

## Not done / deliberately deferred
- `'out'` has no effect yet. `matches`, `activeChips` and the menus use only the `'in'` keys (`included()`). T-011 owns the polarity logic.
- `toggleItem` is not used in `src/` any more. It stays exported, because an existing test imports it.
- `classes` and `color` are always empty / false. The taxonomy and dynamic-filter tracks fill them.

## For the reviewer
- **Spec conflict.** Spec item 5 changes `Filters.cats` and `Filters.scripts` from `string[]` to `FacetSelection`. The existing unit tests build filters with arrays, so 7 existing tests had to change. The edits are mechanical only: `['serif']` became `sel('serif')` (a local helper that makes `{serif: 'in'}`), and the `fam()` helper got `classes` and `color`. No assertion changed its meaning. T-002 says "existing tests are not changed", which item 5 makes impossible. A human or the reviewer must accept this.
- The stored `fa:filters` JSON now has objects for `cats` and `scripts`. Old arrays migrate on read. Object key order keeps the pick order, so the chip order is the same.
- `LibraryView.tsx` now asks for metrics when `Object.keys(filters.cats).length > 0` (before: `cats.length > 0`). The result is the same while only `'in'` exists.

## Follow-ups filed
- none
