# Receipt — T-012 Polarity UI: build the chosen control and apply it to tree, scripts and chips

**Agent:** toggler   **Status:** done   **Attempt:** 2

## Attempt 2 (T-013 review, blocking finding)
- `src/lib/filters/categories.ts` — `coveringAncestor` now uses the nearest ancestor with a value (`nearestSet`); an excluded nearer ancestor gives "unchecked". New export `inheritedOut(sel, id)`. `collapse` does not turn an excluded parent into `'in'`. `setNode(…, 'in')` on an excluded key that an included ancestor covers drops the key (review nit).
- `src/components/library/FacetControl.tsx` — optional prop `inheritedOut` (doc + 1 line).
- `src/components/library/CategoryTree.tsx` — passes `inheritedOut={inheritedOut(cats, node.id)}`.
- `src/components/library/FacetToggle.tsx` — renders its own checkbox (so it can carry `aria-keyshortcuts="x"`, also on the ✕); class `is-inh-out` gives the faint inherited ✕ and a muted line-through label.
- `src/styles/library.css` — appended "Inherited exclusion" block.
- `test/categories.test.ts` — 3 tests: the Serif + Not Slab case (`checkState`, `inheritedOut`, `setNode(…, undefined)` keeps siblings, explicit include wins and clears cleanly); every child included under an excluded parent keeps the `'out'`; redundant-key drop.
- `e2e/library-include-exclude.spec.ts` — new test: Serif + Not Slab (Slab excluded with the X key on the ✕): Clarendon/Geometric/Humanist unchecked with 3 inherited marks; check then uncheck Clarendon leaves the siblings unchecked; the chips are exactly "Serif" and "Not Serif › Slab".
- Verification: `npx tsx --test` categories + libraryFilters 46 pass; `npm run test:unit` 167 pass 0 fail; `npx playwright test e2e/library-include-exclude.spec.ts e2e/library-categories.spec.ts` 11 passed (`e2e-attempt2.log`); `npx tsc -b` and eslint on touched files clean.
- Still not done: "Require scripts" → "Scripts" title (AdvancedFilters.tsx belongs to T-015); no e2e for the `(hover: none)` rule.

## What changed (attempt 1)
- `src/components/library/FacetToggle.tsx` (new) — design B behind `FacetControl`: the `CheckboxChip` includes (keeps `mixed`), a ✕ button excludes (`aria-pressed`, label "Exclude X", title "Exclude X (X)"). The X key on the focused checkbox or ✕ toggles the exclusion (no Alt/Ctrl/Meta).
- `src/components/library/FilterSidebar.tsx` — passes `Control={FacetToggle}` to `CategorySection` and `AdvancedFilters` (2 props + import).
- `src/components/library/AdvancedFilters.tsx` (T-015 file, minimal) — removed the T-011 shim checkbox "Exclude basic-Latin-only"; `ScriptSection` now gets `[LATIN_ONLY, ...scripts]`, so "Latin only" is a normal script item. Nothing else touched.
- `src/components/LibraryView.tsx` — active chip gets class `fchip is-out` when `chip.out` ("Not X" chips).
- `src/styles/library.css` — appended block "Include / exclude control (T-012)": ✕ hidden (opacity 0) until row hover/focus-within or pressed; in tree rows the ✕ sits after the count (`display: contents` + `order`); on chips the ✕ is a right segment (width 0 until hover/focus/out); excluded rows/chips use `--danger` with line-through; `(hover: none)` shows the ✕ always at 32 px.
- `e2e/library-include-exclude.spec.ts` (new, 5 tests).

## Keyboard path
1. Tab moves through each tree row: twisty (if any) → checkbox → ✕ "Exclude <label>". Script chips: checkbox → ✕.
2. Space on the checkbox includes / clears the value. On an excluded row, Space includes it (the exclusion goes away).
3. Space or Enter on the ✕ excludes / clears. The ✕ becomes visible when it or its row has focus.
4. X on a focused checkbox or ✕ toggles the exclusion without a Tab.
5. Active chips: Tab to "Remove filter Not X", Enter/Space clears it.

## Acceptance criteria
- [x] `e2e/library-include-exclude.spec.ts`: exclude Script hides the script families (names found with Script included are all gone); Sans + not Sans › Rounded shows none of the rounded families; "Remove filter Not Script" clears it; the exclusion survives a reload. Plus: "Latin only" chip can be excluded.
- [x] Keyboard-only test (Tab, Space, Shift+Tab, X) passes.
- [x] Existing e2e pass: features, state, categories, dynamic-filters.

## Verification run
```
$ npx playwright test e2e/library-include-exclude.spec.ts e2e/library-categories.spec.ts e2e/library-features.spec.ts e2e/library-state.spec.ts e2e/library-dynamic-filters.spec.ts
2 failed, 31 passed (3.8m)   -> both in library-categories: "Execution context was destroyed ... navigation" (Vite HMR reload from concurrent edits)
$ npx playwright test e2e/library-categories.spec.ts e2e/library-include-exclude.spec.ts
10 passed (1.2m)
$ npx tsc -b            -> exit 0
$ npx eslint <touched files> -> exit 0
```
Logs: `.sdd/artifacts/T-012/e2e.log`, `.sdd/artifacts/T-012/e2e-rerun.log`. Visual check done with a screenshot (tree, scripts, Not X chips).

## Not done / deliberately deferred
- (Attempt 2 added the inherited ✕.)
- No roving tabindex: each row costs two Tab stops (as in the prototype notes).
- The section title stays "Require scripts", though it now holds "Latin only" and excludes.

## For the reviewer
- `setNode` with `'in'` on an excluded key only replaces that key (T-007 code); it does not run the whole-branch rule. Model unchanged.
- The tree ✕ order relies on `.tree-line .facet-toggle { display: contents }`; any T-015 / T-007 change to `.tree-line` markup affects it.

## Follow-ups filed
- none
