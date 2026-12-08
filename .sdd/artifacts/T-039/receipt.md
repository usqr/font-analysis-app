# Receipt — T-039 Wait for the open hover panel in library-state and library-features e2e

**Agent:** claude   **Status:** done   **Attempt:** 1

## Cause
This is the same defect as T-038. The `.tile-panel` hover panel slides from `translateY(-4px)` to `none` in 200 ms (`--dur-in`). A click on a button that moves makes Playwright scroll. Then the tile can move away from the pointer, and the panel closes with `pointer-events: none`.

## What changed
Only test files changed. Before the hover, the helpers scroll `.tile-panel` into view. The panel hangs below its tile, so a scroll on the tile can leave the panel buttons out of view. After the hover, they wait for `expect(tile.locator('.tile-panel')).toHaveCSS('transform', 'none')`. This is the pattern of be8d677. There are no retries, longer limits or weaker assertions.

- `e2e/library-state.spec.ts`: the `addToTray` helper scrolls the panel into view, hovers, and waits for the panel. Then it clicks the `button.cmp-btn` inside the hovered tile. The old locator took the nth compare button on the page.
- `e2e/library-features.spec.ts`: `openPanel(tile)` scrolls the panel into view, hovers, and waits for the panel. The tests "the weight slider of a variable tile changes the specimen" and "the italic button swaps the static font file" use it.

In the list layout, `.is-list .tile-panel` always has `transform: none`, so the wait passes at once there.

## Acceptance criteria
- [x] Both specs pass 20 repeats under load:
  `npx playwright test e2e/library-state.spec.ts e2e/library-features.spec.ts --repeat-each=20 --workers=8`
  Result on 53390e3: 440 passed, 0 failed, 0 flaky, 18.5 min. The run log is not committed (`.gitignore` excludes `.sdd/**/*.log`). The machine has 16 CPUs.

## Verification run
- `npx eslint e2e/library-state.spec.ts e2e/library-features.spec.ts`: 1 error, `no-explicit-any` at `library-features.spec.ts:234`. It is one of the 33 old errors. This change does not add it.

## For the reviewer
- The old tests did not fail in a known run. The change removes the race that T-038 found in the same pattern of hover and click.
