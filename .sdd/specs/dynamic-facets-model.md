# Dynamic metric facets (model)

**Ledger ID:** T-014   **Agent:** general-purpose   **Depends on:** T-002

## Goal
Calculate the metric extents and values from the families that the other filters let through (standard faceted search).

## Context
- `src/components/HistogramFilter.tsx` and `src/lib/histogram.ts` take the extent and the values from the whole library (`useFamilyFacts.ts`, `metricsData`). Nothing reacts to other filters today.
- Track 2 owns `src/lib/filters/metrics.ts`, `AdvancedFilters` and `HistogramFilter` (see `.sdd/specs/filter-seams.md`).

## Change
- New `facetedMetrics(facts, filters, globalExt)` in `filters/metrics.ts`. For each metric, it gives the extent and the values over the families that pass each filter except the range of that metric.
- `rangeActive` and the chips still use the global extents, so a chip does not disappear when the data becomes smaller.
- A stored range wider than the dynamic extent is clamped for the display only.
- An empty set or a set with one value gives `null`.
- New memoized hook `useDynamicMetrics.ts`.
- With about 3,600 families, one filter change must take less than 10 ms.

## Out of scope
The UI (T-015). Dynamic counts in the category tree.

## Acceptance criteria
- [ ] `test/dynamicFacets.test.ts` covers: the metric's own range is ignored; another metric's range makes the result smaller; the category filter makes the result smaller; clamping; an empty set.
- [ ] `npm run test:unit` passes.

## Verification
```bash
npm run test:unit
```
