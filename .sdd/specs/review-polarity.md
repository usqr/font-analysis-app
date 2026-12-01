# Review track 3 (include/exclude)

**Ledger ID:** T-013   **Agent:** code-reviewer   **Depends on:** T-012

## Goal
Review the polarity model and UI.

## Context
Specs: `.sdd/specs/polarity-model.md`, `polarity-ui.md`. The decision: the T-010 receipt.

## Change
Review the diffs for correctness, accessibility, complexity and test coverage.

## Acceptance criteria
- [ ] The receipt lists no blocking findings.
- [ ] The reviewer runs the unit tests and `e2e/library-include-exclude.spec.ts` again, and both pass.
- [ ] The UI agrees with the option chosen at T-010.

## Verification
```bash
npm run test:unit
npx playwright test e2e/library-include-exclude.spec.ts
```
