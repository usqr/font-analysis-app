# Receipt — T-024 Review PR 1 (feat/compare-axes)

**Agent:** review-pr1   **Status:** done   **Attempt:** 1

## What changed
- Nothing in the code. `review.md` and this receipt are new.

## Acceptance criteria
- [x] review.md covers the full branch diff and has 0 blocking findings — 6 non-blocking findings.
- [x] The PR checks were run again — they pass on the last run. Two checks failed at first (see below).

## Verification run
```
$ npx tsc -b                                  -> exit 0
$ npx playwright test e2e/compare-axes.spec.ts e2e/library-state.spec.ts (2 workers, parallel with other checks)
   5 passed, 1 failed: library-state.spec.ts:34 "Test timeout of 60000ms exceeded"
   compare-axes: 2 of 2 passed
$ npx playwright test e2e/library-state.spec.ts --workers=1  -> 4 passed (the :34 test took 30.7 s)
$ npm run test:unit                           -> run 1 FAILED (parallel with other checks), runs 2-4: 205 pass, 0 fail
$ npx eslint .                                -> 33 errors, 0 warnings (baseline)
$ npm run build:pages                         -> exit 0
$ npm run test:static                         -> 7 passed
```
- Unit run 1: my output shows one assertion (`assert.ok`, actual false), but not the test name. The timing test in `test/dynamicFacets.test.ts:104` is the probable cause, because I ran checks at the same time. This is an inference.
- Load average was 9 to 13. The timeout in library-state is probably also from the load. I did not run it on `master`.
- Mutation (scratch copy): no old-form parse -> 2 unit tests fail, 16 pass.
- Browser probe (scratch script, dev server, Akshar):
```
id@700                    -> 1 font, Bold, x-height 520
id@9000,id@700            -> 1 font (merged), x-height 520
id,id@300                 -> 1 font (merged), x-height 500
id@640,id@600             -> 2 fonts, both "Akshar SemiBold", x-height 517 and 515
id@CTRS:50;wght:700,id@700 -> 2 fonts, "wght 700 · CTRS 50" and "Bold"
```
No page or console error in the five cases.

## Not done / deliberately deferred
- No visual, library-features or other library specs.
- No check of fonts other than Akshar in the browser, and no screenshot examined.

## Side effects
- `build:pages` and `test:static` wrote `dist/`, and Playwright wrote `e2e/test-results/` (both gitignored).
- I started a dev server for the probe. My first kill did not stop its children. I stopped them by PID after I checked the start time and the session. Ports 5173 and 3001 are free again.

## For the reviewer
- The flaky checks above. Run them one at a time.

## Follow-ups filed
- None
