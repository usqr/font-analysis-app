# Receipt — T-034 Review PR 4

**Agent:** review-pr4   **Status:** review   **Attempt:** 1

## What changed
- `.sdd/artifacts/T-034/review.md`: 1 blocking finding, 9 not blocking. No code changed.

## Acceptance criteria
- [ ] review.md covers the full branch diff and has 0 blocking findings — the diff is covered, but there is 1 blocking finding
- [x] The PR checks were run again, with real results below

## Verification run (logs in this directory, `*.log` is in `.gitignore`)
```
$ npm run test:unit    -> 242 pass, 0 fail (unit.log)
$ npx eslint .         -> 33 problems, the old baseline (eslint.log)
$ npm run build:pages  -> exit 0 (pages.log)
$ npm run test:static  -> 8 passed (static.log)
$ npx playwright test e2e/compare-axes.spec.ts -> 18 passed (e2e-compare.log)
$ npx playwright test  -> 116 passed, 6 failed (e2e-all.log)
  4 in visual-measurements.spec.ts: the blocking finding
  contrast-debug, stroke-diagnosis: localhost:5175 refused, known in AGENTS.md
$ the 4 visual tests, --repeat-each 2, HEAD -> 8 failed (e2e-visual-rerun.log)
$ the 4 visual tests, feat/axis-sweep       -> 4 passed (e2e-visual-base.log)
```
- The e2e runs used the API server on :3001 that already ran from this repo. The base run thus used the server code of HEAD (the PR does not change `server/`).
- A browser probe checked blocked storage and the names in Compare. The probe and the base copy are in the session scratchpad.
- During the full e2e run, the probe and the timing script also ran. The 4 failures occur without them too.

## Not done / deliberately deferred
- `npm run test:variable` and the macOS baselines did not run. No screen reader was used.

## For the reviewer
- The baselines may need a regeneration instead of a layout fix. That is a decision for the owner.

## Follow-ups filed
- None
