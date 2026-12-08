# Receipt — T-043 Fix PR 4 review findings

**Agent:** pr4-fixes   **Status:** done   **Attempt:** 1

## What changed (commit 1dc8101)
- `src/styles/analyze.css`: below 1400 px, the header actions use smaller buttons and gaps. Above 900 px, the action notes are below the buttons, out of the layout. This fixes the blocker.
- `AddToCompare.tsx`, `AnalyzeView.tsx`: the button reads the list again after the write and shows a reason if the entry is not there. The condition moved out of `AnalyzeView`.
- `src/lib/comparedFont.ts`: `versionStyle` keeps the slant ("Italic wght 640").
- `MetricsTable.tsx`, `CompareStage.tsx`, `CompareView.tsx`: the table header, the overlay name and "Labels show" name the style.
- Tests: `test/comparedFont.test.ts` (slant, static width name), `e2e/compare-axes.spec.ts` (header height with and without a full tray, blocked storage, names).

## Acceptance criteria
- [x] visual-measurements passes with the baselines unchanged — run two times, no snapshot file changed
- [ ] All PR checks pass; each fixed finding has a test — the four PR checks pass. The full e2e run has 2 failures that AGENTS.md lists as known. The move of the `AnalyzeView` condition has no new test (refactor).

## Verification run (logs in this directory)
```
npm run test:unit    -> 243 pass, 0 fail
npx eslint .         -> 33 problems, the old baseline
npm run build:pages  -> exit 0
npm run test:static  -> 8 passed
npx playwright test e2e/compare-axes.spec.ts e2e/visual-measurements.spec.ts -> 43 passed (no log)
npx playwright test  -> 123 passed, 2 failed: contrast-debug, stroke-diagnosis (localhost:5175)
```
- The new tests were red first, except the width name test. It passes on the old code, because it only covers a gap.
- The e2e runs used the API server on :3001 that already ran, and a Vite server on :5173 that I started and stopped.
- All checks ran on the tree before the commit. The commit holds the same files.

## Not done / deliberately deferred
- The label deviation of T-031 (the orchestrator must report it to the user), the width name after an edit in `editedEntry`, the main-thread measurement time, the flush of an edit at unmount, the length of `ComparePanel`.
- Missing tests for "...", a baseline that goes away, `safeValues` and different UPMs in the browser.
- A name that is much longer than "Playfair Display" can still wrap at 1280 px.
- `test:variable` and the macOS baselines did not run.

## For the reviewer
- The note with `position: absolute` in `.head-actions`, when the actions wrap to two lines (901 px to about 1200 px). I checked only 1280 px.

## Follow-ups filed
- None
