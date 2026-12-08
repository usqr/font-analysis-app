# Receipt — T-029 Sweep worker and Axes tab

**Agent:** axes-tab   **Status:** done   **Attempt:** 1

## What changed
Commit `a843c8e` on `feat/axis-sweep`.
- `src/lib/axisSweep.worker.ts`, `analyze/useAxisSweep.ts`, `analyze/AxesView.tsx`, `analyze/SweepChart.tsx` — new.
- `types/index.ts`, `useLibraryFont.ts`, `FontUploader.tsx` — `FontData.bytes`, tab id `axes`.
- `AnalysisPanel.tsx`, `AnalyzeView.tsx`, `summaryStats.ts`, `analyze.css` — the tab; "Export Image" is disabled there.
- `AnalysisSide.tsx` — not in the file list of the plan. It hides "Results" on this tab, because it would say "No data available".
- `format.ts` + test — `signedFixed` for the Change column.
- `e2e/analyze-axes.spec.ts` (6 new tests), `e2e-static/static-build.spec.ts` (1 new test: the worker runs), `AGENTS.md`.

## Acceptance criteria
- [x] e2e/analyze-axes.spec.ts passes — 29 of 29. Only the first new test ran before the implementation, and it failed (no tab).
- [ ] The four PR checks pass with the worker; AGENTS.md is updated — three pass, and AGENTS.md is updated. `test:unit` had 1 failure (the known time limit, see below).

## Verification run
```
$ npx playwright test e2e/analyze-axes.spec.ts   -> 29 passed
$ npm run test:unit                              -> tests 225, pass 224, fail 1
    "3,600 families take less than 10 ms per filter change" (dynamicFacets, known under load; load average about 10)
$ npx tsx --test test/dynamicFacets.test.ts      -> alone, later: pass 9, fail 0
$ npx eslint .                                   -> 33 problems (the old baseline)
$ npm run build:pages                            -> built; dist/assets/axisSweep.worker-*.js exists
$ npm run test:static                            -> 8 passed (also the worker test)
```
The full unit run was NOT green.
All checks ran on the final code. Only AGENTS.md changed after them. tsc and eslint ran again before the commit.

## Not done / deliberately deferred
- "Export JSON" on this tab exports the results of the last measured tab. The Glyphs tab already does the same. Axis changes on this tab do not measure again.
- A constructor of `Worker` that throws synchronously is not caught. Only the `error` event shows the message.
- The other e2e specs, `visual-measurements` included, did not run. Its screenshots show the stage only, without the tab bar.
- The e2e test of the error case uses a fake Worker. No test stops a real worker in the middle of a sample.

## For the reviewer
- `useAxisSweep`: a result shows only if its bytes, axis and key agree with the current request.
- `AnalyzeView`: `setActiveTab('contrast')` during the render, for a static font that loads on the Axes tab. `AxesView` needs one axis at least.
- A change of a different axis empties the charts until the first sample arrives.
- `AnalyzeView` was already longer than 40 lines, and it is now a few lines longer.

## Follow-ups filed
- None
