# Receipt — T-007 Category tree UI with whole-branch selection

**Agent:** treeui   **Status:** done   **Attempt:** 1

## What changed
Owned files:
- `src/lib/filters/categories.ts` — tree selection reducer: `checkState` (checked / mixed / unchecked), `setNode` (the row `onChange`), `migrateCats` (`slab` → `serif/slab`, `sans-serif` → `sans`, other old keys are node ids; unknown keys and `usage` are dropped), `isNodeId`, `nodeLabel` (`Serif › Slab`; usage rows show `Text` / `Color`), `nodeColor`, `nodeCounts`. The flat `CatKey` exports stay for the tiles and menus.
- `src/components/library/CategoryTree.tsx` (new) — checkbox tree, branches expand and collapse (button "<Label> subcategories", `aria-expanded`). Mixed branches start open. Each row draws its toggle through the `FacetControl` seam and shows a static count.
- `src/components/library/CategorySection.tsx` — Category tree plus a separate Usage group (Text, Color).
- `test/categories.test.ts` (new, 9 tests), `e2e/library-categories.spec.ts` (new, 5 tests).

Shared files (small changes):
- `src/components/library/FacetControl.tsx` — new optional prop `mixed` (indeterminate checkbox). T-012 must honor it in its control.
- `src/lib/filters/model.ts` — `inCategory` uses only `fam.classes` (the `fam.cat` fallback let the weak DB category leak into tree nodes, against the T-006 rule). `FamilyFacts.cat` removed (no reader left). `activeChips` uses `nodeLabel` / `nodeColor`; `ActiveChip.cat` replaced by `color`.
- `src/lib/filters/storage.ts` — `cats` restore through `migrateCats`. `withoutSlab` removed and `readStoredFilters()` has no parameter: Slab now comes from the Google tags, so it stays in both tag modes.
- `src/components/library/useLibraryFilters.ts`, `FilterSidebar.tsx`, `useFamilyFacts.ts`, `LibraryView.tsx` — wiring for the above (one or two lines each).
- `src/styles/library.css` — tree styles (appended block).
- `test/libraryFilters.test.ts` — flat keys / `fam.cat` changed to node ids / `classes` (same assertions). `test/dynamicFacets.test.ts` — fixture puts the category into `classes` (2 lines).

## Acceptance criteria
- [x] Unit tests: check a parent, uncheck one child → parent mixed; deep uncheck; collapse to parent; restore migration (`test/categories.test.ts`).
- [x] `e2e/library-categories.spec.ts`: Serif → only Roboto Serif + Roboto Slab (search "Roboto"); Slab alone → Roboto Slab, Serif indeterminate; Color → Nabla (T-005 data is present in the DB/API, so not pending); stored `['slab']` restores as Serif › Slab.
- [x] Existing library e2e pass with no selector change (features, state, dynamic-filters).

## Verification run
```
$ npx tsx --test test/categories.test.ts test/libraryFilters.test.ts test/dynamicFacets.test.ts test/taxonomy.test.ts
ℹ pass 66  ℹ fail 0
$ npm run test:unit
ℹ pass 161 ℹ fail 1   (dynamicFacets 10 ms timing test, under e2e load; alone: pass 8 fail 0)
$ npx tsc -b            -> exit 0
$ npx eslint <changed files> -> exit 0
$ npx playwright test e2e/library-categories.spec.ts e2e/library-features.spec.ts e2e/library-state.spec.ts e2e/library-dynamic-filters.spec.ts
28 passed (3.5m)
```

## Not done / deliberately deferred
- Dynamic row counts (out of scope). Counts are over the whole library.
- ✕ exclude button (T-012). `setNode` already keeps `'out'` keys and sets/clears `'out'` on its own key.
- `src/styles/tokens.css`: no new `--cat-*` tokens; the fallbacks from T-006 are used.
- AGENTS.md still says "Without the extended tags, slab is removed" — T-017 should update the Stored UI state notes.

## For the reviewer
- Checking every child of a parent collapses into the parent, so families with only the parent tag (no leaf) then match too. This follows T-004 decision 2 but changes the result set on the last child click.
- Removing the `fam.cat` fallback in `inCategory`: a family now matches a category only through `classifyFamily`.

## Follow-ups filed
- none
