# Review of PR 3 (feat/axis-sweep): Ready with nits

Range: `feat/axis-controls` (`9e652a8`) to `a843c8e`, 19 files. Blocking findings: 0. Non-blocking findings: 8, and 2 old errors outside the diff.

## Non-blocking findings

- **N1** `src/components/analyze/useAxisSweep.ts:17,30`: only the `error` event shows the failure. If the `Worker` constructor throws, the error goes to the timer and the tab stays on "Measuring the axis…". A `messageerror` event has the same result. This comes from the code. I did not run it.
- **N2** `src/components/analyze/useAxisSweep.ts:30-33`: if one sample throws, all points that are ready are removed. In my sweeps of 27 axes, no sample threw.
- **N3** `src/components/analyze/useAxisSweep.ts:53-65`: after axis A → B → A in less than about 80 ms, the complete A charts show again as ready (`busy` false). Then a needless new sweep replaces them with one point. Seen in the browser (`false:11` … `true:1`). The values are correct, so it is only a flicker.
- **N4** `src/styles/analyze.css:118`: `.axes-view` scrolls (624 px in 418 px at 1280×600). The scroll region is not a Tab stop. From the axis list, the Tab key goes to the side panel. Thus a keyboard user possibly cannot scroll to the table. Add `tabIndex={0}` with a name, or let the page scroll. I measured the Tab order, not each scroll key.
- **N5** `src/components/analyze/AxesView.tsx:92`: the status becomes empty at the end. A screen reader gets no message that the results are ready.
- **N6** `src/components/AnalyzeView.tsx:51-127`: the component was already longer than 40 lines. The file grows from 120 to 127 lines, with a state change during the render and two more tab conditions. Move the tab state to a hook, for example `useAnalysisTab`.
- **N7** `src/components/AnalyzeView.tsx:100`: "Export JSON" on this tab exports the last measured instance. After an axis change on the tab, these values are old. The receipt of T-029 states this. The Glyphs tab does the same.
- **N8** Test gaps. No test uploads WOFF or WOFF2 and opens the tab. No test draws a one-value axis in the UI. No test changes the font during a sweep. No test sees a partial gap in the chart: `lineSegments` has a unit test, but the e2e font has only null values. No test stops a real worker with an error: the e2e test uses a fake `Worker`.

## Old errors, not from this diff

- **P1** `src/components/FontUploader.tsx:22-24`: a WOFF2 upload does not load. No tab and no message show after 8 s, in the build of this branch and in a build of `feat/axis-controls`. Also, `wawoff2` gives a view in its memory (offset 5605928, length 320860, in a buffer of 16777216 bytes, measured in Node). `out.buffer` is thus the full memory, not the font. This PR would copy that buffer to `bytes` (line 36). The correction is `out.slice().buffer`, and it must also repair the hang. The Axes tab on an uploaded WOFF2 is thus NOT verified.
- **P2** `measureContrast` on Josefin Sans (`wght` 340 to 700) gives 2.2, 10.9, 33.8, 64.5, 45.6, 9.3, 7.8, but 1.19 at 280. The sweep shows this jump. `src/lib/glyphMeasures.ts` and `strokeContrast.ts` are not in the diff. I did not find the cause.

## Attacks with no finding

- Stale results: an old worker has no listeners and is terminated. A result shows only if its bytes, axis and key agree. A font load changes `fontData` and clears `shownFont` in one batch (`useFontAnalysis.start`). Read in the code; the e2e tests and fast changes over 13 axes agree.
- Roboto Flex: all 13 axes are in the list. Each sweep takes 2.7 to 4.1 s in Node. After a change during a sweep, the last axis showed the same values, and 0 workers stayed.
- One-value axis (Akshar with a changed `fvar`): one point, no error, change 0.
- Uploaded WOFF (not WOFF2): the tab works, with 11 points. `bytes` is the compressed file here, not "uncompressed data" as the plan says. The worker parses it, so it has no effect.
- Null: Pixelify Sans and Geist Pixel give null contrast in all samples. The UI shows "–".
- Static font after a variable font: the Contrast tab opens (e2e).
- Scope: `AnalysisSide.tsx` and `format.ts` are not in the plan list. Both are needed for the tab.
