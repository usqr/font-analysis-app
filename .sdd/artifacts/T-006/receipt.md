# Receipt — T-006 Taxonomy classifier library

**Agent:** classifier   **Status:** done   **Attempt:** 1

## What changed
- `src/lib/filters/taxonomy.ts` (new) — `TAXONOMY` (path ids, labels, color tokens), `classifyFamily`, `nodeMatches`, plus helpers `ancestorsOf`, `metaValue`, `styleCount`, `isColorFamily`, `allNodes`, `TEXT_RULES`.
- `src/components/library/useFamilyFacts.ts` — fills `FamilyFacts.classes` (`classifyFamily`) and `FamilyFacts.color` (`isColorFamily`).
- `test/taxonomy.test.ts` (new) — 15 tests.

## Acceptance criteria
- [x] `test/taxonomy.test.ts` covers the parent/child match and the fallback for local fonts without tags.
- [x] Merriweather and Source Serif 4 are "text". Abril Fatface and Lobster are not. The test reads `google-fonts-db.json`, with both tag modes. Until T-005 adds `classTags` to the DB, the test uses the real METADATA.pb and families.csv values (score >= 50) of the 4 families.
- [x] `npm run test:unit`: 152 pass, 1 fail. The fail is `test/dynamicFacets.test.ts` "3,600 families take less than 10 ms per filter change" (T-014, not my file). It is a timing test. It passes alone (8/8), and it does not import my code. It fails only in the full parallel suite.

## Verification run
```
$ npx tsx --test test/taxonomy.test.ts      -> pass 15, fail 0
$ npm run test:unit                          -> pass 152, fail 1 (dynamicFacets timing, see above)
$ npx eslint <the 3 files>                   -> exit 0
$ npx tsc -p tsconfig.app.json --noEmit      -> exit 0
```
Log: `.sdd/artifacts/T-006/checks.log`.

## Decisions (contract for T-005, T-007, T-011)
- Node ids: `serif`, `serif/{humanist,garalde,transitional,didone,slab}`, `serif/slab/{clarendon,geometric,humanist}`, `sans`, `sans/{grotesque,neo-grotesque,geometric,humanist,rounded}`, `glyphic`, `script`, `script/{formal,informal,upright}`, `blackletter`, `display`, `display/{stencil,inline-shaded,pixel,woodtype,brush}`, `monospace`, `usage`, `usage/text`, `usage/color`.
- `classTags` format that the classifier reads: Google tag paths as in families.csv (`/Serif/Didone`), already filtered at score 50 by T-005. METADATA values as an upper-case token, with an optional prefix: `category:SERIF`, `stroke:SLAB_SERIF`, `classifications:DISPLAY` (also `=` or `/` as separator, or a bare `SERIF`). If T-005 uses another form for METADATA, change `metaValue()` only.
- `/Purpose/Easy Reading` gives Text at any score in the research. If T-005 drops it below 50, only some of the 14 families get it.
- Top level: tags and METADATA values. The resolved category (`resolveCategory`) is added only when the family has no class tags (local fonts, or the DB before T-005), or when its origin is `analysis` or `override`. The DB file category alone is weak (Merriweather has "sans-serif"), so it does not add a node when tags exist.
- User override: each top-level node other than the override category is removed (with its children).
- Local fallback: parent only, no name heuristics (T-004). Text for local fonts uses the resolved category (serif or sans) in place of METADATA.
- Text excludes MONOSPACE in any METADATA value (Red Hat Mono), and DISPLAY, HANDWRITING, SYMBOLS, and `/Script/`, `/Theme/`, `/Special use/` tags.
- `nodeMatches`: tree nodes OR, usage nodes OR, the two groups AND. `'out'` is ignored (T-011).
- Color tokens: existing `--cat-*` tokens. New nodes use `var(--cat-glyphic, var(--cat-sans))`, `var(--cat-blackletter, var(--cat-display))`, `var(--cat-text, currentColor)` etc., so T-007 can define them in `src/styles/tokens.css`.

## Not done / deliberately deferred
- `model.ts` `passesCats` still uses `fam.cat`. The switch to `nodeMatches` belongs to T-007/T-011 (model.ts is T-011's file).
- PANOSE and `post` fallbacks: no data in the DB or scanner (T-005 scope does not add them).

## For the reviewer
- `treeNodes()` in taxonomy.ts: the rule for when the resolved category adds a node.
- `metaValue()` must agree with the METADATA form that T-005 writes.

## Follow-ups filed
- none (ledger note to T-005 about the `classTags` form)
