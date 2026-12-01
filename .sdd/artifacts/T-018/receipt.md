# Receipt — T-018 Flaky 10 ms timing test in dynamicFacets.test.ts

**Agent:** perf   **Status:** done   **Attempt:** 1

## Finding
Both causes were present. The failure was a partial real regression plus load.
- T-014 measured about 5 ms for each `facetedMetrics` call (3,600 families). After T-011 changed `matches`, the same call took a median of 7.7 ms alone (first runs 22 ms), and 10 ms with an exclude. Each `matches` call cost about 0.55 µs, and `facetedMetrics` made 4 x 3,600 calls.
- In the full `test:unit` run, the test files run in parallel. With the machine load, the mean of 10 runs went over 10 ms (T-011 saw 10-18 ms). The test used the mean after one warm-up run, so one slow run failed it.

## What changed
- `src/lib/filters/metrics.ts`: `facetedMetrics` makes one pass. Each family gets one `matches` call with the ranges removed. Then `failedRanges` makes a bit mask of the active ranges that the family fails. A family counts for metric i when no bit other than bit i is set. The behavior is the same: a family without metrics passes each range (as in `passesMetrics`), and `rangeActive` still uses the global extents. `withoutRange` and `facetOf` are removed.
- `test/dynamicFacets.test.ts`: a new equivalence test compares the one-pass result with the plain method (one `matches` call for each metric) on 4 filter sets. The sets include an exclude, a search and a family without metrics. The timing test now has 5 warm-up runs and uses the median of 21 runs, with the same 10 ms budget.
- `useDynamicMetrics.ts`: no change.

## Results (3,600 families, median)
| case | before | after | after, during a parallel test:unit |
|---|---|---|---|
| test filters | 7.7 ms | 2.6 ms | 3.8 ms |
| no filter | 8.0 ms | 3.2 ms | 4.0 ms |
| exclude | 10.1 ms | 3.1 ms | 4.7 ms |

The 10 ms budget on the median still finds a slowdown of about 3x or more.

## Acceptance criteria
- [x] `npm run test:unit` passes 3 runs in a row: 164/164, 3 times.

## Verification run
```
$ npx tsx --test test/dynamicFacets.test.ts   -> pass 9, fail 0
$ npm run test:unit  (x3)                    -> tests 164, pass 164, fail 0 (each run)
$ npx eslint src/lib/filters/metrics.ts src/components/library/useDynamicMetrics.ts test/dynamicFacets.test.ts -> no output
$ npx tsc -b --noEmit                        -> exit 0
```

## Not done / deliberately deferred
- `matches` itself (model.ts) is not optimized. It is outside this task's files. Each call still costs about 0.5 µs, mostly from the closures and the two `treePasses` loops in `passesCats`. The library list filter calls it once for each family, so the cost is about 2 ms.

## For the reviewer
- `failedRanges` uses `1 << i` over `METRICS` (4 items).

## Follow-ups filed
- none
