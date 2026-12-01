# Review the filter split

**Ledger ID:** T-002   **Agent:** code-reviewer   **Depends on:** T-001

## Goal
Make sure that T-001 changed the structure only, and that the new seams are correct for the three tracks.

## Context
See `.sdd/specs/filter-seams.md` for the module split, the shared types and the file ownership.

## Change
Review the T-001 diff. Check:
- The behavior does not change. Existing tests are not changed, only new tests are added.
- `libraryFilters.ts` is a barrel only.
- The types `FacetSelection`, `classTags`, `colorFormats`, `FamilyFacts.classes`, `FamilyFacts.color` and `FacetControl` agree with the contract.
- The `restoreFilters` migration has a test.
- The new files obey the complexity limits in `~/.claude/CLAUDE.md`.

## Out of scope
Feature work. Fixes go back to T-001 (reopen it).

## Acceptance criteria
- [ ] The review receipt lists no blocking findings.
- [ ] The reviewer confirms from `git diff --stat` that no behavior or test changed, other than additions.

## Verification
```bash
git diff --stat master...HEAD
npm run test:unit
npx playwright test e2e/library-features.spec.ts e2e/library-state.spec.ts
```
