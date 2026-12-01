# Integration check and documentation

**Ledger ID:** T-017   **Agent:** general-purpose   **Depends on:** T-008, T-013, T-016

## Goal
Make sure that the three tracks work together, and document them.

## Context
All earlier specs in `.sdd/specs/`. The gate decisions are in the T-004 and T-010 receipts.

## Change
- Run the full checks. Fix integration problems, each with a test.
- Add a section to AGENTS.md about the taxonomy, polarity, dynamic facets and the `fa:filters` migration. Use the plain English style of AGENTS.md.

## Out of scope
New features. The old lint errors.

## Acceptance criteria
- [ ] These pass: `npm run test:unit`, `npx playwright test e2e/library-*.spec.ts`, `npm run build`, `npm run build:pages`, `npm run test:static`.
- [ ] `npx eslint .` reports only the known old errors.
- [ ] AGENTS.md has the new section, with the `fa:filters` migration note.

## Verification
```bash
npm run test:unit
npx playwright test e2e/library-*.spec.ts
npm run build && npm run build:pages && npm run test:static
npx eslint .
```
