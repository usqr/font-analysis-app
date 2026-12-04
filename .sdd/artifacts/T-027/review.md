# Review of PR 2 (T-027)

Verdict: **Needs changes**. 2 blocking findings, 8 non-blocking findings.
Scope: `git diff feat/compare-axes..feat/axis-controls` (0dc92de, 703a172). All code, tests, CSS, docs and the two screenshots were read.

## Blocking

- **B1 (question a).** `src/components/analyze/AnalysisPanel.tsx:40`: `variationSettings(axisValues)` gives CSS only the changed axes. The design says: "All drawn text sets every axis explicitly, including `opsz`", and it forbids a number that does not agree with the drawn version.
  - The problem is larger than `opsz`. The font face has no weight range, so the browser also applies `wght` 400.
  - Probe (Fraunces Italic, default `wght` 900, `opsz` 9): the controls show "Black Italic" and 9, but the CSS value is `normal`. The glyphs are Regular. `b`, `h`, `k`, `l` also change shape when `opsz` is set to 9 explicitly, while the controls show the same state.
  - The old code had the error. But this PR adds the exact field and the named instance, which now state a version that is not drawn. No later plan task corrects it.
  - Fix: `variationSettings(allAxisValues(fontData.font, axisValues))`. Add an e2e test: on the Glyphs tab, at the defaults, `--glyph-variation` has each axis. Fraunces is a good font for this test.
- **B2 (question c).** `src/components/analyze/useAxesUrl.ts:33,37,51`: the "same-font URL changes" addition fails on Back to an entry that the app wrote. The history state mark (`state.axes`) stays in that entry. Thus `param === written`, `external` is false, and the app writes the new values over the old entry.
  - Probe: move the slider to 520 (URL written), open `?axes=wght:400` as a history entry of the same font, go Back. Expected 520. Result: slider 400, and the URL of the old entry became `wght:400`. The version in the history is lost.
  - The receipt says "Back, the URL wins". The test at `e2e/analyze-axes.spec.ts:164` goes Back only to an entry without a mark.
  - The addition is in no plan step, but it is justified: without it, a pasted hash link in the static build would be overwritten. Keep it, and correct it.
  - Fix: keep the last written value in a ref of the page, and compare the parameter with it one time only. Do not read it from the history state. Add the probe as a test.

## Non-blocking

- **N1.** `src/components/AnalyzeView.tsx:64`: the gate does not stop a write after each failed load. `useLibraryFont` sets `lib` before `toFontData` parses the file. If the parse throws, `lib.meta.id === fontId` but `fontData` is the old font. Probe (Open Sans `wght:640`, then a damaged upright file): the URL of the damaged font gets `axes=wght:640`. The comment at line 63 is thus wrong. The same path can give URL state to a font uploaded after the failure. Fix: parse before `setLib`. The test at `e2e/analyze-axes.spec.ts:153` stops only the request.
- **N2.** `src/components/axes/AxisControls.tsx:20`: the select finds the current instance by name. Names are not unique: Jaro has 5 "Regular" instances (`opsz` 6–72), and SignikaSC has two sets. Of 726 files in `google-fonts/ofl` (files above 1.5 MB skipped), these 2 have the problem. From code reading: a selection of the third "Regular" shows the first as selected, and the user cannot then select the first. Fix: match the index, and add the changed values to a duplicate name. No test covers equal names.
- **N3 (question d).** `src/components/analyze/FontPreview.tsx:7` and `src/components/axes/AxisPreview.tsx:9`: the preview text and size are lost after a visit to the Glyphs tab. A probe confirms it; a change between other tabs keeps the text. The design asks only for an editable text, and the old text was fixed, so this is not a regression. But the user loses typed text. Suggestion: hold text and size in `AnalyzeView`, or in a small hook. Add a test.
- **N4.** `src/components/AnalyzeView.tsx:106`: the Glyphs tab has the controls but not `GlyphsVaryNote`. The glyph grid uses the browser shaping, so the axes can replace glyphs there (the Fraunces alternates). The plan does not name the tab. Decide after B1.
- **N5.** `src/components/axes/AxisField.tsx:44`: a keyboard user who presses a reset button disables the focused button. A subsequent Tab went to the slider of that axis in Chromium, so the order is kept there. Other browsers and screen readers are not examined. `aria-disabled` keeps the focus, but the plan asks for `disabled`.
- **N6.** `src/components/analyze/useAxesUrl.ts:46`: the `location.href` guard has no test. The receipt says so.
- **N7.** `e2e/visual-measurements.spec.ts-snapshots/axis-wght700-glyphs-chromium-darwin.png`: this baseline is out of date. It needs a Mac. `AGENTS.md` does not name it as out of date because of this PR.
- **N8.** `src/components/AnalyzeView.tsx:51`: `AnalyzeView` was above the 40-line limit and grew by about 6 lines. The URL hooks (`useUrlAxes`, `openFont`, `urlFont`, `useAxesUrl`) can go into one hook. The commit message should say that the file grew. All other new functions are within the limits.

## Glyphs screenshot (question b)

**Only the intended controls changed.** I looked at both images. A pixel comparison below the axis bar, with a shift of 6 px, finds 10 different pixels, each by 1 level of 255. The bar has the new instance select ("Bold"), the number fields, the reset buttons and the default mark. The bar is 6 px taller. The grid shows 6 px less at the bottom. The update is legitimate. The baseline cannot show B1, because Akshar has no `opsz`, and the test sets `wght` to 700. The default `CTRS` value is 0.

## Other checks

- Lint: 33 errors, the baseline count. `tsc`: no errors. All added logic has a test, apart from the items above.
- Scope: `round2` moved to `format.ts` to prevent an import cycle (justified). `GlyphsVaryNote` and `FontPreview` are extra files (justified). No dependency or config change.
