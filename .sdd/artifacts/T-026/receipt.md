# Receipt — T-026 Axis values in the Analyze URL

**Agent:** analyze-url   **Status:** done   **Attempt:** 1

Branch `feat/axis-controls`, commit 703a172.

## What changed
- `src/components/analyze/useAxesUrl.ts` (new) — `useUrlAxes` reads the parameter for the loader through a ref. `useAxesUrl` writes it with `replace` after 80 ms.
- `src/components/analyze/useFontAnalysis.ts` — `load(data, stored?, axes?)`, and `AXIS_DEBOUNCE_MS` is exported.
- `src/components/AnalyzeView.tsx` — uses the two hooks.
- `e2e/analyze-axes.spec.ts`, `AGENTS.md`.

## Acceptance criteria
- [x] e2e/analyze-axes.spec.ts passes: open, reload, reset, other font — 16 passed
- [x] The four PR checks pass; AGENTS.md is updated

## Verification run
- Before the implementation: 7 of the first 8 URL tests failed. The "does not load" test passed, because it checks that nothing is written. The same-font link test was written with the implementation and was not seen to fail.
- `npm run test:unit`: pass 215, fail 0 (dynamicFacets timing passed)
- `npx eslint .`: 33 errors (the old ones)
- `npm run build:pages`: built
- `npm run test:static`: 7 passed (no static test checks the axes parameter)
- `npx playwright test` analyze-axes, compare-axes, library-features: 39 passed
- The API on port 3001 was a server that was already running from this repo. It was not started or stopped here.
- `e2e/visual-measurements.spec.ts` was not run.

## Not done / deliberately deferred
- The browser shows the parameter percent-encoded (`wght%3A640`), because the plan specifies `setSearchParams`. The readable form of the design is also an input.

## For the reviewer
- One addition beyond the plan steps: if the URL of the same font changes without a page load (pasted hash link in the static build, Back), the URL wins. The write marks its history state so that it does not look like such a change.
- The write is skipped if `location.href` changed after the effect. Thus a pending write does not undo a navigation. No test covers this guard.
- After a failed load, the old font stays visible. The `lib.meta.id === fontId` gate stops a write of its values to the new URL.
- `AnalyzeView` was already longer than 40 lines and grew by 5 lines.

## Follow-ups filed
- none
