# Receipt — T-033 Edit, duplicate and stacked layout in Compare

**Agent:** compare-edit   **Status:** done   **Attempt:** 1

## What changed
Commit `d35b469` on `feat/compare-versions`.
- New in `src/components/compare/`: `useCompareRefs.ts`, `parsedFonts.ts`, `VersionEditor.tsx`, `FontList.tsx`, `StackedStage.tsx`, `SampleText.tsx`.
- Changed: `CompareView.tsx`, `ComparePanel.tsx`, `CompareStage.tsx`, `MetricsTable.tsx`, `types.ts`, `useCompareAnalysis.ts`, `compare.css`, `AGENTS.md`.
- `compareEntries.ts`: `replaceRef`, `duplicateRef`. `comparedFont.ts`: `editedEntry`, and `versionStyle` (see below).
- Tests: `compareEntries.test.ts`, `comparedFont.test.ts`, `e2e/compare-axes.spec.ts` (8 new), `e2e-static/static-build.spec.ts` (a duplicate in the hash route).

## Acceptance criteria
- [x] e2e/compare-axes.spec.ts passes: duplicate, edit, reload, focus, Stacked — 18 passed
- [x] The four PR checks pass; AGENTS.md is updated

## Verification run (logs in this directory)
```
Before the code: the 2 unit files failed (missing exports); the 8 new e2e tests failed (e2e-before.log)
$ npm run test:unit    -> 242 pass, 0 fail (unit.log)
$ npx eslint .         -> 33 problems, the old baseline (eslint.log)
$ npm run build:pages  -> exit 0 (pages.log)
$ npm run test:static  -> 8 passed (static.log)
$ playwright e2e/compare-axes.spec.ts -> 18 passed (e2e.log)
$ playwright library-state + compare-axes -> 22 passed (e2e-2.log)
```
- The source changed while the last tests of the e2e-before run were in progress. Thus the failures of tests 7 and 8 there are weak evidence.
- A first full e2e run had 1 failure: "a link to the tray while the URL has edits shows the tray and does not change it". The test expected a `key` that its own seed data did not have. The assertion now compares the labels.
- Screenshots of Overlay and Stacked with 5 fonts, after a real mouse drag, were examined. There were no console errors.
- The e2e runs used an API server on :3001 that already ran from this repo.

## Not done / deliberately deferred
- The other e2e specs (analyze, library features, visual measurements) did not run.
- The time of a drag was not measured. `ComparePanel` is still longer than 40 lines, as before.

## For the reviewer
- The row ids are a counter, not the list position. A position would move `hidden` and the baseline when the user duplicates a row.
- The tray changes at once, and only the URL waits 80 ms. The tray entries after the fifth one stay. URL edits of the last 80 ms are lost if the user leaves the page.
- `duplicateRef` has more candidates after the middle (25%, 75%, the other end), because the plan does not define that case. It drops a default value other than `wght`, so that the key is canonical.
- `versionStyle` (an earlier task) gave "Medium" for 491 and for 500. Now only multiples of 100 up to 900 have a name, as the spec says for labels. A slanted file at 640 shows "wght 640" without "Italic".
- The label of an edited tray entry uses `Italic`/`Oblique` of the subfamily, but no width name.
- Duplicate uses the first axis with a range. "Equal versions merge on load" also applies to a link or Back that changes the parameter.
- The error note counts the rows after the merge.

## Follow-ups filed
- None
