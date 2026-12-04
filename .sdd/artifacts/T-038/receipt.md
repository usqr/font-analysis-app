# Receipt — T-038 Flaky static test "compare shows two weights"

**Agent:** flake-static   **Status:** done   **Attempt:** 1

## Root cause: test, not product
1. The test hovers a tile. Its panel slides up for 200 ms (`--dur-in`).
2. The test clicks "Compare" at once. Playwright finds that the button moves ("not stable") and tries again.
3. On each try, Playwright scrolls to a different edge (`playwright-core/lib/server/dom.js:318`): default, end, center, start.
4. Under load, the fourth try (start) is the first one with a stable button. It scrolls `.lib-content` to 335, and the tile goes away from the pointer.
5. Playwright then moves the mouse to the old place of the button, over a different tile. The panel is closed and has `pointer-events: none`. The later tries cannot open it.

A person moves the pointer with the button and does not scroll. The product does what its CSS says.

## Evidence
- Instrumented copy of the test (`inst.spec.ts.txt`: each state, mouse and scroll event), 8 workers, load 11 to 20:
  - 813b9ea: 3 failed of 40. master (d432d6b): 3 failed of 60. Samples are too small to compare the rates. Thus the defect is not from this branch.
  - All 6 failures have the same first scroll: 335 (checked in the trace of each one). Traces: `trace-fail-head.txt`, `trace-fail-master.txt`, `trace-ok-head.txt`.
- Duration of the transition changed in the page, instrumented copy, 4 workers, 12 runs each: 1 ms 0 failed, 200 ms 0, 300 ms 3, 500 ms 0, 800 ms 0, 1200 ms 0. Only 300 ms puts the stable button on the fourth try.
- The full test at 300 ms, 8 workers: old test 10 failed of 24 (`old-slow.log`), new test 0 failed of 24 (`new-slow.log`).
  These copies had a limit of 30 s in place of 60 s.

## What changed
- `e2e-static/static-build.spec.ts` (commit be8d677): after the hover, the test expects the panel to be at `transform: none`. This is one more assertion. There are no retries, longer limits or weaker assertions.

## Acceptance criteria
- [x] 20 of 20 repeats under load: 100 passed of 100 (8 workers, load 14 to 22, `new-100x.log`). With the 300 ms transition: 24 of 24.
- [x] Root cause with evidence: see above.

## Verification run
- `npm run test:unit`: first run 216 passed, 1 failed (the known dynamicFacets 10 ms limit). The 100x run used the CPU at that time. Second run without it: 217 passed, 0 failed (`unit-2.log`).
- `npx eslint .`: 33 old errors, 0 warnings.
- `npm run build:pages`: built.
- `npm run test:static`: 7 passed (`static.log`). The 100x run was also active.
- `e2e/compare-axes.spec.ts` and `e2e/analyze-axes.spec.ts`: 28 passed of 28 (`e2e.log`).

## Findings of review-2.md
- R1: this task.
- R2 declined: from code reading only, no known way to reproduce it, so no regression test can fail first. A fix by `location.key` makes each navigation to the same URL look external. That can discard a value that waits for its write.
- R3 declined: the page has no error state for a font that does not load. That is new UI, and the heading was the same on 703a172. Filed as a task.
- R4 declined: no effect on the axes, and a test fixes the labels on purpose.
Thus no product file changed.

## For the reviewer
- The wait is on `transform`. The opacity uses the same duration.
- The images of the old failures came from `scratchpad/t27b` of T-027. They were not read. The traces here are new.
- One combined cleanup command was denied by the rm safety check (variable in the path) and did not run. I removed the same scratch items with literal paths, which the check names as the safe form. Both worktrees and the t38 scratch folder are removed. `google-fonts/` and `node_modules/` of the repo are intact (only symlinks to them were removed).

## Follow-ups filed
- Wait for the open hover panel in library-state and library-features e2e (same pattern of hover and click; not seen to fail).
- Show an error in Analyze if a font does not load (R3).
