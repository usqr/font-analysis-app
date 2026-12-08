# Variable Font Analysis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set variable axes exactly, see the metrics across an axis, and compare versions of one font.

**Architecture:** A version is a font id plus axis values, and the URL holds it. `fontAt()` makes each measured and drawn instance. A Web Worker calculates the axis samples.

**Tech Stack:** React 19, React Router 7, opentype.js 2, Vite 6, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-03-variable-font-analysis-design.md`

## Global Constraints

- No new dependency. Import opentype.js only from `src/lib/opentype.ts`.
- `COMPARE_MAX` stays 5. The key form is `id@CTRS:50;wght:700`, and `id@700` is still an input.
- Functions: about 40 lines and complexity 10 at most. No new lint errors (33 old errors on 2026-12-03).
- Each PR: `npm run test:unit`, `npx eslint .`, `npm run build:pages`, `npm run test:static`. Do not push or merge unless the user asks.
- Interface prose is short and has no contractions.
- Branches: `feat/compare-axes` (Tasks 1–3), `feat/axis-controls` (4–5), `feat/axis-sweep` (6–7), `feat/compare-versions` (8–10).

## Review Focus

1. A damaged URL (`id@wght:abc;;:5`): the valid parts load, and no page error shows (Task 1).
2. One font two times in Compare: both versions keep their own metrics (Task 2).
3. Contrast `null` (listed or dot-matrix font): the chart has a gap, and the table shows "–" (Tasks 6, 9).
4. A fast slider drag or a font change during a sweep: old results do not show (Task 7).
5. Fonts with a different UPM: no font-unit differences (Task 9).

---

## PR 1: model and Compare bug

### Task 1: Axis values in the Compare model

**Files:** Modify `src/lib/compareEntries.ts`, `src/lib/fontInstance.ts`, `src/lib/familyFaces.ts` (`CompareOption`), `src/components/LibraryView.tsx` (`toEntry`). Test `test/compareEntries.test.ts`, `test/fontInstance.test.ts`, `test/familyFaces.test.ts`.

**Interfaces — Produces:**
- `interface CompareRef { fontId: string; axes?: AxisValues }`, and `CompareEntry extends CompareRef` with `key`, `family`, `label` as now.
- `axesParam(axes: AxisValues): string` gives `CTRS:50;wght:700`; `parseAxesParam(s: string): AxisValues` (in `fontInstance.ts`). Values are rounded to 2 decimals.
- `canonicalAxes(font: Font, axes: AxisValues): AxisValues | undefined` (in `fontInstance.ts`).
- `CompareOption.axes?: AxisValues` replaces `wght`; `weight` stays.

- [ ] **Step 1: Write the failing tests.** Update the old `restoreEntries` expectations to the new form, and add:

```ts
test('the URL form round-trips and sorts the tags', () => {
  const refs = [{ fontId: 'a' }, { fontId: 'b', axes: { wght: 700, CTRS: 50 } }, { fontId: 'c', axes: { slnt: -10 } }];
  assert.equal(compareParam(refs), 'a,b@CTRS:50;wght:700,c@slnt:-10');
  assert.deepEqual(parseCompareParam(compareParam(refs)), refs);
});
test('the old weight form is an input', () => {
  assert.deepEqual(parseCompareParam('b@700'), [{ fontId: 'b', axes: { wght: 700 } }]);
  assert.deepEqual(restoreEntries([{ fontId: 'b', wght: 700, family: 'B', label: 'Bold' }]),
    [{ fontId: 'b', axes: { wght: 700 }, key: 'b@wght:700', family: 'B', label: 'Bold' }]);
});
test('bad axis parts are dropped', () => {
  assert.deepEqual(parseCompareParam('b@wght:abc;;:5;wdth:90'), [{ fontId: 'b', axes: { wdth: 90 } }]);
  assert.deepEqual(parseCompareParam('b@wght:,b@'), [{ fontId: 'b' }]);
});
test('canonicalAxes clamps, drops unknown and default values, and keeps wght', () => {
  assert.deepEqual(canonicalAxes(akshar, { wght: 9000, CTRS: 0, XXXX: 1 }), { wght: 700 });
  assert.deepEqual(canonicalAxes(akshar, { CTRS: 50 }), { CTRS: 50, wght: 300 });
  assert.equal(canonicalAxes(lato, { wght: 700 }), undefined);
});
```

- [ ] **Step 2:** Run `npx tsx --test test/compareEntries.test.ts test/fontInstance.test.ts`. Expected: FAIL (missing exports).
- [ ] **Step 3:** Implement the interfaces. A tag is valid if it matches `/^[\x21-\x7e ]{4}$/` without `,;:@`. An empty value is not a number. A ref without valid axes has no `axes` property. `restoreEntries` reads `axes` and the old `wght`.
- [ ] **Step 4:** Run the tests and `npx tsc -b`. Expected: PASS, with errors only in `CompareView.tsx`, which Task 2 changes. Change its two `ref.wght` uses to `ref.axes?.wght` now, so that the build passes.
- [ ] **Step 5:** Commit `feat: store axis values in the compare entries`.

### Task 2: Measure and draw the instance in Compare

**Files:** Create `src/lib/comparedFont.ts`. Modify `src/components/CompareView.tsx`, `compare/types.ts`, `compare/CompareStage.tsx`. Test `test/comparedFont.test.ts`.

**Interfaces — Produces:**
- `allAxisValues(font: Font, axes?: AxisValues): AxisValues` (in `fontInstance.ts`): every axis of the base font, clamped.
- `versionLabel(font: Font, axes?: AxisValues): string`: `wght 640 · wdth 90`, or `Default`.
- `comparedMetrics(instance: Font): { xh: number; cap: number; asc: number; desc: number; upm: number; glyphs: number }`.
- `ComparedFont` gets `fontId`, `base: Font`, `axes?: AxisValues`; `font` is now the instance.
- `loadParsed(fontId: string): Promise<{ data: StoredFontData; base: Font; css: string }>` in `CompareView.tsx`, cached for each id. A failed load leaves the cache.

- [ ] **Step 1: Write the failing tests.**

```ts
test('Compare measures the instance', () => {
  assert.equal(comparedMetrics(akshar).xh, 500);
  assert.equal(comparedMetrics(fontAt(akshar, { wght: 700 })).xh, 520);
  assert.equal(comparedMetrics(akshar).xh, 500, 'the base is not changed');
});
test('allAxisValues gives every axis', () => {
  assert.deepEqual(allAxisValues(akshar, { wght: 700 }), { wght: 700, CTRS: 0 });
  assert.deepEqual(allAxisValues(lato), {});
});
test('versionLabel shows only the differences', () => {
  assert.equal(versionLabel(akshar, { wght: 700, CTRS: 0 }), 'wght 700');
  assert.equal(versionLabel(akshar), 'Default');
});
```

- [ ] **Step 2:** Run `npx tsx --test test/comparedFont.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use `variationSettings(allAxisValues(...))` for `variation`. Apply `canonicalAxes` after the load and remove equal keys. A `wght`-only version keeps `weightLabel` as its style; other versions use `versionLabel`.
- [ ] **Step 4:** In `CompareStage`, remove the factor 1.15 and its comment.
- [ ] **Step 5:** Run the tests, `npx tsc -b`, and `npx playwright test e2e/library-state.spec.ts`. Expected: PASS.
- [ ] **Step 6:** Commit `fix: measure the selected axis values in the compare tab`.

### Task 3: Compare regression in the browser

**Files:** Create `e2e/compare-axes.spec.ts`. Modify `AGENTS.md` ("Stored UI state").

- [ ] **Step 1:** Add a test that gets the Akshar id from `/api` as the other specs do, then opens `/compare?ids=ID@300,ID@wght:700`. Assert that the x-height row has 500 and 520, and that each stage `text` has both `'wght'` and `'CTRS'` in its `font-variation-settings`.
- [ ] **Step 2:** Add a test that opens `/compare?ids=ID@wght:abc;;:5`. Assert one font and no `role="alert"`.
- [ ] **Step 3:** Run `npx playwright test e2e/compare-axes.spec.ts`, then the checks of each PR. Expected: PASS. If the library build of Akshar has other values than the fixture, read them from `comparedMetrics` and keep the inequality assertion.
- [ ] **Step 4:** Update `AGENTS.md`. Commit `test: cover compare versions of one font`.

## PR 2: exact axis controls

### Task 4: Shared controls and named instances

**Files:** Create `src/components/axes/AxisControls.tsx`, `src/components/axes/AxisField.tsx`, `src/components/axes/AxisPreview.tsx`, `src/lib/axisInput.ts`. Modify `src/lib/fontAxes.ts`, `analyze/AnalysisSide.tsx`, `AnalyzeView.tsx`, CSS. Test `test/axisInput.test.ts`, `test/analyzeHelpers.test.ts`, `e2e/analyze-axes.spec.ts`.

**Interfaces — Produces:**
- `parseAxisInput(text: string, axis: VariableAxis): number | null`.
- `readInstances(font: Font): { name: string; values: AxisValues }[]` and `matchInstance(list, values, axes): string | null`.
- `glyphsVary(font: Font): boolean` (`gsub.variations` has items, in `fontAxes.ts`).
- `AxisControls({ axes, instances })`. `AxisState` moves here and gets `onSet(values: AxisValues)`.
- `AxisPreview({ family, values })`: the text input, and the size slider from 12 to 160 px. It replaces `previewFamily` in `AxisControls`.

- [ ] **Step 1: Write the failing tests.** `parseAxisInput`: `'640'` → 640, `'9000'` → the maximum, `'-12'` on slnt −10..0 → −10, `''` and `'x'` → null. `readInstances(akshar)`: 5 items, and the first is `{ name: 'Light', values: { wght: 300, CTRS: 0 } }`. `matchInstance`: `'Light'` for `{}`, null for `{ wght: 310 }`. `glyphsVary(akshar)` is false, and a stub with `gsub.variations: [{}]` is true.
- [ ] **Step 2:** Run `npx tsx --test test/axisInput.test.ts test/analyzeHelpers.test.ts`. Expected: FAIL. Implement the functions. Expected: PASS.
- [ ] **Step 3:** Build the components. Each number input has the label `<name> (<tag>) value`. Each reset button has the label `Reset <name>` and is disabled at the default. The default mark uses a CSS custom property, as `--p` does now.
- [ ] **Step 4:** Show the note of the spec, word for word, when `glyphsVary` is true.
- [ ] **Step 5:** e2e on Akshar: enter 640 and Enter, and expect the slider at 640 and `__FA_AXES__` = `wght=640,CTRS=0`; enter 9000, and expect 700; select "Light", and expect 300; enter `x`, and expect the last value. Run `npx playwright test e2e/analyze-axes.spec.ts`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: exact axis controls and named instances`.

### Task 5: Axis values in the Analyze URL

**Files:** Modify `AnalyzeView.tsx`, `analyze/useFontAnalysis.ts`. Test `e2e/analyze-axes.spec.ts`.

**Interfaces — Consumes:** `axesParam`, `parseAxesParam`, `canonicalAxes`. **Produces:** `load(data: FontData, stored?: FullAnalysis, axes?: AxisValues): void`.

- [ ] **Step 1: Write the failing e2e tests.** Open `?axes=wght:640` and expect the slider at 640. Move the slider, reload, and expect the same value. Reset all, and expect no `axes` parameter. Open a different font of the family, and expect its default.
- [ ] **Step 2:** Implement with `setSearchParams(..., { replace: true })` after `AXIS_DEBOUNCE_MS`, and only when `fontId` is set. Keep the `load` callback stable, because the library loader runs again when it changes. Read the initial parameter through a ref.
- [ ] **Step 3:** Run the spec and the checks of each PR. Update `AGENTS.md`. Expected: PASS. Commit `feat: keep the axis values in the analyze URL`.

## PR 3: analysis across an axis

### Task 6: Sweep functions

**Files:** Create `src/lib/axisSweep.ts`. Test `test/axisSweepLib.test.ts`. (`test/axisSweep.ts` is a different, existing helper.)

**Interfaces — Produces:**

```ts
type SweepMetric = 'contrast' | 'weight' | 'xHeight' | 'width' | 'spacing';
interface SweepPoint { at: number; values: Record<SweepMetric, number | null> }
function sampleStops(axis: VariableAxis, n?: number): number[];          // default 11
function measureSample(base: Font, tag: string, at: number, axes: AxisValues): SweepPoint;
function sweepSummary(points: SweepPoint[], m: SweepMetric): { min: number; max: number; change: number } | null;
function lineSegments(points: SweepPoint[], m: SweepMetric): { at: number; v: number }[][];
```

- [ ] **Step 1: Write the failing tests.** `sampleStops` on 300..700 gives 11 values from 300 to 700 with a step of 40. An axis with `minValue === maxValue` gives one stop. `measureSample(akshar, 'wght', 700, {})` has `xHeight` 520. `lineSegments` with values `[1, null, 2, 3]` gives two segments of lengths 1 and 2. `sweepSummary` ignores `null`, gives null if all are null, and `change` is null-safe: the last value that is not null minus the first one.
- [ ] **Step 2:** Run `npx tsx --test test/axisSweepLib.test.ts`. Expected: FAIL. Implement with `measureContrast(_, 'o')?.contrastRatio`, `measureWeight`, `measureXHeight`, `analyzeProportions().widthToHeightRatio`, `analyzeSpacing().ratio`. Expected: PASS.
- [ ] **Step 3:** Commit `feat: measure samples across a variable axis`.

### Task 7: Worker and Axes tab

**Files:** Create `src/lib/axisSweep.worker.ts`, `analyze/useAxisSweep.ts`, `analyze/AxesView.tsx`, `analyze/SweepChart.tsx`. Modify `types/index.ts` (`FontData.bytes?: ArrayBuffer`, `AnalysisTab` gets `'axes'`), `useLibraryFont.ts` and `FontUploader.tsx` (set `bytes` to the parsed, uncompressed data), `AnalysisPanel.tsx`, `AnalyzeView.tsx`, `summaryStats.ts`. Test `e2e/analyze-axes.spec.ts`.

**Interfaces:**
- Worker input `{ bytes: ArrayBuffer; tag: string; axes: AxisValues }`, output one `SweepPoint` for each message, then `'done'`. Send a copy of the bytes, not a transfer.
- `useAxisSweep(fontData: FontData, tag: string, axes: AxisValues): { points: SweepPoint[]; busy: boolean; error: string | null }`.

- [ ] **Step 1: Write the failing e2e tests.** Akshar has the tab "Axes", five charts, and a table row for each metric. A static font has no such tab. Select CTRS, then immediately wght: after `busy` ends, the x ends are 300 and 700. Set wght 640 in the side panel: the marker of each wght chart is at 640.
- [ ] **Step 2:** Implement the hook: wait 80 ms, start `new Worker(new URL(...), { type: 'module' })`, and terminate it on cleanup. The sweep key leaves out the swept axis, so a drag of that axis moves only the marker.
- [ ] **Step 3:** Implement the SVG chart. Each chart has `role="img"` and an `aria-label` with the minimum and the maximum. Use tokens for the colors, and do not draw through `null`. Disable "Export Image" on this tab.
- [ ] **Step 4:** If the worker fails, show "The axis analysis did not finish." and the error text.
- [ ] **Step 5:** Run the spec and the checks of each PR, also the static build. Update `AGENTS.md`. Expected: PASS. Commit `feat: show the metrics across a variable axis`.

## PR 4: versions in Compare

### Task 8: Add to Compare from Analyze

**Files:** Create `analyze/AddToCompare.tsx`. Modify `AnalyzeView.tsx`. Test `test/compareEntries.test.ts`, `e2e/compare-axes.spec.ts`.

**Interfaces — Produces:** `addState(list: CompareEntry[], key: string): 'add' | 'in' | 'full'` in `compareEntries.ts`.

- [ ] **Step 1:** Unit test: an empty list → `'add'`, a list with the key → `'in'`, 5 other entries → `'full'`. Run it (FAIL), implement, run it (PASS).
- [ ] **Step 2:** Build the button. The entry uses `canonicalAxes`, and the label is the family plus `versionLabel`. It shows only when `fontId` is set.
- [ ] **Step 3:** e2e: set 640, add, set 500, add, open Compare, and expect two versions. Run it (PASS). Commit `feat: add the current version to compare`.

### Task 9: Metrics, baseline and differences

**Files:** Create `src/lib/compareMetrics.ts`, `compare/MetricsTable.tsx`, `compare/useCompareAnalysis.ts`. Modify `ComparePanel.tsx`, `compare/types.ts`. Test `test/compareMetrics.test.ts`.

**Interfaces — Produces:**

```ts
interface CompareRow { id: string; name: string; unit: boolean; digits: number; values: (number | null)[] }
function compareRows(fonts: ComparedFont[], points: (SweepPoint['values'] | null)[]): CompareRow[];
function cellDiff(row: CompareRow, i: number, base: number, upm: number[]): number | null;
```

- [ ] **Step 1: Write the failing tests.** `cellDiff` gives null for the base column, for a `null` value, and for a unit row with different UPMs; it gives 20 for 520 against 500; a ratio row with different UPMs gives a difference. `compareRows` has the six old rows, then Contrast, Weight, o-width and Spacing.
- [ ] **Step 2:** Run `npx tsx --test test/compareMetrics.test.ts` (FAIL). Implement. Run it (PASS).
- [ ] **Step 3:** Calculate the ratio values after the first paint, one font for each task, with a cache by entry key. Until then, show "…".
- [ ] **Step 4:** Add the "Baseline" select, with "None" as its first and default item. A removed baseline becomes "None".
- [ ] **Step 5:** Commit `feat: compare more metrics with a baseline`.

### Task 10: Edit, duplicate and stacked layout

**Files:** Create `compare/VersionEditor.tsx`, `compare/StackedStage.tsx`, `compare/useCompareRefs.ts`. Modify `CompareView.tsx`, `ComparePanel.tsx`. Test `test/compareEntries.test.ts`, `e2e/compare-axes.spec.ts`.

**Interfaces:**
- Consumes: `AxisControls`, `readInstances`, `canonicalAxes`.
- Produces: `replaceRef(refs: CompareRef[], i: number, axes?: AxisValues): CompareRef[]`, `duplicateRef(refs: CompareRef[], i: number, axis: VariableAxis): CompareRef[]`.

- [ ] **Step 1: Write the failing unit tests.** `duplicateRef` inserts after `i`, and moves the first axis to its maximum (or to its minimum if it is at the maximum), so that the keys differ. If that key is in the list, it uses the middle of the range. With 5 refs it returns the same list.
- [ ] **Step 2:** Run them (FAIL), implement, run them (PASS).
- [ ] **Step 3:** Give each row an index-based id for React and for `hidden`, so that a drag does not mount the editor again. Keep the parsed base during an edit: no new fetch and no spinner.
- [ ] **Step 4:** Write the URL with `replace` after 80 ms. Without `ids`, write the tray.
- [ ] **Step 5:** Add the Overlay / Stacked switch. Stacked draws one line for each visible font, with its label and the same scale.
- [ ] **Step 6:** Show the note of the spec when `glyphsVary(base)` is true.
- [ ] **Step 7:** e2e: duplicate, edit to 640, reload, and expect both versions; focus stays on the number field during an edit; Stacked has one `text` for each font. Run `npx playwright test e2e/compare-axes.spec.ts` and the checks of each PR. Expected: PASS.
- [ ] **Step 8:** Update `AGENTS.md`. Commit `feat: edit and duplicate versions in compare`.
