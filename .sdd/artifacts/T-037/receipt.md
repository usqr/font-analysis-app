# Receipt — T-037 Flaky "a file loads one time" test

**Agent:** flake-load   **Status:** done   **Attempt:** 1

Commit 813b9ea on `feat/axis-controls`. The task has no spec and no acceptance criteria. The brief gave the criteria.

## Root cause: the test
The test waited only for the URL after the click on Library. The URL changes before React renders the Library. Under load, `goBack()` ran before that render. React then never unmounted Compare, so Compare kept its failed state and did not load again. The x-height check then timed out (0 cells).

The product did not load a file more than one time in any instrumented run.

## Evidence (instrumented copy of the test, 30 runs, 4 workers, load 11 to 13)
- 7 failed, 23 passed.
- The 7 failures (repeats 5, 6, 8, 10, 13, 19, 20) are exactly the 7 runs without `GET /api/database`. The Library sends this request when it mounts.
- In these 7 runs, the page shows "2 of 2 fonts did not load" and there are 0 requests after the reset. In the 23 others there is 1.
- Probe: click and `history.back()` in one script. 7 of 8 failed with the same symptom, and 1 rendered the Library and passed.
- The T-036 failures have no stored log, so it is not proved that all of them had this cause. No other failure mode was seen.

## What changed
- `e2e/compare-axes.spec.ts`: wait until `.compare-page` is gone before `goBack()`. No retry and no longer timeout. `expect(requests).toBe(1)` is the same.

## The test is not weaker (mutated copy of the product, own Vite)
- No mutation: passed.
- No cache: failed, received 4, expected 1.
- A failed load stays in the cache: failed.

## Verification run
- The test after the fix: 100 passed of 100 (2 x 50, 4 workers, load 11 to 16).
- `npm run test:unit`: pass 217, fail 0.
- `npx eslint .`: 33 errors (old), 0 warnings.
- `e2e/compare-axes` and `e2e/analyze-axes`: 28 passed.
- `npm run test:static`: first run 6 passed of 7. Its log was cut, so the failed test and its cause are not known. Second run: 7 passed. The commit changes only an e2e spec that this suite does not run. Some of its tests load fonts from a CDN.

## Not done
- The one-time `test:static` failure was not examined. No task was filed for it.
- If a user goes to the Library and back before React renders it, Compare keeps its error note. Compare never unmounted in this case. The product was not changed.
- A one-load check of the parse count was not added. The test counts requests only.
