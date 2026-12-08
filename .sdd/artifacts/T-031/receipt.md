# Receipt — T-031 Add to Compare from Analyze

**Agent:** add-compare   **Status:** done   **Attempt:** 1

## What changed
Commit `6617a54` on `feat/compare-versions` (from `feat/axis-sweep`, 9baf195).
- `src/lib/compareEntries.ts`: `addState`.
- `src/lib/comparedFont.ts`: `versionEntry(meta, font, values)` makes the entry.
- `src/components/analyze/AddToCompare.tsx` (new), `AnalyzeView.tsx`: the button.
- `src/styles/ui.css`, `analyze.css`: the `aria-disabled` button and the reason text.
- `test/compareEntries.test.ts`, `test/comparedFont.test.ts`, `e2e/compare-axes.spec.ts`, `AGENTS.md`.

## Acceptance criteria
- [x] Unit test of addState passes: add, in, full
- [x] e2e/compare-axes.spec.ts passes: two versions from Analyze — 8 passed

## Verification run
```
Before the code: the unit files failed (missing exports); e2e 2 failed, 1 passed (the upload test: no button)
$ npx tsx --test test/compareEntries.test.ts test/comparedFont.test.ts -> 14 pass, 0 fail
$ npx tsc -b                -> no errors
$ npx eslint .              -> 33 problems (the old baseline)
$ npm run test:unit         -> 228 pass, 0 fail
$ npx playwright test e2e/compare-axes.spec.ts -> 8 passed
$ npx playwright test e2e/analyze-axes.spec.ts -> 40 passed
$ npm run build:pages       -> built
$ npx playwright test -c playwright.static.config.ts -> 8 passed (test:static)
```
The Playwright runs used `--output` in the scratchpad.

## Not done / deliberately deferred
- The other e2e specs did not run.
- The upload test passed before the code. It only guards the behavior.

## For the reviewer
- Label: the plan says the family plus `versionLabel`. A static file would then always show "Default". Thus a static file uses the Library label ("Lato Bold Italic"). A slanted variable file or a width adds its name ("Akshar Italic CTRS 50").
- The button shows only if `lib.meta.id === fontId`. This is stricter than "`fontId` is set". After a failed load, the old font stays on the page while `fontId` is the new one.
- The button uses `aria-disabled`, so a click keeps the focus. The reason is visible text.
- If storage is blocked, the button says "In Compare", but Compare does not get the entry. No test covers this.
- If a different browser tab changes the tray, the button reads the new tray only at the click.

## Follow-ups filed
- None
