# Receipt — T-028 Axis sweep functions

**Agent:** sweep-lib   **Status:** done   **Attempt:** 1

## What changed
Commit `408373a` on `feat/axis-sweep` (from `feat/axis-controls` at `9e652a8`).
- `src/lib/axisSweep.ts` — new: `SweepMetric`, `SweepPoint`, `sampleStops`, `measureSample`, `sweepSummary`, `lineSegments`.
- `test/axisSweepLib.test.ts` — new: 7 tests.

## Acceptance criteria
- [x] `test/axisSweepLib.test.ts` passes; null values give gaps — 7 of 7 pass. The test `lineSegments starts a new segment after a null` checks the gaps. The test failed first (`ERR_MODULE_NOT_FOUND`).
- [x] `npx tsc -b` passes — exit code 0.

## Verification run
```
$ npx tsx --test test/axisSweepLib.test.ts
pass 7, fail 0
$ npx tsc -b
exit 0
$ npm run test:unit
tests 224, pass 223, fail 1
✖ 3,600 families take less than 10 ms per filter change
$ npx eslint .
33 problems (33 errors) — the old baseline, none in the new files
```
The full unit run was NOT green. The one failure is the known `dynamicFacets` time limit under load.
`npx tsx --test test/dynamicFacets.test.ts` alone, later: 9 pass, 0 fail (load average 9.5). The failure is thus not stable.

## Not done / deliberately deferred
- `npm run build:pages` and `npm run test:static` did not run. The plan requires them for each PR; they are not in the checks of this task.
- No worker or UI (Task 7).

## For the reviewer
- `weight` is `fillRatio` (0 to 1), not `fillPercentage`. The plan does not name the field. `fillRatio` is the same unit as the library metric.
- `xHeight` is in font units (Akshar at wght 700 gives 520, as in the plan).
- A value that is not finite becomes null, for example a ratio of a glyph without a height. No test covers the zero-height case.
- The plan says that `change` is "null-safe". The type of `change` is `number`, because `sweepSummary` gives null when there is no value.
- One sample of Akshar takes about 0.4 s in the test under load, so 11 samples can take some seconds. Task 7 uses a worker.

## Follow-ups filed
- None
