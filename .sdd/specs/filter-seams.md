# Split filter modules and add shared interfaces (no behavior change)

**Ledger ID:** T-001   **Agent:** general-purpose   **Depends on:** none   **Priority:** 1

## Goal
Split the hot filter files before the feature work starts. Then three tracks (taxonomy, dynamic filters, include/exclude) can work in parallel on different files. Add the shared types now. The app behavior must not change.

## Context
- `src/lib/libraryFilters.ts` (257 lines) holds the filter model. `cats: CatKey[]` is flat (serif, sans-serif, monospace, display, script, slab). Slab is a sibling of serif. `matches()` combines categories with OR and scripts with AND. It handles `excludeLatinOnly` as a special case. `restoreFilters` restores `fa:filters` from `localStorage`.
- `src/components/library/FilterSidebar.tsx` holds the Category chips and the Advanced filters.
- `src/components/LibraryView.tsx` (287 lines) wires `matches`, `activeChips` and `extents`.
- `src/components/library/useFamilyFacts.ts` builds `FamilyFacts`.
- See AGENTS.md, section "Stored UI state", for `fa:filters`.

## Change
1. Split `libraryFilters.ts` into `src/lib/filters/model.ts`, `categories.ts`, `metrics.ts` and `storage.ts`. Keep `src/lib/libraryFilters.ts` as a re-export barrel, so existing imports still work.
2. Split `CategorySection.tsx` and `AdvancedFilters.tsx` out of `FilterSidebar.tsx`.
3. Move the filter wiring of `LibraryView.tsx` into a new hook `useLibraryFilters.ts`.
4. Add the shared shapes in the Contracts section.
5. `restoreFilters` migrates a stored `string[]` for `cats` and `scripts` to a `FacetSelection` with all values `'in'`.
6. Add the `FacetControl` render prop. Its default draws the current checkbox chip, so the UI does not change.

## Contracts
```ts
type FacetSelection = Record<string, 'in' | 'out'>;   // used for cats and scripts
interface StoredFontMeta {
  classTags?: string[];
  colorFormats?: ('COLRv0' | 'COLRv1' | 'SVG' | 'sbix' | 'CBDT')[];
}
interface FamilyFacts { classes: Set<string>; color: boolean; }  // empty / false for now
type FacetControl = (props: { id: string; label: string; state: 'in' | 'out' | undefined;
  onChange(next: 'in' | 'out' | undefined): void }) => ReactNode;  // shape may be refined; document it
```
File ownership after this task:
- Track 1 (taxonomy): `filters/categories.ts`, `CategorySection` / `CategoryTree`.
- Track 2 (dynamic filters): `filters/metrics.ts`, `AdvancedFilters`, `HistogramFilter`.
- Track 3 (include/exclude): `FacetToggle` and the polarity logic in `filters/model.ts`.

## Out of scope
- Any new filter behavior (T-005 to T-015).
- The 33 old `no-explicit-any` errors.

## Acceptance criteria
- [ ] `npm run test:unit` passes. A new test shows that `cats: ['serif']` restores as `{serif: 'in'}`.
- [ ] `npx playwright test e2e/library-features.spec.ts e2e/library-state.spec.ts` passes with no change to the specs.
- [ ] `npm run build` passes.
- [ ] `npx eslint src/lib/filters src/components/library` reports no new errors.

## Verification
```bash
npm run test:unit
npx playwright test e2e/library-features.spec.ts e2e/library-state.spec.ts
npm run build
npx eslint src/lib/filters src/components/library
```

## Risks / open questions
If the split needs a change to a public behavior or a test, stop and block.
