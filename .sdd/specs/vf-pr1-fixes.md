# Fix the PR 1 review findings

**Agent:** general-purpose   **Depends on:** T-024

## Goal
Handle the 6 non-blocking findings in `.sdd/artifacts/T-024/review.md` on `feat/compare-axes`.

## Rules
- The rules of `.sdd/specs/` for T-021 apply (git identity, commit trailers, no push, no .sdd commits).
- Fix a finding only if it is in scope of PR 1 and the fix is small. For each other finding, write the reason in the receipt.
- Make the e2e test of the old `id@700` form use a weight that is not the default.
- One unit test failed one time under load, and its name is not known. Run `npm run test:unit` at least 5 times, some with CPU load, and save the logs in `.sdd/artifacts/<ID>/`. Report the failing test by name. If it fails also on master, do not change it: report it. If it does not fail again, say that the cause is not known.
- Do not raise a timeout or a limit only to make a test pass.

## Acceptance
- [ ] Each finding is fixed or has a reason in the receipt.
- [ ] test:unit, eslint (33 old errors), build:pages, test:static and e2e/compare-axes.spec.ts ran; the real results are in the receipt.
