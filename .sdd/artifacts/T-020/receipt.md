# Receipt: T-020

## What changed
- `src/lib/filters/facets.ts` (new): `MetricFacet`, `FacetedMetrics`, `facetedMetrics`, `displayRange` and their private helpers. The code moved without changes from `metrics.ts`.
- `src/lib/filters/metrics.ts`: the facet code is removed. The import of `./model` is now `import type`, so it has no runtime import of `model.ts`.
- `src/lib/libraryFilters.ts`: the barrel also re-exports `./filters/facets`.
- `src/components/library/useDynamicMetrics.ts`, `test/dynamicFacets.test.ts`: the imports point to `facets.ts`.

## Runtime import graph of src/lib/filters (after)
facets -> model, metrics; model -> categories, metrics; storage -> categories, metrics, model; categories -> taxonomy; metrics and taxonomy have only type imports. No cycle.

## What I ran
- `npm run test:unit`: 164/164 pass (log: `test-unit.log`).
- `npx tsc --noEmit -p tsconfig.app.json`: exit 0.
- `npx eslint` on the changed files: no output.

## Not done
- No behavior change and no other findings of the T-016 review.
- Not committed.
