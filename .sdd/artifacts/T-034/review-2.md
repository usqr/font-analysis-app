# Review 2 of PR 4: commit 1dc8101 (T-034)

Verdict: **Ready with nits**. 0 blocking findings, 4 new findings that are not blocking.
This file adds to `review.md`, which covers the full branch diff. This review covers `1dc8101` only.

## Findings of review.md

- Blocking, header height at 1280 px: **fixed**. The 22 tests of `visual-measurements.spec.ts` pass, and the commit changes no PNG.
- `versionStyle` slant: fixed, with unit tests.
- Blocked storage: fixed. The e2e test covers a blocked `setItem`. No test covers a blocked `getItem`.
- Table header, overlay name, "Labels show": fixed, with e2e tests.
- Condition in `AnalyzeView`: moved into `AddToCompare`. Complexity was not measured again.
- Open (T-043 deferred them): T-031 label deviation (the orchestrator must report it to the user), `editedEntry` width name, main-thread measurement, flush at unmount, `ComparePanel` length, and the tests for "...", a removed baseline, `safeValues` and different UPMs in the browser.

## Header note, 901-1200 px (full tray, dark theme, local server with all 6 buttons)

Widths 901, 960, 1024, 1100, 1150, 1200, and also 1280, 1366, 1440. Fonts: Akshar, Playfair Display, IBM Plex Sans Condensed. The probe compared the note box with the boxes of the buttons, name, meta line, category and tabs. The page had no horizontal overflow.

- `src/styles/analyze.css:147` (not blocking): when the actions wrap to their own line, the note box goes from y=150 to 168 and the tab boxes start at 167. The overlap is 1 px. Seen for Playfair Display at 901 px, and IBM Plex Sans Condensed at 901, 960 and 1024 px. The text does not cover a tab label, but it touches the bottom border of the header (seen in the 901 px image). Add bottom space when the note shows.
- `src/styles/analyze.css:147` (not blocking): in that layout, the note is at the right end of the button row, below "Edit path" and "Remove". "Add to Compare" is at the left end. The note is easy to connect to the wrong button.
- `src/styles/analyze.css:150-153` (not blocking): the one-line name is not general. Playfair Display goes to two lines at 960-1200 px. IBM Plex Sans Condensed goes to three lines at 1100-1280 px and to three lines at 1440 px. The base branch was not measured at these widths. The T-043 receipt reports the 1280 px limit for long names.
- `e2e/compare-axes.spec.ts:150-166` (not blocking): the new tests check 1280 px only. No test checks the note against the tabs at 901-1200 px.

## Not checked

- The error note ("The browser did not save the style.") at 901-1200 px. It has the same CSS position and is shorter.
- The "Edit path" form and `.action-error` while the note shows.

## Scope and static analysis

- No unrelated file and no dependency change. No new lint error.
