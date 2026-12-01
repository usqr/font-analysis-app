# Include / exclude: options for T-010

**Task:** T-009. **Prototypes:** `design/include-exclude/index.html` (open the file directly; no server is necessary).

## Shared semantics (all four prototypes)

- Includes are OR inside a group (Category, Usage, Scripts). Groups combine with AND.
- Excludes are AND NOT.
- Exclude a parent and include a child: **the more specific node wins**. "Not Script" + "Script › Formal" gives all non-script families plus the formal scripts. An include under an excluded parent is an exception. It does not restrict the other branches.
- A value on a parent replaces the same value on its children (the T-007 whole-branch rule).
- The children of an excluded parent show an inherited, faint exclusion.
- The active chips say "Not Script", in the exclusion color. The tree shows a line-through.

The model is in `design/include-exclude/shared.js` (`matchCats`, `matches`). The Query panel on each page prints the expression. The sample list shows which of 24 real families match.

## Comparison

| | A · Tri-state | B · Hover ✓ / ✕ | C · Modifier / right-click | D · Exclude list |
|---|---|---|---|---|
| Discoverability | Medium. The ✕ shows only after a second click. | High on hover or focus. Always visible on touch. | Low. Only a help text and a toast. | High. The box is always visible. |
| Accessibility | Weak. A native checkbox cannot say "excluded", so the control is a button with the state in its name. The cycle must be learned. | Good. A standard checkbox plus a standard toggle button (`aria-pressed`). Two Tab stops per row (a roving tabindex fixes this). | Weak. The exclusion is invisible to the checkbox. It needs `aria-description`, an X key and a menu. | Good. A native `<select>` with option groups and a list of remove buttons. The list has 32 entries. |
| Mobile / touch | Works with taps. Three taps from include back to off. | Works. The ✕ is always visible at 32 px on `(hover: none)`. | Poor. A long-press conflicts with text selection and link previews. | Works with the native picker. Drag does not work on touch. |
| Conflict with the T-007 tree checkboxes | High. It replaces the checkbox, and "mixed" (–) and "exclude" (✕) are two different third states on one box. A click on a checked box excludes, it does not clear. | None. The checkbox keeps its meaning. The ✕ is a separate target at the row end. | Medium. No new control, but a plain click on an excluded row silently includes it. | None. The tree is unchanged. An excluded row gets a disabled checkbox. |
| Space in the sidebar | None | One 22 px column | None | One extra box (about 100 px) |
| "Not Script" visible in the tree | ✕ box | ✕ button stays visible, line-through | "NOT" tag, line-through | Line-through, plus the chip in the box |
| Implementation cost (T-012) | Medium: custom control, own ARIA | Low: one extra button in `FacetControl` | Medium: menu, key handler, long-press | Medium: a new section and a select; the drag is optional |

Screenshots (same case on each page: "Not Script, but Formal" + "Not Cyrillic"):

- `.sdd/artifacts/include-exclude-index.png`
- `.sdd/artifacts/include-exclude-a-tristate.png`
- `.sdd/artifacts/include-exclude-b-hover-buttons.png` (the pointer is on the Slab row, so its ✕ shows)
- `.sdd/artifacts/include-exclude-b-hover-buttons-mobile.png` (390 px, touch: the ✕ column is always visible)
- `.sdd/artifacts/include-exclude-c-modifier-click.png` (the right-click menu is open on Slab)
- `.sdd/artifacts/include-exclude-d-exclude-list.png`

## Recommendation: B (checkbox + hover ✕)

- B is the only option with no conflict with the T-007 checkbox and only standard ARIA states.
- It is direct on touch, because the ✕ is always visible on `(hover: none)`.
- It fits the `FacetControl` seam: the row draws one more button, and the model gets `'out'`.
- Take two parts from the others. From C: the X key on a focused row as a keyboard shortcut. From D: the "Not X" chips above the grid, which are the single place to see and remove all exclusions.
- Reject A: the tri-state box fights the indeterminate state of a parent. Reject C as the main control: it is hard to find and weak on touch. D is the fallback if the user wants zero change to the tree rows.

## Questions for the gate (T-010)

1. **Scripts: OR or AND?** The app now treats the script chips as "Require scripts" (AND: `f.scripts.every(...)` in `libraryFilters.ts` at HEAD). The spec says that includes are OR in each group, and the prototypes use OR. The user must choose. AND is more useful for scripts ("Cyrillic and Greek").
2. **Is "the more specific node wins" the correct rule?** The other choice is "exclude always wins". That choice makes "Not Script" + "Formal" give no formal scripts, which is not useful.
3. **`excludeLatinOnly`:** can it become a normal exclusion? There is no "Latin only" chip yet. It could be a "Latin only" item in the Scripts group, which the user can exclude.
4. **The ✕ on touch** adds a column of marks. Is that acceptable, or must the ✕ show only on a selected row?

## Limits of the prototypes

- The counts are approximate (Google tags CSV with score ≥ 50; DB `scriptSupport`). T-003 / T-006 give the real counts. The T-003 taxonomy artifact did not exist yet, so the tree is the proposed tree from `.sdd/specs/taxonomy-research.md`.
- No screen reader was run. The accessibility notes come from the ARIA roles used. Keyboard paths were checked with Playwright (A: Space, Shift+click, Delete; B: Tab to ✕ + Space; C: X, Shift+F10 menu; D: drag to the box).
