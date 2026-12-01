# PR #12 review 1 (feat/library-filters, `git diff master...HEAD`)

Verdict: **Needs changes** (1 must-fix, 7 should-fix, 7 nits).

Scope: the cross-piece behavior. `.sdd/`, `design/include-exclude/` and the content of `google-fonts-db.json` are not reviewed. The DB fields match the types: each `classTags` value is a `string[]` with the prefixes `category:`, `stroke:`, `classifications:` and `/Serif|Sans|Slab|Script|Theme|Monospace|Purpose|Special use/`. The `colorFormats` values are `COLRv0`, `COLRv1`, `SVG`, `CBDT` (all in `ColorFormat`). 115 of 3647 fonts have no `classTags` (folders without `METADATA.pb`).

Probe scripts (not committed): `/tmp/claude-1000/-home-claude-font-analysis-app/1c0e80e2-7049-433f-8aca-3c79751ada15/scratchpad/probe/probe.mts` and `probe2.mts`. They run `classifyFamily` and `matches` on the Google DB, as `useFamilyFacts` does.

## Must-fix

### M1. The tile category and the Category tree disagree for 559 Google families

- Files: `src/components/library/FamilyTile.tsx:172` (`catKeyOf(resolved)`), `src/lib/filters/taxonomy.ts:183-191` (`treeNodes`).
- On master, the tile badge and the category filter used the same value (`catKeyOf(resolved)`). Now the tile shows the resolved category, but the tree ignores that category when the family has class tags and `origin === 'metadata'`.
- Reproduction (probe2, extended tags): 559 families have a tile category that is not a node of their tree classes. Examples: Allura, Allison, Aladin, Akronim and Agbalumo (tile "Sans", tree Script or Display); Alien Block (tile "Mono"); Adobe Blank (tile "Display").
- Failing scenario: the user sees "Sans" on the Allura tile, checks Sans, and Allura goes away. "Not Sans" keeps Allura, but the tile still says "Sans".
- Fix hint: derive the tile label from the same source as the tree. For example, give `FamilyTile` the top-level tree node of the family (`classes`), or make `resolveCategory` use `category:` from `classTags` before the file category. Add a unit test: for each DB family, the tile category is in `classifyFamily(...)`.

## Should-fix

### S1. An excluded descendant is not visible in the tree

- Files: `src/lib/filters/categories.ts:99-102` (`checkState`), `src/components/library/CategoryTree.tsx:16-24` (`initialOpen`).
- `checkState` gives `mixed` only for included descendants. `initialOpen` opens only `mixed` nodes.
- Scenario 1: Serif in, then ✕ on Serif › Slab. The Serif row stays fully checked, with no sign that Slab is excluded.
- Scenario 2: store `{"cats":{"serif/slab":"out"}}` and reload. The Serif branch is closed and Serif is unchecked. Only the "Not Serif › Slab" chip shows the exclusion.
- Fix hint: give `mixed` (or a separate "has excluded child" state) when a descendant has `'out'`. Open each ancestor of each set key in `initialOpen`. Add a test to `test/categories.test.ts` and a reload case to `e2e/library-include-exclude.spec.ts`.

### S2. An outline correction adds a category, but it does not replace it

- File: `src/lib/filters/taxonomy.ts:183-191`. The test `test/taxonomy.test.ts:93-98` asserts `['sans', 'serif']`.
- With extended tags, a family with `category:SERIF` that the "H" analysis corrects to sans is in both Serif and Sans. Probe: 16 serif+sans families with extended tags (6 with file meta), for example BJ Cree, El Messiri and Hermeneus One (`origin: 'analysis'`).
- Scenario: "Not Serif" hides El Messiri, but the extended tags say that it is a sans. The extended tags existed to correct serif/sans (AGENTS.md "Current work").
- Fix hint: when `origin === 'analysis'` and the analysis changes serif↔sans, remove the other serif/sans top-level node (as the override does). Or record in AGENTS.md that the union is intended. T-004 does not decide this.

### S3. Local fonts that were scanned before this PR never get `colorFormats`

- Files: `server/scanner.ts:586` (only new scans), `server/index.ts:240-250` (the `computeMetrics` backfill fills `glyphSvgs`, `analysis` and `scriptSupport`, but not `colorFormats`).
- Scenario: a user with a local Noto Color Emoji in `database.json` from before this PR checks Usage › Color. The font does not show until the user removes it and scans it again.
- Fix hint: add a `colorFormats` backfill in the same loop. Store `[]` (or a marker) for fonts without color tables, so that the backfill does not run each time. Add a unit test of the backfill.

### S4. `npm run build:google-db` removes `classTags`, with no warning

- Files: `server/buildGoogleFontsDb.ts` (unchanged; it calls `scanFont`, which writes `colorFormats` but no `classTags`), `package.json` (`enrich:google-db` is a separate script).
- Scenario: AGENTS.md tells agents to run `npm run build:google-db` after a change to `unreliableContrast.ts`. If they do not also run `enrich:google-db`, the DB loses all class tags. Then all subcategories, Glyphic and Blackletter become empty, and the Text rule falls back to the file category. The Google DB tests in `test/taxonomy.test.ts:151-180` can find this, but only if somebody runs them.
- Fix hint: call the enrich step at the end of `buildGoogleFontsDb.ts`, or chain it in the npm script (`build:google-db": "tsx ... && tsx server/enrichGoogleDb.ts"`).

### S5. Tree controls with the same label are not distinguishable for screen readers

- File: `src/components/library/FacetToggle.tsx:28-37`, `src/components/library/CategoryTree.tsx:39-44`.
- Three rows are "Humanist" (Serif, Sans, Slab), and two are "Geometric" (Sans, Slab). Each checkbox is "Humanist" and each ✕ is "Exclude Humanist". In the elements list or in voice control, the user cannot tell them apart.
- The inherited exclusion (`is-inh-out`, `FacetToggle.tsx:23`) is only CSS (line-through, faint ✕). It has no accessible text.
- Fix hint: use `nodeLabel(id)` ("Serif › Humanist") for the `aria-label` of the checkbox and the ✕. Add `aria-description` (or `aria-describedby`) "Excluded by Serif" when `inheritedOut` is true.

### S6. Dead code

- `src/lib/filters/taxonomy.ts:209-218` `nodeMatches`: only tests use it, and it has other semantics than `model.ts` (`'out'` is ignored). The tests at `test/taxonomy.test.ts:52-76` thus test code that the app does not run. Remove it and move the cases to `passesTree` / `matches`.
- `src/lib/filters/categories.ts:9` `CAT_ORDER` and `:36` `isCatKey`: no use in `src/`, `server/` or `test/` after this PR.
- `src/lib/filters/storage.ts:25` the `valid` parameter of `restoreSelection`: only a test passes it. Remove it, or use it for the scripts (see N3).
- The CLAUDE.md rule: "No unused variables, imports, or dead code left behind." AGENTS.md lists `nodeMatches` as an open item, but that does not satisfy the rule.

### S7. New functions over the complexity budget (10)

- `src/lib/filters/taxonomy.ts:183` `treeNodes`: complexity 13 (new).
- `server/classTags.ts:74` `classTagsFor`: complexity 11 (new).
- `passesBasic`, `activeChips` and `restoreFilters` are still over 10, but each is lower than on master (14→12, 20→17, 12→12). No new function is longer than 40 lines.
- Fix hint: in `treeNodes`, move the override filter into a helper (`keepTop(ids, cat)`). In `classTagsFor`, move the score test into `keepsTag(path, score)`.

## Nits

- N1. `src/components/library/useFamilyFacts.ts:11-14` `regularOf` takes the first upright font when no font is 380–420. `taxonomy.md` says "weight nearest to 400". Probe: only KoHo changes its Text result (275 vs 300). Use the nearest weight.
- N2. Two meanings of "style count": the Styles filter uses `fonts.length` (`useFamilyFacts.ts:30`), the Text rule uses `styleCount()` (weights × slopes, `taxonomy.ts:156`). A variable family with 2 files has 2 styles in the filter and 18 for Text. Rename one of them, or write the difference in AGENTS.md.
- N3. `src/lib/filters/storage.ts:56`: stored script keys are not checked. `{"scripts":{"Foo":"in"}}` restores, shows "Requires Foo" and hides each family. Only the chip can clear it. Accept only `LATIN_ONLY` and the names in `SCRIPT_ORDER` (or the scripts of the library).
- N4. `src/components/library/AdvancedFilters.tsx`: "Latin only" in and another script in gives an empty result, with no hint. Consider making "Latin only" in and the other script includes exclusive.
- N5. `src/lib/filters/model.ts:47`: the comment "Empty until the taxonomy track fills it" is out of date.
- N6. `AGENTS.md:78` gives Text 160. The probe gives 177 with extended tags and with file meta (`classifyFamily` on the current DB). Update the number.
- N7. Revert to master: master `restoreFilters` reads the new object `cats` / `scripts` as not valid and gives empty lists. Nothing breaks, but the categories, the scripts and "Not Latin only" (`excludeLatinOnly` is not written anymore) are lost silently. This is acceptable. Write it in the PR body as a known effect of a revert.

## Checked and correct

- `matches` with the tree: Not Script + Script › Formal gives 1608 + 70 = 1678 families. Serif in + Slab out + Clarendon in works. An include beside an exception still restricts. Usage and the tree are separate AND groups. Scripts: includes are AND and excludes are AND NOT. "Not Latin only" is the same as the old `excludeLatinOnly`.
- Text rule vs T-004 decision 4: MONOSPACE in any list blocks Text (`top.has('monospace')` and `NOT_TEXT_META`). Easy Reading counts at any score. The italic and the 4 styles are required.
- T-010: design B, `aria-pressed`, X key with `aria-keyshortcuts`, "Not X" chips, AND for scripts, the specific node wins, "Latin only" as an item.
- Collapse of all children into the parent: Serif children 366 → Serif 517 (151 families without a leaf). AGENTS.md calls this intended (T-004 decision 2).
- Migration: old arrays → `'in'`; `sans-serif` → `sans`; `slab` → `serif/slab` in both tag modes; `excludeLatinOnly: true` → `{"Latin only":"out"}`; bad states, a reversed range and non-object input give defaults.
- Static build: `stripForWeb` (`server/staticDb.ts:56`) removes only `glyphSvgs`, so `classTags` and `colorFormats` stay.
- Dynamic facets: chips and `rangeActive` use the global extent; `facetedMetrics` uses one `matches` call per family; the unit test keeps it under 10 ms. The case of a stored range fully outside the dynamic extent is a known open item in AGENTS.md.
- `npx eslint .`: 33 errors, all old. No new lint warnings.

## Test results (2026-12-01)

- `npm run test:unit`: 166 pass, 0 fail.
- `npx playwright test e2e/library-*.spec.ts`: 35 pass (3.5 min).
- S1 reproduction: `checkState({serif:'in','serif/slab':'out'},'serif')` gives `checked`, and `checkState({'serif/slab':'out'},'serif')` gives `unchecked`.
