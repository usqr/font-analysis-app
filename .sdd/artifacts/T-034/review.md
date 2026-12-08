# Review of PR 4: `feat/axis-sweep..feat/compare-versions` (T-034)

Verdict: **Needs changes**. 1 blocking finding, 9 findings that are not blocking.

## Blocking

- `src/components/AnalyzeView.tsx:81`, `src/components/analyze/AddToCompare.tsx:29` (T-031): the new button makes the Analyze header too wide at a viewport of 1280 px. The family name goes to two lines and the header becomes 42 px higher. Thus 4 tests of `e2e/visual-measurements.spec.ts` fail at HEAD: Bungee Outline, Bungee Shade, Bodoni Moda, Playfair Display (stage 980 x 686 px, the baseline is 980 x 728 px). They failed in the full run and again in a rerun with `--repeat-each 2` (8 of 8). The same 4 tests pass on `feat/axis-sweep` (archive copy, Vite on 5173, same API server). T-031 and T-033 did not run this spec. Fix: keep the header height at 1280 px (for example, a smaller button, or a name that does not wrap). If the new height is intended, examine the new images and regenerate the baselines in the PR. Do not increase the tolerance.

## Not blocking

- `src/lib/comparedFont.ts:46-50` (T-033): `versionStyle` loses "Italic" for a weight between two names. Fraunces Italic at `wght:640` shows "Fraunces wght 640" in the list, the canvas and the baseline select (seen in the browser). The base branch showed the name of the nearest weight with "Italic". Roman and Italic at 640 of one family thus have the same name, and the Analyze tray label of the same version says "Italic". The same loss for 2 or more axes was there before. Add the slant, and a unit test of a slanted file at 640.
- `src/components/analyze/AddToCompare.tsx:15-23`, `src/lib/storage.ts:15-21`: with blocked storage the button says "In Compare", but the entry is lost. Seen in the browser with `setItem` blocked, and with both `getItem` and `setItem` blocked: Compare is empty, and Analyze says "Add to Compare" again after Back. No page error. `AGENTS.md` permits state that "lasts for the page only", so it is not blocking, but the button gives a false success. The Library works, because it sends `ids`. Read the list again after the write and show a reason if the entry is not there, or keep the list in memory. No test.
- `src/lib/comparedFont.ts:62-64` (T-031 label deviation): accepted. The plan says family plus `versionLabel`, which gives "Lato Default" for each static Lato file. The style label is correct, and the Italic/width name keeps different files apart. The user did not approve this difference from the plan, so the orchestrator must report it. Two results: the same key has two labels ("Akshar Bold" from the Library, "Akshar wght 700" from Analyze), and `editedEntry` (line 71) drops the width name after an edit. No unit test has a width name.
- `src/components/compare/MetricsTable.tsx:40-41`: the column header shows only the family. Two versions of one font give "Akshar", "Akshar" (seen). Only the dot color and the `title` tell them apart (WCAG 1.4.1). The base branch had this too, but this PR makes it usual. Show the style in the header.
- `src/components/compare/CompareStage.tsx:14`, `src/components/CompareView.tsx:66`: the accessible name of the overlay ("in Akshar, Akshar") and "Labels show Akshar" do not name the version. `StackedStage` does.
- `src/components/compare/useCompareAnalysis.ts:32-43`: one measurement takes 240-290 ms on the main thread (Akshar, Inter, Playfair, Roboto Flex, Fraunces, measured in Node with other tests in progress). A pause of 80 ms in a drag starts it, so a drag that continues can stop for that time. The design lists this as an anti-goal, but the plan permits it (one font for each task). `axisSweep.worker.ts` could do the work. The per-edit work (`fontAt`, `comparedMetrics`, `layoutText`) is 1-5 ms, which is good.
- `src/components/compare/useCompareRefs.ts:120-127`: the cleanup clears the timer, so an edit in URL mode is lost if the user leaves the page in less than 80 ms. The receipt reports it. The plan asks for 80 ms, but a flush at unmount is not there.
- `src/components/AnalyzeView.tsx:44`: cyclomatic complexity 13 -> 15 and 60 -> 61 lines (limits 10 and 40). `ComparePanel.tsx:25` has 85 lines. Move the condition into `AddToCompare`. No other changed function that was checked is over the limits.
- Tests that are missing: the "..." state, a baseline that goes away, a failed measurement (`safeValues`), a failed or blocked storage write, a static file with a width name, and different UPMs in the browser (only `cellDiff` has a unit test).

## Review Focus

- Item 3 (contrast `null`): correct. "–" and no difference, unit and e2e (Bungee Shade).
- Item 5 (different UPM): correct. `cellDiff` compares the UPM of the two fonts only. UPM is a unit row, so it shows no difference.

## Scope

- No unrelated change and no dependency change. `measureValues` comes out of `measureSample` without a change of behavior. The `versionStyle` change (T-033) is outside plan Task 10, and the receipt reports it.
