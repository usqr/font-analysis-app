# PR #12 fix 1 (answer to review-1.md)

Not committed. Changes are in the work tree of `feat/library-filters`.

## Must-fix

### M1. Tile category and tree: fixed

- New `tileNode(classes, resolved)` in `src/lib/filters/taxonomy.ts`. The tile label comes from the tree nodes of the family (`classifyFamily`). The node of the resolved category comes first if the family has it. Else the first of monospace, blackletter, script, glyphic, display, serif, sans. A serif with `serif/slab` shows "Slab".
- `FamilyTile` gets the new prop `classes` (`facts.classes`, a stable reference). The label and the dot color come from `tileLabel` / `nodeColor` (`categories.ts`). Thus a tile can now show "Blackletter" and "Glyphic".
- The tile category menu checks the category of the tile node (`nodeCategory`), not the file category. Before, Allura showed "Script" with "Sans-Serif" checked.
- Tests: `test/taxonomy.test.ts` "Google DB: the tile category of each family is in its tree nodes…" checks each of the 2037 families in both tag modes. The tile node must be in the classes, and the Category filter on that node must keep the family. It also checks Allura (`script`). A synthetic `tileNode` test covers the order. e2e: `library-categories.spec.ts` "Allura says Script and Script keeps it".

## Should-fix

- S1. Excluded descendant: fixed. `setBelow(sel, id, state?)` (`categories.ts`). A checked parent with an excluded descendant shows as mixed (display only, `checkState` does not change, so a click still clears the parent). `initialOpen` opens each branch with any set descendant. Tests: `test/categories.test.ts` (setBelow), e2e "a stored excluded child opens its branch after a reload" and the mixed check in the T-013 e2e test.
- S2. Outline correction: fixed as the review proposes. When `origin === 'analysis'` changes serif or sans, the other one of the two is removed (with its subnodes). Other top-level nodes stay. `treeNodes` now uses `resolvedNode` and `replacedTops`. Test: `test/taxonomy.test.ts` "with tags, the file category is not used, and an outline correction replaces serif or sans". Effect on the Google DB (extended tags): Sans 1016 → 1002, Slab 95 → 92. AGENTS.md has the new counts.
- S3. `colorFormats` backfill for old local scans: skipped. It needs server work, a marker decision for fonts without color tables, and a test of the backfill loop. It is not cheap.
- S4. `build:google-db` drops `classTags`: skipped. It changes a build script (the CLAUDE.md rule: no build or deployment change unless asked).
- S5. Accessible names: fixed. Tree rows use `nodeLabel` ("Serif › Humanist") as the `aria-label` of the checkbox and of the ✕ ("Exclude Serif › Humanist"). The new `name` and `note` props are in `FacetControlProps`. An inherited ✕ has `aria-description` "Excluded by Serif › Slab" (`excludedBy`, `categories.ts`). The visible label does not change. Tests: e2e "rows with the same label have distinct accessible names" and the `aria-description` check. The e2e selectors of child rows now use the path.
- S6. Dead code: fixed. `nodeMatches` is removed. Its test cases now go through `matches` (the app code path), with one new "out" case. `CAT_ORDER`, `isCatKey` and `catKeyOf` (no use after M1) are removed. The `valid` parameter of `restoreSelection` is removed, and its test changed.
- S7. Complexity: fixed. `treeNodes` is below 10 (helpers `resolvedNode`, `replacedTops`). `classTagsFor` is below 10 (helper `keepsTag`, with a test in `test/classTags.test.ts`). `passesBasic`, `activeChips` and `restoreFilters` stay as they were (old). `FamilyTileImpl` has complexity 34, the same as on HEAD (a known open item).

## Nits

- N5: fixed (the `classes` comment in `model.ts`).
- N6: fixed (AGENTS.md: Text 177).
- N1, N2, N3, N4, N7: skipped. N1 changes a Text result (KoHo). N3 and N4 change filter semantics. N2 and N7 are documentation decisions for the PR body.

## Test results (2026-12-01)

- `npm run test:unit`: 171 pass, 0 fail.
- `npx playwright test e2e/library-*.spec.ts`: 38 pass (3.6 min). The run used the dev server on :5173.
- `npx eslint .`: 33 errors, all old. No new warnings.
- `npx tsc -b`: no errors.
