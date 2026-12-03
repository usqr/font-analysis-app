# Receipt — T-021 Axis values in the Compare model

**Agent:** axes-model   **Status:** done   **Attempt:** 1

## What changed
Commit 7bef450 on feat/compare-axes.
- `src/lib/fontInstance.ts` — adds `axesParam`, `parseAxesParam`, `canonicalAxes`, and the shared helper `validAxes`.
- `src/lib/compareEntries.ts` — `CompareRef.axes` replaces `wght`. The old URL form and the old stored form are still inputs.
- `src/lib/familyFaces.ts`, `src/components/LibraryView.tsx` — `CompareOption.axes` replaces `wght`.
- `src/components/CompareView.tsx` — reads `ref.axes?.wght` (Task 2 changes the rest).
- 3 test files — the plan tests, plus tests for rounding, bad tags, and bad stored axes.

## Acceptance criteria
- [x] Plan Task 1 tests pass, including bad axis parts and the old id@700 form — 31 of 31 pass. The new tests failed before the implementation.
- [x] npx tsc -b passes — exit code 0

## Verification run
```
$ npx tsx --test test/compareEntries.test.ts test/fontInstance.test.ts test/familyFaces.test.ts
tests 31, pass 31, fail 0
$ npx tsc -b
exit 0
$ npm run test:unit
tests 201, pass 201, fail 0
$ npx eslint .
33 problems (33 errors, 0 warnings) — same as the baseline
```

## Not done / deliberately deferred
- No browser test, `build:pages` or `test:static` ran. Plan Task 1 does not ask for them.
- CompareView does not use axes other than `wght` until Task 2.

## For the reviewer
- `parseVersion`: text without ":" and ";" is the old weight form.
- The plan permits "#", "&", "%" and "+" in tags. `LibraryView` puts `compareParam` in the URL without encodeURIComponent (old code). Such a tag would break the URL. No such tag is known to be in the DB (not checked).

## Follow-ups filed
- None
