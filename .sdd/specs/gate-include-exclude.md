# GATE (human): choose the include/exclude design

**Ledger ID:** T-010   **Agent:** human   **Depends on:** T-009

## Goal
Get the user's choice of the include/exclude control and its semantics before T-011 starts.

## Context
Show the user the prototypes in `design/include-exclude/`, the screenshots in `.sdd/artifacts/`, and the comparison in `.sdd/artifacts/include-exclude-options.md`.

## Questions to ask the user
1. Which option do you choose (A tri-state chip, B hover ✓/✕, C modifier-click, D exclude list), or which mix?
2. If a parent is excluded and a child is included (for example "not Sans" but "Sans/Rounded"), which rule applies: the child wins, the parent wins, or the UI prevents the conflict?
3. Which facets get exclude: categories, usage (Text, Color), scripts, source?
4. Must `excludeLatinOnly` become a normal script exclusion?
5. How must a chip show an exclusion ("Not Script", a strike-through, a color)?

## Change
Record the answers in the receipt.

## Acceptance criteria
- [ ] The receipt records the chosen option and its semantics: parent/child conflicts and the facets that get exclude.

## Out of scope
Implementation.
