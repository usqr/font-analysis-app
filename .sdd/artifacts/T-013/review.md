# T-013 review: T-011 (polarity model) and T-012 (polarity UI)

**Verdict: Needs changes** (1 blocking finding, reopen T-012).

## Blocking
- src/lib/filters/categories.ts:81-87 (`coveringAncestor` / `checkState`) with src/components/library/CategoryTree.tsx:94. A node under an excluded node shows as **checked** when a higher node is included. Example: `{serif:'in', 'serif/slab':'out'}` gives `checkState(..., 'serif/slab/clarendon') === 'checked'` (confirmed with tsx). The Clarendon checkbox is checked, but the model hides its families. Then a click on that checkbox calls `uncheck()`. It expands the siblings to `'in'`: the result is `{'serif/slab':'out', ..., 'serif/slab/geometric':'in', 'serif/slab/humanist':'in'}` (confirmed). Because "the more specific node wins", the geometric and humanist slab families come back, while the "Not Serif › Slab" chip still shows. This gives a wrong filter result in the main feature path ("include X, exclude X › Y", one level deeper). Fix: `coveringAncestor` must stop at the nearest ancestor that has a value, and an `'out'` ancestor gives "unchecked" (the prototype `shown()` in design/include-exclude/shared.js uses the nearest ancestor). Add a unit test in test/categories.test.ts for `checkState` and for `setNode(..., undefined)` under an excluded node. T-012 permits polarity bug fixes with a test.

## Non-blocking (nits)
- src/lib/filters/categories.ts:125-128 `setNode`: `'in'` on an excluded key that an included ancestor covers keeps a redundant key (`{sans:'in','sans/rounded':'in'}`). The chips then show "Sans" and "Sans › Rounded". Drop the key when an ancestor already covers it.
- src/components/library/AdvancedFilters.tsx:13: the title "Require scripts" now also holds "Latin only" and excludes (T-012 receipt notes it). Suggest "Scripts".
- src/components/library/FacetToggle.tsx:16-20: the X shortcut has no `aria-keyshortcuts`; only the `title` names it, so screen readers do not announce it. Add `aria-keyshortcuts="x"` on the checkbox and the ✕ button.
- No inherited ✕ hint on the children of an excluded node (design B prototype has one). Already deferred in the T-012 receipt. The blocking fix above partly covers the wrong state.
- Test gaps: no test for the X key on the ✕ button (only on the checkbox, e2e:89); no test for the `(hover: none)` rule (src/styles/library.css, `@media (hover: none)`), so the touch path of design B has no check; no unit test for the `setNode` redundant-key case.

## Checked, no finding
- model.ts `passesTree`/`withExcludes` agree with `matchCats` in shared.js for the tested cases. Decision 3 (more specific wins), the multi-class case (`classes` set) and the usage group are correct. Scripts: includes AND, excludes AND NOT (decision 2). `LATIN_ONLY` is a normal item (decision 4), and the stored `excludeLatinOnly` migrates (storage.ts:157).
- Complexity: each new function is under 40 lines. `withExcludes` has about 6 branches. FacetToggle is 32 lines.
- Accessibility: the ✕ is a `<button aria-pressed>` with the label "Exclude X". Indeterminate parents use `input.indeterminate`. The ✕ shows on focus-within (e2e checks opacity 1).
- UI against design B (T-010): checkbox includes, ✕ at the row end excludes, shows on hover/focus, always on `(hover: none)`, X key, "Not X" chips above the grid (`fchip is-out`). Matches.
- Scope: the AdvancedFilters.tsx and FilterSidebar.tsx edits are the wiring that the spec asks for. No dependency change.

## Commands run
- `npm run test:unit`: 164 pass, 0 fail (unit.log).
- `npx tsc -b --noEmit`: exit 0, no output.
- `npx eslint src/lib/filters src/components/library src/components/LibraryView.tsx e2e/library-include-exclude.spec.ts test/libraryFilters.test.ts`: no warnings.
- `npx playwright test e2e/library-include-exclude.spec.ts`: 5 passed (e2e.log).
- `npx playwright test e2e/library-categories.spec.ts e2e/library-state.spec.ts`: 8 passed (e2e-related.log).

## Re-review after T-012 attempt 2 (2026-12-01)
**Verdict: Ready.** The blocking finding is fixed.
- categories.ts `nearestSet`/`coveringAncestor`: an excluded nearer ancestor now stops the cover. Confirmed with tsx: `checkState({serif:'in','serif/slab':'out'}, 'serif/slab/clarendon')` is `unchecked`, and `setNode(..., clarendon, undefined)` leaves the selection unchanged.
- The redundant-key nit is fixed: `setNode({sans:'in','sans/rounded':'out'}, 'sans/rounded', 'in')` gives `{sans:'in'}`.
- `aria-keyshortcuts="x"` is on the checkbox and the ✕ (FacetToggle.tsx:29,35). The inherited ✕ hint was added.
- Still open, non-blocking: "Require scripts" title (moved to T-017); no test for the `(hover: none)` rule.
- Runs: `npm run test:unit` 167 pass 0 fail (unit-2.log); tsc exit 0; eslint on touched files exit 0; `npx playwright test e2e/library-include-exclude.spec.ts e2e/library-categories.spec.ts` 11 passed (e2e-2.log).
