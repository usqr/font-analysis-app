# Receipt — T-002 Review the filter split

**Agent:** reviewer1   **Status:** done   **Attempt:** 1

## What changed
- Nothing in the code. Findings: `.sdd/artifacts/T-002/review.md`. Logs: `checks.log`, `e2e.log`.

## Acceptance criteria
- [x] The review receipt lists no blocking findings. Verdict: T-001 passes (Ready with nits). There are 6 nits, and no nit blocks.
- [x] `git diff --stat` shows no behavior change. Test changes are additions, plus 7 mechanical edits in `test/libraryFilters.test.ts` (array literal -> `sel(...)`, and the `fam()` fixture got `classes` / `color`). Spec item 5 of T-001 makes these edits necessary. No assertion changed its meaning, so I accept them. `e2e/` did not change.

## Verification run
```
$ npm run test:unit
ℹ pass 102
ℹ fail 0
$ npm run build
✓ built in 2.67s
$ npx eslint src/lib/filters src/components/library src/lib/libraryFilters.ts src/components/LibraryView.tsx test/libraryFilters.test.ts
(no output, exit 0)
$ npx eslint .
✖ 33 problems (33 errors, 0 warnings)   # same as the baseline
$ npx playwright test e2e/library-features.spec.ts e2e/library-state.spec.ts
  21 passed (3.2m)
```

## Not done / deliberately deferred
- Nits in review.md are not filed as tasks. The most important: `toggleItem` is dead code in `src/` (model.ts:163), and a numeric facet key loses its pick order (storage.ts:25). The include/exclude track (Track 3) must know about the second nit.

## For the reviewer
- T-001 was already marked done by the coordinator before this review. The review agrees, so I did not reopen it.

## Follow-ups filed
- none
