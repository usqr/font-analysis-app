# Receipt — T-023 Compare regression in the browser

**Agent:** compare-e2e   **Status:** done   **Attempt:** 1

## What changed
Commit 0d9ec59 on feat/compare-axes.
- `e2e/compare-axes.spec.ts` — new: two versions of Akshar, and a damaged URL.
- `AGENTS.md` — "Stored UI state": the key form, the metrics of each version, the tests.
- `e2e-static/static-build.spec.ts` line 90 — **outside the file list of plan Task 3.** See "For the reviewer".

## Acceptance criteria
- [x] e2e/compare-axes.spec.ts passes: two versions, and a damaged URL — 2 of 2 pass.
- [x] The four PR checks pass; AGENTS.md is updated — they pass, but test:static failed at first (see below).

## Verification run
```
$ npx playwright test e2e/compare-axes.spec.ts e2e/library-state.spec.ts -> 6 passed
$ npm run test:unit    -> tests 205, pass 205, fail 0
$ npx eslint .         -> 33 errors (the baseline), none in the new spec
$ npx tsc -b           -> exit 0
$ npm run build:pages  -> exit 0
$ npm run test:static  -> first run: 6 passed, 1 failed; after the line 90 change: 7 passed
```
The new spec also ran on the client code of 749d35c (before PR 1), in a scratch copy:
- The two-version test fails there: x-height 500 and 500, not 500 and 520. Thus it detects the bug.
- The damaged-URL test passes there. Thus it is a regression guard, not proof of a fix.

## Not done / deliberately deferred
- `library-features`, the other library specs, and the visual specs did not run. The spec does not list them.
- No person looked at the drawn result.

## For the reviewer
- The static test expected the old URL form (`[^,]+@\d+`). It failed from commit 7bef450 (T-021); T-021 and T-022 did not run this check.
  The approved plan gives the new form (Global Constraints; the Task 1 test expects `b@wght:700`), so the app is correct.
  The test now expects `@wght:\d+` for both fonts. It is as strict as before. The plan did not name this file, so please confirm the change.
- The browser serializes `font-variation-settings` with double quotes. The test accepts both quote types, and also asserts the axis values.

## Follow-ups filed
- None
