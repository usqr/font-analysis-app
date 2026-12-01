# PR #12 review 3 (commit `aa94eca`, and the working-tree changes)

Verdict: **Ready with nits** (0 must-fix, 2 should-fix, 5 nits).

Checks (2026-12-01):

- `npm run test:unit`: 178 pass, 0 fail.
- `npx eslint .`: 33 errors, all old `no-explicit-any`, 0 warnings. The changed files have no problems.
- `tsc -p tsconfig.app.json --noEmit` and `tsc -p tsconfig.server.json --noEmit`: no errors.
- `google-fonts-db.json` and `fonts-db.json` have the same md5 before and after `npm run test:unit`. Thus the tests do not write the DB. The `main()` guard (`server/enrichGoogleDb.ts:83`) is true under `tsx <file>` and false under `tsx --test`.
- The e2e suite and `enrich:google-db` did not run (as instructed).

## A. Commit `aa94eca` (Analyze header uses `familyCategoryNode`)

Family grouping: the Library (`groupByFamily`) and Analyze (`useLibraryFont.ts:34`) use the same key (`superFamilyName`) on the same `fetchDatabase()` fonts. Thus the member sets are equal. Only the order is different: `groupByFamily` sorts by weight, then style, and `useLibraryFont` keeps the DB order. `regularOf` uses `find`, so the order can change the representative font. I compared the two paths on all 2037 Google families, in both tag modes: the node is equal for each family. The representative font is different for 3 families (BioRhyme, Sunflower, Thabit), but the node does not change.

Tag mode: `readTagMode()` is read in the `useState` initializer. The routes unmount the views, so a tag mode change in the Library applies when Analyze opens. Override: `withOverride` sets the override on each member, the same as `bulkSetCategory`, so the optimistic node is the node that the Library shows after the reload. No regression found: when no node exists, the pill is hidden, which is the old behavior for a font without a category.

### Should-fix

- R3-S1. The Library and Analyze calculate the node in two code paths, with a different member order, and no test makes sure that they agree.
  - Files: `src/components/analyze/useLibraryFont.ts:34` (DB order), `src/components/library/useFamilyFacts.ts:42-49` and `src/components/library/FamilyTile.tsx:175` (sorted order, `tileNode` called directly), `src/lib/filters/familyCategory.ts:17`.
  - Scenario: a local family has no 380-420 upright font, for example a Light and a Bold file in DB order Bold, Light. The Library uses Light as the representative font, and Analyze uses Bold. If the two files have a different `category` or different extended tags, the tile and the header show different nodes again. This is the R2-S1 bug in a smaller form. Today the Google DB has 0 such families, so this is latent.
  - Fix hint: sort `members` in `toLibraryFont` with the `groupByFamily` comparator, or take the members from `groupByFamily(db.fonts)`. Also make `regularOf` independent of the order (for example, the upright font nearest to 400). Add a unit test that compares `familyCategoryNode(groupByFamily(...)[i].fonts)` with `familyCategoryNode` on the DB-order members for the whole Google DB.

### Nits

- R3-N1. `src/components/analyze/FontHeader.tsx:8` imports `readTagMode` from `../library/useLibraryFilters`, which is a React hook module. Move `readTagMode` and `TAG_MODE_KEY` to `src/lib/` (for example, next to `storage.ts`), so the Analyze view does not depend on a Library hook file.
- R3-N2. `test/familyCategory.test.ts:8` groups the family by `preferredFamilyName ?? familyName`, not by `superFamilyName`. For Allura the result is the same. Use `superFamilyName`, so the test uses the same members as the views.
- R3-N3. `AGENTS.md` ("Library filters", the file list): `src/lib/filters/familyCategory.ts` is not in the list. Add it, with its imports (`taxonomy`, `extendedTags`), so the import-direction rule stays complete.

## B. Working-tree changes (`server/enrichGoogleDb.ts`, test, AGENTS.md, receipt)

The data-loss fix is correct. A missing font file keeps the old `colorFormats` (`:55`). A folder without `METADATA.pb` keeps the old `classTags` (`:52`, `null` in `tagsByDir`). A folder with `METADATA.pb` but no tags gives `[]`, which is truthy, so `withList` removes a stale `classTags`. That is the intended refresh. The key order of the output is the same as before (the key is deleted and added at the end), which agrees with the same-md5 note in the receipt. The tests use `fs.mkdtempSync` in `os.tmpdir()`, remove the folders in `after`, and do not touch the DB files.

### Should-fix

- R3-S2. `server/enrichGoogleDb.ts:40`: if `tags/all/families.csv` is missing, `enrichFonts` silently uses an empty map.
  - Scenario: a caller (a future script or test) calls `enrichFonts` on a repo without the CSV. Each folder with `METADATA.pb` then gets only the `category:`/`stroke:`/`classifications:` tags, and the Google `/Serif/...`, `/Script/...` tags are removed from the DB. This is the data loss that the change wants to prevent. The AGENTS.md line ("If a source is missing, the font keeps its old value") is then not true. Today `main()` checks the CSV first, so the CLI is safe.
  - Fix hint: throw an error in `enrichFonts` when the CSV is missing (and keep the friendly message in `main()`), or keep the old `classTags` for each font in that case. Add a test for the missing CSV.

### Nits

- R3-N4. `test/enrichGoogleDb.test.ts`: two cases have no test. (1) A folder with `METADATA.pb` that gives no tags removes a stale `classTags`. (2) Two fonts in one folder without `METADATA.pb` give `missingMeta: 1`, not 2 (the count is per folder). Add one test for each.
- R3-N5. `AGENTS.md:124` removes the open item "its `main()` has no test". `main()` still has no test. It is now only I/O, so this is acceptable, but `.sdd/artifacts/T-005/receipt.md` says "175/175 pass" and the current run gives 178. Update the count, or write the date of the run.

## Scope

No change outside the stated purpose. No new dependency. `useFamilyFacts.ts` only moves `regularOf`, with no change in behavior.
