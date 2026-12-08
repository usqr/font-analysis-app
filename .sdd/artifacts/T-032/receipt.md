# Receipt — T-032 Compare metrics, baseline and differences

**Agent:** compare-metrics   **Status:** done   **Attempt:** 1

## What changed
Commit `6136dfd` on `feat/compare-versions`.
- `src/lib/compareMetrics.ts` (new): `compareRows`, `cellDiff`.
- `src/lib/axisSweep.ts`: `measureValues(font)` comes out of `measureSample`. The behavior is the same.
- `src/components/compare/`: `MetricsTable.tsx`, `useCompareAnalysis.ts`, `Dot.tsx` (new), `ComparePanel.tsx`. `types.ts` did not need a change.
- `src/styles/compare.css`, `AGENTS.md`, `test/compareMetrics.test.ts` (new), `e2e/compare-axes.spec.ts` (2 new tests, 1 wait).

## Acceptance criteria
- [x] test/compareMetrics.test.ts passes, including different UPMs and null — 6 pass
- [x] npx tsc -b passes

## Verification run
```
Before the code: test/compareMetrics.test.ts failed
$ npx tsx --test test/compareMetrics.test.ts -> 6 pass, 0 fail
$ npx tsc -b        -> no errors
$ npx eslint .      -> 33 problems (the old baseline)
$ npm run test:unit -> 5 runs: 4 x 234 pass, 1 x 233 pass / 1 fail
$ npx playwright test e2e/compare-axes.spec.ts -> 10 passed
$ npm run build:pages -> built;  npm run test:static -> 8 passed
```
- The one unit failure occurred in the run before the commit. That run did not record the test name. The next 3 runs on the same code passed. The load average was about 9.5, so the known dynamicFacets time limit is probable, but this is not proved.
- Screenshots of 2 and 5 fonts were examined before the last small CSS change (the select font) and the Tab stop.

## Not done / deliberately deferred
- The other e2e specs did not run. No test covers the "…" state, a removed baseline, or a failed measurement.

## For the reviewer
- An old e2e test ("two versions of one font go to Compare") was not reliable: 1 of 8 runs failed. It read the stage before the fonts loaded, because the title shows the count earlier. It now waits for the two texts. No assertion was removed.
- UPM is a unit row, so it shows no difference if the UPMs differ. Glyphs is not a unit row.
- The "(font units)" title text moved to a hint, because the ratio rows are not in font units.
- Differences use the values before they are rounded, as in the Axes tab. The last digit can thus differ from the displayed values.
- With 5 fonts at the default panel width, the table scrolls horizontally.
- Task 10: the baseline is stored by entry key, and an axis edit changes the key. Use the row id there, else an edit of the baseline resets it to "None". The measurements run on each change of `fonts`, so limit them during a drag.

## Follow-ups filed
- None
