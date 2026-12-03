# Fix the PR 2 review findings

**Agent:** general-purpose   **Depends on:** T-026

## Goal
Fix the blocking findings B1 and B2 of `.sdd/artifacts/T-027/review.md` on `feat/axis-controls`, each with a regression test that fails before the fix. Then handle the 8 non-blocking findings: fix the small ones in scope of PR 2, and write the reason for the others in the receipt.

## Rules
- The rules of the T-025 spec apply (git identity, commit trailers, no push, no .sdd commits).
- Write files only in the repo or the scratchpad of the session, with absolute paths.
- B1: the Glyphs tab sets every axis explicitly (`allAxisValues`), as the design says.
- Update a screenshot only if its change is intended, and say why in the receipt.

## Acceptance
- [ ] B1 and B2 have regression tests, and the receipt shows that each test fails on the old code.
- [ ] Each non-blocking finding is fixed or has a reason.
- [ ] test:unit, eslint (33 old errors), build:pages, test:static and e2e/analyze-axes.spec.ts ran; the real results are in the receipt.
