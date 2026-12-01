# T-008 review: track 1 (T-005 data, T-006 classifier, T-007 tree UI)

**Verdict: Ready with nits.** No blocking findings.

## Checks that I ran
- `npm run test:unit`: 161 pass, 1 fail. The fail is `test/dynamicFacets.test.ts:71` "3,600 families take less than 10 ms per filter change" (T-014 file, timing). Alone, `npx tsx --test test/dynamicFacets.test.ts` gives 8/8 pass. It is not a track 1 failure.
- `npx playwright test e2e/library-categories.spec.ts`: 5 passed (48 s).
- `npx eslint` on the 14 track 1 files: exit 0. `npx tsc -b`: exit 0. No new warnings.
- DB check: Nabla, Bungee Spice and Noto Color Emoji have `["COLRv1","SVG"]`. 23 families have `usage/color` (taxonomy.md: 23).
- Node counts over the DB (metadata tag mode, scratch script): text 185 (taxonomy.md: 180), slab 89 (91), glyphic 28 (24), blackletter 20 (20). The tree ids, the tag mappings, Superellipse under Sans › Geometric and no Medieval agree with taxonomy.md and the T-004 decisions. The DB groups by `familyName` (2833 groups, not 2041 folders), so leaf counts are a little higher. That grouping is old behavior.

## Findings (none blocking)
- `src/lib/filters/taxonomy.ts:95` and `:166`: a monospace family can still be Text. Atkinson Hyperlegible Mono is Text. It has `/Monospace/Monospace` and `/Purpose/Easy Reading`, but no METADATA MONOSPACE. `NOT_TEXT_TAGS` does not contain `/Monospace/`, and the Easy Reading check returns before each exclusion. T-004 decision 4 says "monospace excluded". Recommended: add `/Monospace/` to `NOT_TEXT_TAGS` and apply the monospace exclusion before the Easy Reading return. A human must confirm if Easy Reading wins over monospace.
- `src/lib/filters/taxonomy.ts:160`: `textCategory` accepts `stroke:SERIF` / `stroke:SANS_SERIF` as the category. taxonomy.md says "METADATA category SERIF or SANS_SERIF". The effect is small (the display exclusions still apply), but the rule is wider than the approved text.
- `src/lib/filters/taxonomy.ts:212` (`nodeMatches`): exported and tested, but the app does not call it. `model.ts:147` `passesCats` uses its own `treePasses` with the same tree/usage AND rule. Two implementations of one rule can drift. Recommended: remove `nodeMatches` or make `passesCats` call it (T-011 owns `model.ts`).
- `src/lib/filters/model.ts` (`FamilyFacts.color`, filled at `useFamilyFacts.ts:36`): no filter or view reads it. `usage/color` in `classes` does the work. Dead field unless T-012/T-015 need it.
- `src/components/library/useFamilyFacts.ts:35`: `classifyFamily` runs in the `facts` memo, which depends on `isStarred`. Each star toggle classifies all families again (about 37 ms for 2833 families in Node). Recommended: compute `classes` in the `resolved` memo, which depends only on the families and the tag mode.
- `src/lib/filters/categories.ts:95-100` (`collapse`): when all children of a parent are checked, the parent replaces them. Then the parent-only families (no leaf tag) also match, so the last child click adds families that no child has. This agrees with T-004 decision 2, and T-007 disclosed it, but users can find it strange. No test shows the result-set change; `test/categories.test.ts:35` tests only the selection.
- `server/enrichGoogleDb.ts:29`: if a font file is missing from `google-fonts/`, the script removes the old `colorFormats` of that font. Recommended: keep the old value when the file is missing.
- `server/colorTables.ts:72-73`: a COLR table with a version other than 0 or 1 gives no format, so the font is not a color font. Correct for current files; document it or treat versions > 1 as `COLRv1`.
- Not tested: `server/enrichGoogleDb.ts` `main()` (script; verified only by the T-005 run log), and the expand/collapse state of `CategoryTree` (`initialOpen`) apart from the e2e "restore opens the mixed branch" path.

## Scope
- T-007 edited `src/lib/filters/model.ts`, `storage.ts`, `LibraryView.tsx`, `FilterSidebar.tsx`, `useLibraryFilters.ts` and `test/dynamicFacets.test.ts`. These are files of other tracks, but the T-007 spec (chips with node labels, stored slab migration) needs them, and the receipt lists each edit. Acceptable.
- `FacetControl.tsx` gets a new `mixed` prop. T-012 must honor it in its three-state control.
- AGENTS.md "Stored UI state" still says that slab is removed without the extended tags. T-007 notes that T-017 updates it.
