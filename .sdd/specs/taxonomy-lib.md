# Taxonomy classifier library

**Ledger ID:** T-006   **Agent:** general-purpose   **Depends on:** T-002, T-004

## Goal
Give each family a set of tree nodes, so the Library can filter on the tree.

## Context
- The approved tree is in `.sdd/artifacts/taxonomy.md`.
- `resolveCategory()` in `src/lib/extendedTags.ts`: user override > extended tags > metadata.
- `FamilyFacts.classes` exists (empty) from T-001. `useFamilyFacts.ts` builds the facts.
- This task can run in parallel with T-005. Until T-005 lands, `classTags` and `colorFormats` can be missing, so the fallback path must work.

## Change
New `src/lib/filters/taxonomy.ts`:
- `TAXONOMY: TaxNode[]` (id, label, children, color token).
- `classifyFamily(meta[], resolved, metrics) → Set<nodeId>`. It adds the ancestors and the usage nodes `text` and `color`.
- `nodeMatches(selection, classes)`: a parent with `'in'` matches each descendant.
- The user override from `resolveCategory` still wins at the top level.
- Fill `FamilyFacts.classes` and `FamilyFacts.color`.

## Contracts
Node ids are paths, for example `serif`, `serif/slab`, `usage/text`. T-007 and T-011 use these ids.

## Out of scope
The UI (T-007). Polarity (`'out'`) semantics (T-011).

## Acceptance criteria
- [ ] `test/taxonomy.test.ts` covers the parent/child match and the fallback for local fonts without tags.
- [ ] Merriweather and Source Serif 4 are "text". Abril Fatface and Lobster are not.
- [ ] `npm run test:unit` passes.

## Verification
```bash
npm run test:unit
```
