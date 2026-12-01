# Open design: throwaway prototypes for include/exclude

**Ledger ID:** T-009   **Agent:** general-purpose (use the `prototype` skill)   **Depends on:** none

## Goal
Show the user several ways to include and exclude facets, so the user can choose at T-010.

## Context
- Existing design prototypes: `design/library-redesign`. Use the same style.
- The proposed category tree is in `.sdd/specs/taxonomy-research.md`. The script chips are in `FilterSidebar.tsx`.
- The tree rows use checkboxes for whole-branch selection (T-007). The exclude control must not conflict with them.

## Change
Make at least 4 static HTML prototypes in `design/include-exclude/`. Use the real category tree and the script chips:
- A: a tri-state chip: off → include → exclude.
- B: hover buttons ✓ / ✕ on each row.
- C: modifier-click or right-click to exclude.
- D: a separate "Exclude" list or drop zone.

Each prototype states its semantics: includes are OR in a group; excludes are AND NOT; the case "exclude a parent, include a child" has a clear rule. Each prototype also covers the keyboard, the screen reader, touch, and how the chips show an exclusion ("Not Script").

## Out of scope
Changes to `src/`.

## Acceptance criteria
- [ ] The prototype files open without a server.
- [ ] `.sdd/artifacts/include-exclude-options.md` compares the options (discoverability, accessibility, mobile, conflicts with the tree checkboxes) and gives a recommendation.
- [ ] A Playwright screenshot of each prototype is in `.sdd/artifacts/`.

## Verification
```bash
ls design/include-exclude/*.html
ls .sdd/artifacts/include-exclude-options.md .sdd/artifacts/*.png
```
