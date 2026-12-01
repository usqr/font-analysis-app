# PR #12 review 2 (fix commit `d494912`, and `git diff master...HEAD`)

Verdict: **Ready with nits** (0 must-fix, 1 should-fix, 4 nits).

Checks (2026-12-01): `npm run test:unit` 171 pass, 0 fail. `npx eslint .` 33 errors, all old `no-explicit-any`, 0 warnings, no new problems. The e2e suite did not run (38/38 on this commit, from fix-1.md).

## Round 1 fixes: verification

- M1 (tile vs tree): correct and complete. `tileNode` (`src/lib/filters/taxonomy.ts:242`) selects only from `classes`, so the tile node is always a node that the Category filter matches. The DB test checks the 2037 families in both tag modes. The tile and the category menu (`src/components/LibraryView.tsx:152`) use the same `tileNode` input. An override always adds its node and removes the other top-level nodes, so after an override the tile shows the picked category. `classes` comes from a `useMemo` map that changes only with the families or the tag mode, so the `memo` on `FamilyTile` still works.
- S1 (excluded child): correct. `checkState` does not change, so a click on a mixed-looking checked parent still clears it, and `setNode` keeps the excludes. `initialOpen` opens each ancestor of an `'in'` or `'out'` key.
- S2 (outline correction): correct. `origin` is `'analysis'` only when the outline changed the file category or found a slab (`src/lib/extendedTags.ts:253`), and `slab` is true only with `serif`. Thus the fix cannot remove a Google serif/sans node when the outline agrees with the file. Display/script/mono corrections do not remove nodes (`replacedTops`, `taxonomy.ts:193`).
- S5 (accessible names): correct. The name contains the visible label ("Humanist" is in "Serif › Humanist"), so WCAG 2.5.3 passes. Scripts and other chips get no `name`, so their name stays the visible label.
- S6, S7: correct. `nodeMatches`, `CAT_ORDER`, `isCatKey`, `catKeyOf` and the `valid` parameter are removed. `treeNodes` and `classTagsFor` are below 10. The fix adds one new dead export (see R2-N1).

## Skipped items: none is must-fix

- S3 (no `colorFormats` backfill for old local scans): not a regression. Color is a new filter, and a new scan fills the field. Keep it as should-fix in a follow-up, and write it in the AGENTS.md open items.
- S4 (`build:google-db` drops `classTags`): not a runtime problem. The committed DB has the fields, and AGENTS.md tells agents to run `enrich:google-db` after the build. The Google DB tests in `test/taxonomy.test.ts` fail if the fields are missing. Should-fix, but the user must approve the change to `package.json` scripts.
- N1 (`regularOf`), N2 (style count), N4 (Latin only + other script): design nits, no data loss.
- N3 (script keys not checked): a stale key shows a "Requires X" chip, and the chip clears it. Not must-fix.
- N7 (revert loses filters): write it in the PR body.

## New findings

### Should-fix

- R2-S1. The Library and the Analyze view now show different categories for the same family.
  - File: `src/components/analyze/FontHeader.tsx:11` (`categoryOf` = override, else the file category). This file is not in the PR, but M1 makes the difference larger.
  - Scenario: the Allura tile says "Script". The user opens Allura in Analyze, and the header badge says "Sans-Serif", with "Sans-Serif" checked in its menu. Before this PR, the tile and the header disagreed only for outline corrections.
  - Fix hint: give the header the same value (`tileNode(classifyFamily(...), resolveCategory(...))`), or add it to the AGENTS.md open items and the PR body. This is a scope decision, so it does not block the merge.

### Nits

- R2-N1. `src/lib/filters/categories.ts:95` `inheritedOut`: after the fix, only `test/categories.test.ts` calls it (`CategoryTree` now uses `excludedBy`). The CLAUDE.md rule forbids dead code. Remove it and test `excludedBy` only.
- R2-N2. `src/components/LibraryView.tsx:152`, `src/lib/filters/taxonomy.ts:249`: for a tile that says "Glyphic" or "Blackletter", `nodeCategory` gives `undefined`. The menu then has no checked item, and it has no Glyphic or Blackletter item. Scenario: the user opens the menu of a Blackletter tile and cannot see the current value. Fix hint: show the tile label as a disabled, checked item, or a "Now: Blackletter" line in the menu title.
- R2-N3. `src/components/library/FacetToggle.tsx:29,36`: `aria-description` is an ARIA 1.3 draft attribute. Safari/VoiceOver does not read it reliably. `src/components/Tip.tsx` already uses `aria-describedby`. Fix hint: put the note in a visually hidden `span` with an id, and refer to it with `aria-describedby`.
- R2-N4. `src/lib/filters/taxonomy.ts:242` `tileNode`: an override to "Serif" on a family with a `/Serif/Slab` tag shows "Slab" on the tile, and the menu checks "Serif". This is consistent with the tree (Slab is under Serif), but the user does not see the exact pick. Write it in AGENTS.md, or accept it.

## Diff scan (`master...HEAD`)

No new must-fix issue. The runtime import direction (`facets` → `model` → `categories` → `taxonomy`) has no cycle: `taxonomy.ts` no longer imports `model.ts`. `package.json` adds only the `enrich:google-db` script, with no new dependency.
