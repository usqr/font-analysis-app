# Receipt - T-027 Second review of PR 2

**Agent:** review-pr2b   **Status:** done   **Attempt:** 2

0 blocking and 4 non-blocking findings: `review-2.md`. The first review is `review.md`. No code changed, no commit made.

## Acceptance criteria
- [x] review.md covers the full branch diff (first review, at 703a172). review-2.md covers the 2 commits after it and has 0 blocking findings.
- [x] The PR checks were run again

## Verification run (worktree of 813b9ea)
- `npm run test:static` (full log: `static-run-1.log`): exit 1, 6 passed, **1 failed**: "compare shows two weights of a variable font from the tray" (`static-build.spec.ts:78`, click at line 83). A pass of all 7 was not seen in this review.
- The failing test, 12 repeats: 813b9ea 9 passed, 3 failed (`static-repeat-813b9ea.log`). 8d47f04 11 passed, 1 failed (`static-repeat-8d47f04.log`). Load average about 12.
- `e2e/analyze-axes` and `e2e/compare-axes`: 28 passed
- New tests on the old source 703a172 (`regression-on-703a172.log`): 6 failed, 17 passed. Unit file: 3 failed.
- `npm run test:unit`: pass 217, fail 0. `npx eslint .`: 33 errors, 0 warnings. `npx tsc -b`: exit 0. `npm run build:pages` at 8d47f04: exit 0. At 813b9ea, the static run built it.
- Not run: `e2e/visual-measurements.spec.ts`.

## Processes and files
- The API on port 3001 was already running. It was used, and it was not stopped.
- My own servers and worktrees (head, old, base) are removed. Logs stay in the scratchpad folder `t27b`.
- The worktrees had a link to `node_modules`, so `tsc -b` changed the ignored `node_modules/.tmp/*.tsbuildinfo` files. This is outside the permitted folders.

## Follow-ups filed
- T-038: the flaky static test.
