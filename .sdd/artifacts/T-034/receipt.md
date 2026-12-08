# Receipt — T-034 Review PR 4

**Agent:** review-pr4b   **Status:** done   **Attempt:** 2

## What changed
- `.sdd/artifacts/T-034/review-2.md`: 0 blocking findings, 4 new findings that are not blocking. No code changed.
- `receipt-1.md` is the receipt of attempt 1, kept as it was.

## Acceptance criteria
- [x] review.md covers the full branch diff and has 0 blocking findings — `review.md` covers the diff and keeps its old blocking finding. `review-2.md` shows that `1dc8101` fixed it.
- [x] The PR checks were run again, with real results below

## Verification run (at 1dc8101)
```
$ npm run test:unit    -> 243 pass, 0 fail
$ npx eslint .         -> 33 problems, the old baseline
$ npm run build:pages  -> exit 0
$ npm run test:static  -> 8 passed
$ npx playwright test e2e/compare-axes.spec.ts        -> 21 passed (e2e-compare-2.log)
$ npx playwright test e2e/visual-measurements.spec.ts -> 22 passed (e2e-visual-2.log)
```
- The e2e runs used the API server on :3001 that already ran from this repo. I started Vite on :5173 and stopped it.
- The header probe ran after the e2e tests, for 3 fonts at 9 widths. The script and the images are in the session scratchpad.

## Not done / deliberately deferred
- The full e2e run. `T-043/e2e.log` shows 123 passed, 2 failed (contrast-debug, stroke-diagnosis: known). I read the end of that log only.
- `test:variable`, the macOS baselines, a screen reader, the light theme.

## For the reviewer
- The T-031 label deviation needs a report to the user.

## Follow-ups filed
- None
