# Receipt — T-016 Review track 2 (dynamic facets)

**Agent:** reviewer3   **Status:** done   **Attempt:** 1

## What changed
- Nothing in the code. The findings are in `.sdd/artifacts/T-016/review.md`.

## Acceptance criteria
- [x] The receipt lists no blocking findings. Verdict: Ready with nits (see review.md). The nits are not blocking.
- [x] `npx playwright test e2e/library-dynamic-filters.spec.ts` was run again: 2/2 pass (`e2e-rerun.log`). The first run had 1 failure from a Vite HMR page reload during parallel edits (`e2e.log`).

## Verification run
```
$ npm run test:unit                -> tests 164, pass 164, fail 0
$ npx tsx --test test/dynamicFacets.test.ts (T-018 version) -> pass 9, fail 0
$ npx eslint <track-2 + wiring files> -> no output
$ npx tsc --noEmit -p tsconfig.app.json -> exit 0
$ npx playwright test e2e/library-dynamic-filters.spec.ts -> 2 passed (rerun)
```

## Not done / deliberately deferred
- The nits in review.md (the `null` note text, a disjoint stored range, the outline comment, no test for the `null`-facet UI) are not fixed. A reviewer does not edit code.

## For the reviewer
- The metrics.ts <-> model.ts cycle is safe today, because the imports are used only inside function bodies. It is fragile.

## Follow-ups filed
- T-020 Break metrics.ts <-> model.ts import cycle: move facetedMetrics/displayRange to filters/facets.ts
