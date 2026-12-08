# Receipt — T-039 Wait for the open hover panel in library-state and library-features e2e

**Agent:** claude   **Status:** done   **Attempt:** 1

## Cause
This is the same defect as T-038. The `.tile-panel` hover panel slides from `translateY(-4px)` to `none` in 200 ms (`--dur-in`). A click on a button that moves makes Playwright scroll. Then the tile can move away from the pointer, and the panel closes with `pointer-events: none`.

## What changed
Only test files changed. Each change adds one assertion after the hover: `expect(tile.locator('.tile-panel')).toHaveCSS('transform', 'none')`. This is the pattern of be8d677. There are no retries, longer limits or weaker assertions.

- `e2e/library-state.spec.ts`: the `addToTray` helper waits for the panel before it clicks `button.cmp-btn`.
- `e2e/library-features.spec.ts`:
  - `openPanel` waits for the panel. The test "the weight slider of a variable tile changes the specimen" uses it.
  - The test "the italic button swaps the static font file" waits for the panel after its hover.

In the list layout, `.is-list .tile-panel` always has `transform: none`, so the wait passes at once there.

## Acceptance criteria
- [x] Both specs pass 20 repeats under load:
  `npx playwright test e2e/library-state.spec.ts e2e/library-features.spec.ts --repeat-each=20 --workers=8`
  Result: 440 passed, 0 failed, 0 flaky, 18.5 min. The run log is not committed (`.gitignore` excludes `.sdd/**/*.log`). The machine has 16 CPUs.

## Verification run
- `npx eslint e2e/library-state.spec.ts e2e/library-features.spec.ts`: 1 error, `no-explicit-any` at `library-features.spec.ts:235`. It is one of the 33 old errors. This change does not add it.

## For the reviewer
- The old tests did not fail in a known run. The change removes the race that T-038 found in the same pattern of hover and click.
