# Review — T-014 + T-015 (+ T-018 rewrite of facetedMetrics)

**Verdict: Ready with nits.** No blocking findings.

## Checks run
- `npm run test:unit`: 164/164 pass (includes the T-018 version of `test/dynamicFacets.test.ts`, 9/9 alone).
- `npx eslint` on all changed track-2 files and wiring files: no output.
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0.
- `npx playwright test e2e/library-dynamic-filters.spec.ts`: run 1 had 1 failure ("Execution context was destroyed ... navigation", `e2e.log`). This is a Vite HMR reload from parallel edits (T-012/T-018) on the shared dev server, not a product bug. Run 2: 2/2 pass (`e2e-rerun.log`).

## Findings (all non-blocking)
- `src/lib/filters/metrics.ts:3` <-> `src/lib/filters/model.ts:4`: runtime import cycle (metrics imports `matches`, model imports `METRICS`, `passesMetrics`, `rangeActive`). It is safe today, because both modules use the imports only inside function bodies. It is fragile: a top-level use of `METRICS` in model.ts (for example a default `ranges` object) gives a TDZ ReferenceError when metrics.ts loads first, as in `test/dynamicFacets.test.ts`. Suggest: move `facetedMetrics`/`displayRange` to a new `filters/facets.ts` that imports both. Filed as a follow-up.
- `src/components/HistogramFilter.tsx:77` with `src/lib/filters/metrics.ts:78`: a facet is `null` also when all matching families have one value (`lo < hi`). The note "No fonts match the other filters." is then false. The T-015 receipt states this. Suggest a distinct reason in the facet (for example `{ empty: true }` vs one value) or a neutral text such as "Too few fonts to show a range."
- Untested: the `null`-facet UI state (note, no slider) has no unit or e2e test. Only the model side (`facetedMetrics` gives `null`) is tested.
- `src/lib/histogram.ts:45` `nextRange` and `displayRange`: when the stored range is fully outside the dynamic extent (for example stored weight [0.1, 0.2], Script fonts 0.3–0.5), the display shows "0.30 – 0.30" with both thumbs at the left, although 0 fonts match. No test covers a stored range disjoint from `dyn`. The math stays valid (lo <= hi), so this is a display nit.
- `src/lib/histogram.ts:45` design: a thumb at an end of the dynamic extent stores the library end. Thus a user cannot set a limit at exactly the dynamic end. This is the intended behavior (documented in the comment and tested), and it keeps `rangeActive` consistent. Accept.
- `src/components/HistogramFilter.tsx:16-17`: the comment says the outline shows "the whole library", but `binValues(..., false)` keeps only the library values inside the dynamic extent. Reword the comment.
- T-018 rewrite (`metrics.ts:55-104`): one `matches` call per family, then a fail bit mask for each active range. Behavior is the same as the T-014 version (the equivalence test proves it on 4 filter sets, with an exclude, a search, and a family without metrics). `1 << i` limits `METRICS` to 31 items. That is fine for 4. Measured median 2.6–4.7 ms for 3,600 families, inside the 10 ms budget. No dead code: `withoutRange` and `facetOf` are removed.
- Complexity: `HistogramFilter` was split into `HistogramSvg` and `RangeInputs`. All new functions are under the 40-line limit. `facetedMetrics` has nesting depth 3, which is acceptable.
- Scope: the `facts` pass-through in `useLibraryFilters.ts`, `FilterSidebar.tsx` and `LibraryView.tsx` is one prop each and necessary. No unrelated changes in the track-2 files.
