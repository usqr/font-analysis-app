# Receipt — T-019 Monospace is never Text (Easy Reading path too)

**Agent:** textfix   **Status:** done   **Attempt:** 1

## What changed
- `src/lib/filters/taxonomy.ts` — `isText` returns false first when the family has the `monospace` tree node (from `/Monospace/` tags, `MONOSPACE` metadata or the resolved category). This check comes before the Easy Reading return. A user override to another category removes the `monospace` node, so the override still wins.
- `src/lib/filters/taxonomy.ts` — T-008 nit (line 160): `textCategory` now takes the serif/sans category only from tags that do not start with `stroke`. `stroke:SERIF` / `stroke:SANS_SERIF` alone no longer count. On the Google DB, this changes no family.
- `test/taxonomy.test.ts` — 4 new asserts in "text rules" (monospace tag, monospace + Easy Reading, METADATA MONOSPACE + Easy Reading, stroke-only) and 1 new DB test: Atkinson Hyperlegible is Text, Atkinson Hyperlegible Mono is not (extended and metadata tag modes).

## Acceptance criteria
- [x] Atkinson Hyperlegible Mono not Text — DB test, both tag modes. Text count on the Google DB (extended): 161 → 160; monospace families with Text: 1 → 0.
- [x] Regression test — without the fix, 2 of the new tests fail; with the fix, they pass.
- [x] `npm run test:unit` passes — 163/163.

## Verification run
```
$ npm run test:unit
ℹ tests 163  ℹ pass 163  ℹ fail 0
$ npx eslint src/lib/filters/taxonomy.ts test/taxonomy.test.ts   -> exit 0
$ npx tsc -b                                                     -> exit 0
```

## Not done / deliberately deferred
- Note: in the DB, Atkinson Hyperlegible Mono has no `/Purpose/Easy Reading` tag (only "Next" has it). It was Text through the normal rule, because `/Monospace/` was not excluded. The fix covers both paths, and unit tests cover the Easy Reading path.
- `/Monospace/` was not added to `NOT_TEXT_TAGS`: the `top.has('monospace')` check covers it and also covers local fonts.
- Other T-008 nits are outside `taxonomy.ts`, or not small: `nodeMatches` vs `model.ts` `treePasses` duplication (needs `model.ts`, T-011); dead `FamilyFacts.color`; `classifyFamily` in the `isStarred` memo (`useFamilyFacts.ts`); `collapse` parent semantics (`categories.ts`); `enrichGoogleDb.ts` drops `colorFormats` when a file is missing; `colorTables.ts` COLR version > 1; missing tests for `enrichGoogleDb main()` and `CategoryTree` open state. No new tasks filed.

## For the reviewer
- A human must still confirm that monospace wins over Easy Reading (T-008 review). This change applies T-004 decision 4 as written.

## Follow-ups filed
- none
