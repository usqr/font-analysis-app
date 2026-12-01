# Receipt — T-011 Polarity model (include/exclude semantics)

**Agent:** polarity   **Status:** done   **Attempt:** 1

## What changed
- `src/lib/filters/model.ts`
  - `matches()` obeys `'out'`. Categories and usage (`usage/…` keys in `f.cats`) are two separate groups. In each group, includes are OR, excludes are AND NOT, and the more specific node wins (T-010 decision 3).
  - New exports: `passesTree(sel, has)` (the polarity rule for one tree facet), `isUnder(id, anc)` (path ids), `inCategory(fam, id)`, `LATIN_ONLY = 'Latin only'`.
  - **Seam for T-006/T-007:** `inCategory(fam, id)` = `fam.classes.has(id) || fam.cat === id`. When `classes` holds tree node ids with their ancestors (T-006 `classifyFamily`), the tree matching works without a change here. T-006 `nodeMatches` is not needed for polarity; it can call `passesTree(sel, (id) => classes.has(id))`.
  - Scripts: included scripts are all required (AND, decision 2). Excluded scripts are AND NOT. `LATIN_ONLY` is a normal scripts item that reads `fam.latinOnly` (decision 4).
  - `Filters.excludeLatinOnly` is removed. `included()` is removed (no caller left).
  - `activeChips`: an `'out'` value gives the label "Not X" and `out: true` (new optional `ActiveChip.out`, for T-012 styles). An included `LATIN_ONLY` gives "Latin only". The old `latin` chip id is gone; it is now `script:Latin only`. `clearChip` removes `'in'` and `'out'` values.
  - The matching has an allocation-free path. With 3,600 families, `facetedMetrics` takes about 7 ms without an exclude and about 10 ms with one (local benchmark).
- `src/lib/filters/storage.ts`: `restoreFilters` migrates the stored `excludeLatinOnly: true` to `scripts['Latin only'] = 'out'`. A stored scripts value for that key wins. `'out'` values restore through `restoreSelection` (from T-001).
- `src/components/library/AdvancedFilters.tsx` (not owned by this task, one-line shim): the "Exclude basic-Latin-only" checkbox now sets `scripts['Latin only']` to `'out'`. Without this change, the build fails after the field removal. T-012 replaces this checkbox with the real control.
- `test/libraryFilters.test.ts`: 3 old assertions moved to `LATIN_ONLY`. 9 new tests.

## Acceptance criteria
- [x] Unit tests: include and exclude in one group; exclude parent with included child (`script` out + `script/formal` in, and `serif` in + `serif/slab` out + `serif/slab/clarendon` in); exclude a script; usage as a separate group; "Not X" chips and `clearChip`; storage round trip (`restoreFilters` and `writeStoredFilters`/`readStoredFilters`); `excludeLatinOnly` migration.
- [~] `npm run test:unit`: 152 pass, 1 fail. The failure is `test/dynamicFacets.test.ts` "3,600 families take less than 10 ms per filter change" (T-014 owns it). It passes when it runs alone (`npx tsx --test test/dynamicFacets.test.ts`: 8 pass). In the full parallel run, with other agents on the machine (load average 5), it takes 10-18 ms. My code is not the cost: the time is the same without a category filter. An earlier run also had a failure in `test/colorTables.test.ts` (T-005, WOFF COLR). It passes now.

## Verification run
```
$ npx tsx --test test/libraryFilters.test.ts     -> pass 34, fail 0
$ npx tsx --test test/dynamicFacets.test.ts      -> pass 8, fail 0
$ npm run test:unit                              -> pass 152, fail 1 (perf test above, load only)
$ npx tsc -b --noEmit                            -> exit 0
$ npx eslint src/lib/filters src/components/library/AdvancedFilters.tsx test/libraryFilters.test.ts -> exit 0
```

## Not done / deliberately deferred
- UI control, "Not X" chip styles, and the "Latin only" row in the Scripts list (T-012).
- Tree node labels in chips: chips show only flat `CatKey` values (`isCatKey`). T-007 adds node labels.
- `restoreFilters` still validates `cats` keys with `isCatKey`, so stored tree ids and `usage/*` keys are dropped until T-007 changes the validation.
- No whole-branch rule in `setFacet` (prototype `setPol` removes same-state descendants). That belongs to the tree selection reducer (T-007/T-012).

## For the reviewer
- `withExcludes` in model.ts: check it against `design/include-exclude/shared.js` `matchCats`. For a family in several branches (a `classes` set), an excluded hit fails the family unless an included node under that excluded node also holds the family.
- The perf test budget (10 ms) is tight under load. T-014 can widen it or measure the median.

## Follow-ups filed
- none
