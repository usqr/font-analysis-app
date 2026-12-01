# Review of T-001 (filter split)

Verdict: pass (Ready with nits). No blocking findings.

## Acceptance checks (run by the reviewer)
- `npm run test:unit`: 102 pass, 0 fail. Log: `.sdd/artifacts/T-002/checks.log`.
- `npm run build`: pass.
- `npx eslint src/lib/filters src/components/library src/lib/libraryFilters.ts src/components/LibraryView.tsx test/libraryFilters.test.ts`: 0 problems. `npx eslint .`: 33 errors, the same as the baseline.
- `git diff -- e2e/`: empty. Playwright library specs: see `.sdd/artifacts/T-002/e2e.log`.
- `src/lib/libraryFilters.ts`: barrel only (4 `export *` lines).
- Contract types agree: `FacetSelection` (src/lib/filters/model.ts:11), `StoredFontMeta.classTags` / `colorFormats` (src/types/index.ts:143-149), `FamilyFacts.classes` / `color` (model.ts:49-51), `FacetControl` (src/components/library/FacetControl.tsx:22). The extra `prefix` and `className` props are documented in the file. The spec permits a refinement.
- Migration test: test/libraryFilters.test.ts:167 (`cats: ['serif']` -> `{serif: 'in'}`).
- Complexity: each new function is below 40 lines. `clearChip` (model.ts:142, 11 branches) was moved without change; it is not new complexity. `activeChips` became smaller (helper `advancedChips`).

## Decision on the changed existing tests
- test/libraryFilters.test.ts: 7 existing tests changed. Each change replaces an array literal with `sel(...)` or adds `classes` / `color` to the `fam()` fixture. No assertion changed its meaning. Spec item 5 makes `cats` / `scripts` a `FacetSelection`, so this change is necessary. I accept it. The T-002 criterion "no test change other than additions" is thus met in intent, not in letter.

## Nits (not blocking)
- src/lib/filters/model.ts:163 `toggleItem` is dead code in `src/`. Only a test uses it. CLAUDE.md says "no dead code". Remove it and its test in a later task, or keep it with a reason.
- src/lib/filters/storage.ts:25 `restoreSelection` builds a plain object. JS puts integer-like keys (for example a script named "1") first, so the pick order is not kept for such keys. Real category and script names are not numeric, so there is no effect now. Track 3 must know this if it depends on the order.
- src/lib/filters/storage.ts:27 A stored array with a duplicate (`['serif','serif']`) now gives one key. Before, the chip showed two times. This is a fix, not a regression.
- src/components/LibraryView.tsx:97 `Object.keys(filters.cats).length > 0` also counts `'out'` keys. Track 3 must decide if an exclude-only category filter needs metrics.
- test/libraryFilters.test.ts:180 Test name "and keep the order" must be "and keeps the order".
- src/components/library/FilterSidebar.tsx:6-7 New relative imports `./AdvancedFilters`, `./CategorySection` come before `../ui/Icon`. The order is not consistent with the file, but no lint rule applies.
