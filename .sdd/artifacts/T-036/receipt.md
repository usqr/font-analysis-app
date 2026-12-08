# Receipt — T-036 Fix PR 2 review findings

**Agent:** pr2-fixes   **Status:** done   **Attempt:** 1

Branch `feat/axis-controls`, commit 9467a46.

## Findings
- B1 fixed: `AnalysisPanel.tsx` gives `allAxisValues` to the Glyphs grid.
- B2 fixed: `useAxesUrl.ts` holds the last written value in a ref that works one time. The history state mark is removed.
- N1 fixed: `useLibraryFont.ts` parses before `setLib`.
- N2 fixed: `matchInstance` returns an index (-1 for none). `readInstances` adds the differing values to equal names. This changes the signature that the plan (step of T-025) gives: a string or null. No other code uses it.
- N3 fixed: `usePreviewText` holds the text and the size in `AnalyzeView`. They now also stay when a different font opens.
- N4 fixed: the axis bar of the Glyphs tab shows `GlyphsVaryNote`.
- N5 declined: the plan asks for `disabled`, and the tab order is kept in Chromium.
- N6 fixed: a test for the `location.href` guard.
- N7: `AGENTS.md` names the darwin baseline as out of date. The image needs a Mac, so it is not made again.
- N8 fixed: the font and URL hooks are in `useAnalyzedFont.ts`. `AnalyzeView.tsx` has 120 lines, as before. The added note and preview use the lines that the hook removed.

## Each new test on the old code
- B1 "draws every axis": FAILED, the value was `normal`; expected SOFT 0, WONK 1, opsz 9, wght 900.
- B2 "Back to an entry that the app wrote": FAILED, 400; expected 520.
- N1 damaged file: FAILED, `wght:640`; expected null.
- N2: e2e FAILED (1 different label of 5). Unit: 3 failed (names, and index instead of name). "equal names of equal values" passes on the old code; it guards the new helper.
- N3, N4: FAILED.
- N6: passes with the guard. With the guard removed, it FAILED (`?axes=wght%3A520`). The first form of this test passed without the guard, because it did not wait for the delayed write. It now waits for the analysis.

## Verification run
- `npm run test:unit`: pass 217, fail 0 (dynamicFacets timing passed)
- `npx eslint .`: 33 errors, 0 warnings
- `npm run build:pages`: built
- `npm run test:static`: 7 passed
- `e2e/analyze-axes.spec.ts`: 23 passed
- `e2e/visual-measurements.spec.ts -g "weight axis"`: 6 passed, no baseline changed. The 16 contrast screenshots did not run.
- `e2e/compare-axes.spec.ts`: 4 passed, 1 FAILED in the first run ("a file loads one time ... after a failed load").

## The compare-axes failure
It is intermittent. The same test also failed on an export of 703a172 (the commit before this task), served by its own Vite:
- 703a172: 2 failures in 52 runs (0/12, 1/20, 1/20).
- This branch: 6 failures in 50 runs (1/1, 0/4, 1/5, 1/20, 3/20).
The load average was 10 to 14. The failure exists before this task, but the rates are not proof that they are equal. The Compare view does not import a file that this task changed, except `readAxes` (unchanged). The cause was not examined. The test was not changed.

## For the reviewer
- `written` in `useAxesUrl.ts`: if a write changes nothing, the ref stays until the next parameter change.
- If a link gives a value that clamps to the present value, the URL keeps the form of the link. This was so before.

## Follow-ups filed
- The flaky compare-axes test (see the ledger).
