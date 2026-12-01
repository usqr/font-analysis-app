# Polarity UI: build the chosen control and apply it to the tree, scripts and chips

**Ledger ID:** T-012   **Agent:** general-purpose   **Depends on:** T-011, T-007

## Goal
Build the include/exclude control that the user chose at T-010, and use it in the category tree, the script chips and the active chips.

## Context
- The T-010 receipt has the chosen design. The prototypes are in `design/include-exclude/`.
- `FacetControl` (T-001) is the seam. `CategoryTree` (T-007) and the script rows draw their toggle through it.
- This is the only task that crosses the tracks.

## Change
- `FacetToggle.tsx` implements the chosen design behind `FacetControl`.
- Exclusion has an accessible state (`aria-checked="mixed"` or labelled buttons).
- Write the keyboard path in this spec's receipt.

## Out of scope
Changes to the polarity model, except bug fixes with a test.

## Acceptance criteria
- [ ] New `e2e/library-include-exclude.spec.ts`: exclude Script hides script families; include Sans and exclude Sans/Rounded shows no rounded families; the chip "Not Script" clears it; the state survives a reload.
- [ ] An e2e test does the keyboard-only path, and it passes.
- [ ] The existing e2e tests pass.

## Verification
```bash
npx playwright test e2e/library-include-exclude.spec.ts e2e/library-categories.spec.ts e2e/library-features.spec.ts e2e/library-state.spec.ts
```
