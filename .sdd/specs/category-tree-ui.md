# Category tree UI with whole-branch selection

**Ledger ID:** T-007   **Agent:** general-purpose   **Depends on:** T-006

## Goal
Replace the flat Category chips with a tree. A parent selects its whole branch.

## Context
- Track 1 owns `CategorySection` / `CategoryTree` and `filters/categories.ts` (see `.sdd/specs/filter-seams.md`).
- `src/lib/filters/taxonomy.ts` (T-006) gives `TAXONOMY`, `classifyFamily` and `nodeMatches`.
- Rows must draw their toggle through the `FacetControl` seam, so T-012 can swap it.
- Stored state: `fa:filters`, restored by `restoreFilters`.

## Change
- `CategoryTree.tsx` replaces the Category chips. Branches expand and collapse.
- A parent checkbox selects the whole branch. It is indeterminate when only some children are selected.
- Each row shows a count. Usage (Text, Color) is a separate group.
- The active chips and `clearChip` show node labels.
- A stored `slab` migrates to `serif/slab`. Old `cat:*` ids still restore.

## Out of scope
Include/exclude (T-011, T-012). Dynamic row counts (follow-up, see T-004).

## Acceptance criteria
- [ ] Unit tests cover the selection reducer (check a parent, uncheck one child, the parent is indeterminate) and the restore migration.
- [ ] New `e2e/library-categories.spec.ts`: Serif shows only serif families; Slab alone shows slab families and Serif is indeterminate; Color shows Nabla.
- [ ] The existing library e2e tests pass. Update selectors only if necessary.

## Verification
```bash
npm run test:unit
npx playwright test e2e/library-categories.spec.ts e2e/library-features.spec.ts e2e/library-state.spec.ts
```

## Risks / open questions
"Color shows Nabla" needs the T-005 data. If T-005 is not merged, block.
