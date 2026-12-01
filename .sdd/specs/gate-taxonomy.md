# GATE (human): approve the taxonomy and confirm what "color" means

**Ledger ID:** T-004   **Agent:** human   **Depends on:** T-003

## Goal
Get the user's decision on the category tree before the data and the UI work start (T-005, T-006).

## Context
Read `.sdd/artifacts/taxonomy.md` (from T-003). Show the user the tree, the counts, the signals per node and the color-font count.

## Questions to ask the user
1. Do you approve the tree? Which nodes do you want to add, remove, rename or move?
2. What does "Color" mean? The plan assumes color fonts (COLR/CPAL, SVG, sbix, CBDT). Another meaning is possible, for example a color swatch on the tiles. No color data exists today.
3. Is "Text" a usage tag that combines with the other categories (the plan assumes this), or an exclusive category?
4. Do you accept the proposed "Text" thresholds (contrast, x-height, weight, number of styles, italic)? How many wrong results can you accept?
5. Must the row counts in the category tree also change with the other filters (dynamic counts)? This is out of scope now. It can be a follow-up task.

## Change
Record the answers. Apply the approved edits to `.sdd/artifacts/taxonomy.md`.

## Acceptance criteria
- [ ] The receipt records the approved tree, the meaning of "color" and the "Text" thresholds.
- [ ] `.sdd/artifacts/taxonomy.md` contains the approved edits.

## Out of scope
Implementation.
