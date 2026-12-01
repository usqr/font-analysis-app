# Polarity model (include/exclude semantics)

**Ledger ID:** T-011   **Agent:** general-purpose   **Depends on:** T-002, T-010

## Goal
Make the filter model obey `'out'` (exclude) values, with the semantics that the user chose at T-010.

## Context
- The T-010 receipt has the semantics.
- Track 3 owns the polarity logic in `src/lib/filters/model.ts` (see `.sdd/specs/filter-seams.md`).
- `FacetSelection = Record<string, 'in' | 'out'>` exists from T-001.
- Category node ids come from T-006 (`taxonomy.ts`). If T-006 is not merged, test with the flat category ids.

## Change
- `matches()` obeys `'out'` for categories, usage and scripts.
- `excludeLatinOnly` becomes a normal exclusion, if the gate says so. Migrate the stored value.
- `activeChips` shows "Not X". `clearChip` and `restoreFilters` handle `'out'`.

## Out of scope
The UI control (T-012).

## Acceptance criteria
- [ ] Unit tests cover: include and exclude in one group; exclude a parent with an included child; exclude a script; a round trip through storage.
- [ ] `npm run test:unit` passes.

## Verification
```bash
npm run test:unit
```
