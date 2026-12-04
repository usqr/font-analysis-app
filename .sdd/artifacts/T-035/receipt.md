# Receipt — T-035 Fix PR 1 review findings and name the flaky unit test

**Agent:** pr1-fixes   **Status:** done   **Attempt:** 1
**Commit:** b6ff217

## What changed
1. FIXED: `e2e/compare-axes.spec.ts` covers equal versions after the load, one request for two versions, and the retry after a failed load.
2. FIXED: the two-version e2e test uses `id@700,id@wght:300`, so the old form sets a weight that is not the default.
3. DECLINED: two versions can show the same weight name (640 and 600). Plan Task 2 names `weightLabel`. A change is a design decision. Decide before PR 2 / PR 4.
4. DECLINED: no "Italic" in an axis label. The plan test fixes the text of `versionLabel`, and `versionStyle` uses it for versions with other axes. Same reason as 3.
5. FIXED: `src/components/CompareView.tsx`: the color comes from the position in the list again, as on master. A new e2e test covers it. With duplicates, the first one stays, so a color number can be skipped.
6. FIXED: `src/lib/compareEntries.ts`: `compareParam` encodes the URL value, but keeps `, : ; @` readable. The output for normal tags is the same. A new unit test covers `& # % +` and a space. It failed with the old code.
   `axesParam` (`fontInstance.ts`) is not changed, because `entryKey` uses it. A later caller that puts `axesParam` in a URL (plan Task 5) must encode it.

## Flaky unit test
- Name: "3,600 families take less than 10 ms per filter change" (`test/dynamicFacets.test.ts`).
- Cause: it compares wall-clock time with a limit. CPU load makes the median more than 10 ms. All other unit tests passed in each run.
- No added load: 3 runs at 0d9ec59, 0 failures (`unit-1..3.log`). The host load average was already about 9.
- With 24 busy loops on 16 CPUs: branch 0d9ec59 failed 4 of 4 (medians 19.1, 12.8, 10.4, 16.4 ms; `load-branch-*.log`). Master failed 3 of 3 (16.6, 15.7, 14.4 ms; `load-master-*.log`).
- It fails also on master, so the test was not changed. No limit was raised.
- T-024 did not record a test name. Its message (`assert.ok`, actual false) agrees with this test, but that it is the same failure is an inference.

## Acceptance criteria
- [x] Each finding is fixed or has a reason — 4 fixed, 2 declined.
- [x] The checks ran — results below, on the final code before the commit.

## Verification run
```
npx tsc -b              -> exit 0
npm run test:unit       -> 206 pass, 0 fail (unit-final.log)
npx eslint .            -> 33 errors, 0 warnings (count only, list not compared)
npm run build:pages     -> exit 0
npm run test:static     -> 7 passed
e2e/compare-axes.spec.ts  (1 worker) -> 5 passed
e2e/library-state.spec.ts (1 worker) -> 4 passed
```
The new e2e tests were not run against the old code or a mutated app.

## Not done / deliberately deferred
- Findings 3 and 4 (label design).
- The timing test (also on master).

## For the reviewer
`compareParam` encoding, and the skipped color number after a merge.

## Follow-ups filed
- None in the ledger. The label decision (3, 4) and the timing test need an owner.
