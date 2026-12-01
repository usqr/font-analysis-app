# Receipt — T-014 Dynamic metric facets (model)

**Agent:** facets   **Status:** done   **Attempt:** 1

## What changed
- `src/lib/filters/metrics.ts` — new `facetedMetrics(facts, filters, globalExt)`, types `MetricFacet` / `FacetedMetrics`, and `displayRange(stored, extent)` (display-only clamp). It calls the shared `matches` with the metric's own range removed. `rangeActive` and the chips keep the global extents.
- `src/components/library/useDynamicMetrics.ts` — new memoized hook over `facts.values()`.
- `test/dynamicFacets.test.ts` — 8 tests: own range ignored, other range narrows, category narrows, empty and one-value sets give `null`, clamp, global-extent `rangeActive`, 3,600-family timing (< 10 ms).

## Acceptance criteria
- [x] `test/dynamicFacets.test.ts` covers the five cases — 8/8 pass.
- [x] `npm run test:unit` passes — 110/110.

## Verification run
```
$ npm run test:unit
ℹ tests 110  ℹ pass 110  ℹ fail 0
$ npx eslint <the 3 files>   (no output)
$ npx tsc --noEmit -p tsconfig.app.json   (no errors in the 3 files)
```
About 5 ms per call for 3,600 families (4 metrics x 3,600 `matches` calls).

## Not done / deliberately deferred
- The UI (T-015). `useDynamicMetrics` is not yet used anywhere.

## For the reviewer
- `metrics.ts` now imports `matches` from `model.ts` at runtime (a cycle, as `model.ts` imports `metrics.ts`). The ESM cycle is safe because both use the imports only inside functions.
- `null` when the set has one distinct value (`lo === hi`), also for a metric that is constant over the library.

## Follow-ups filed
- none
