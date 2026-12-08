# Variable font analysis and comparison: design

Status: the user approved this plan in chat on 2026-12-03. Items with "(my call)" are details that came later.

## Intent

The user wants to set the axes of a variable font more exactly, see the results of the analysis, and compare different versions of one font in the Compare tab.
The reason was not stated. The assumption is the study of font design. Thus the order is analysis before export features.

## Goals

- Set each axis with a slider or an exact number, and select named instances.
- Show how each metric changes across an axis.
- Compare up to 5 versions, including versions of one font, with correct metrics and differences to a baseline.
- A URL holds a whole version.

## Non-goals

Font file export, axis values for each letter, animation, `rvrn` support in the measurements, sync between browser tabs.

## Anti-goals

- A number that does not agree with the drawn version, without a note.
- A measurement that blocks the page while the user moves a slider.

## Constraints

- No new dependency. `fontAt()` stays the only source of instances.
- Import opentype.js only from `src/lib/opentype.ts`.
- Old URLs (`id@700`) and the old `fa:compare` data continue to work.
- The static build has the same features.

## Approaches

- **A (selected): full axis values in the Compare entry.** The URL holds the version. URLs are long for fonts with 13 axes.
- B: named versions in `localStorage`. URLs are short, but links do not work on other computers.
- C: generate a static font for each version. It needs a dependency and is not necessary to compare.

## Behavior

### Version keys

- `CompareRef` is `{ fontId, axes?: AxisValues }`. The key is `id` or `id@CTRS:50;wght:700`, with sorted tags.
- The parser also reads `id@700` as `wght:700`. It ignores an axis item that is not valid.
- After the font loads, values are clamped, unknown tags are removed, and default values are removed.
- (My call) `wght` stays in the key also at its default value if the font has that axis. The Library menu always gives a `wght`, so its checked state stays correct.
- Two entries with the same canonical key show one time.

### Display

- All drawn text sets every axis explicitly, including `opsz`, so that the display agrees with the measurement.
- The fonts of Compare measure and draw the `fontAt` instance.
- If `font.tables.gsub.variations` has items, the axes can also change the glyphs. Analyze and Compare show: "Some axis values replace glyphs in this font. The measurements use the glyphs without replacement."
- (My call) The note shows for the font, not only for the affected values. Exact detection needs a parser of the condition sets.

### Axis controls

Each axis has a slider, a number field, a reset button and a mark at the default. A list selects a named instance; if no instance agrees, it shows "Custom". Analyze also has an editable preview text and a size control (12–160 px).
The number field commits on Enter and on blur. A value outside the range is clamped. Text that is not a number restores the last value.
The Analyze URL has `?axes=wght:640;wdth:90` with `replace` navigation. For an uploaded font there is no URL state.

### Axes tab

The tab shows only for variable fonts. The user selects one axis; the other axes keep their values.
There are 11 samples from the minimum to the maximum, and charts for contrast ("o"), weight, x-height, "o" width ratio and spacing ratio. A `null` gives a gap. A table shows the minimum, the maximum and the change (last sample minus first sample).
A Web Worker calculates the samples. A new request ends the old worker job.

### Compare

- Analyze has "Add to Compare". If the tray has 5 entries, the button is disabled with a reason. If the version is in the tray, the button says "In Compare".
- Each variable font in the panel has "Edit axes" (the shared controls) and "Duplicate".
- A label shows only the axis values that differ from the default. It uses `Default` if no value differs.
- The table also shows contrast, weight, o-width and spacing. A baseline selection shows the difference in each other column. `null` shows as "–" and has no difference.
- Font-unit rows show a difference only if the UPM of both fonts is the same.
- Layout: Overlay or Stacked.
- Edits update the URL with `replace`. If the page shows the tray, they also update the tray.
- An edit that makes two equal versions is not merged during the drag. It is merged on the next load.

## Left to the builder

CSS details, in the existing tokens. Test names that the plan does not list.
