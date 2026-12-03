# Library filter upgrade

_2026-12-03T16:43:59Z_

## todo (7)
- **T-031** Add to Compare from Analyze _(general-purpose)_ deps: T-030, T-041
- **T-032** Compare metrics, baseline and differences _(general-purpose)_ deps: T-031
- **T-033** Edit, duplicate and stacked layout in Compare _(general-purpose)_ deps: T-032
- **T-034** Review PR 4 (feat/compare-versions) _(code-reviewer)_ deps: T-033
- **T-039** Wait for the open hover panel in library-state and library-features e2e _(general-purpose)_
- **T-040** Show an error in Analyze if a font does not load (T-027 R3) _(general-purpose)_
- **T-042** WOFF2 upload hangs, also on the base branch (T-030 P1) _(general-purpose)_ deps: T-030

## done (35)
- **T-001** Split filter modules and add shared interfaces (no behavior change) _(general-purpose)_ - [receipt](.sdd/artifacts/T-001/receipt.md)
- **T-002** Review the filter split _(code-reviewer)_ deps: T-001 - [receipt](.sdd/artifacts/T-002/receipt.md)
- **T-003** Research: category tree from ATypI Vox plus Text and Color, mapped to available data _(general-purpose)_ - [receipt](.sdd/artifacts/T-003/receipt.md)
- **T-004** GATE (human): approve the taxonomy and confirm what color means _(human)_ deps: T-003 - [receipt](.sdd/artifacts/T-004/receipt.md)
- **T-005** Data: detect color-font tables and import classification tags into the DB _(general-purpose)_ deps: T-002, T-004 - [receipt](.sdd/artifacts/T-005/receipt.md)
- **T-006** Taxonomy classifier library _(general-purpose)_ deps: T-002, T-004 - [receipt](.sdd/artifacts/T-006/receipt.md)
- **T-007** Category tree UI with whole-branch selection _(general-purpose)_ deps: T-006 - [receipt](.sdd/artifacts/T-007/receipt.md)
- **T-008** Review track 1 (T-005 to T-007) _(code-reviewer)_ deps: T-005, T-007 - [receipt](.sdd/artifacts/T-008/receipt.md)
- **T-009** Open design: throwaway prototypes for include/exclude _(general-purpose)_ - [receipt](.sdd/artifacts/T-009/receipt.md)
- **T-010** GATE (human): choose the include/exclude design _(human)_ deps: T-009 - [receipt](.sdd/artifacts/T-010/receipt.md)
- **T-011** Polarity model (include/exclude semantics) _(general-purpose)_ deps: T-002, T-010 - [receipt](.sdd/artifacts/T-011/receipt.md)
- **T-012** Polarity UI: build the chosen control and apply it to tree, scripts and chips _(general-purpose)_ deps: T-011, T-007 - [receipt](.sdd/artifacts/T-012/receipt.md)
- **T-013** Review track 3 (include/exclude) _(code-reviewer)_ deps: T-012 - [receipt](.sdd/artifacts/T-013/receipt.md)
- **T-014** Dynamic metric facets (model) _(general-purpose)_ deps: T-002 - [receipt](.sdd/artifacts/T-014/receipt.md)
- **T-015** Dynamic histograms and slider ends (UI) _(general-purpose)_ deps: T-014 - [receipt](.sdd/artifacts/T-015/receipt.md)
- **T-016** Review track 2 (dynamic facets) _(code-reviewer)_ deps: T-015 - [receipt](.sdd/artifacts/T-016/receipt.md)
- **T-017** Integration check and documentation _(general-purpose)_ deps: T-008, T-013, T-016, T-020, T-019 - [receipt](.sdd/artifacts/T-017/receipt.md)
- **T-018** Fix flaky 10 ms timing test in dynamicFacets.test.ts (fails only in full test:unit run) _(general-purpose)_ - [receipt](.sdd/artifacts/T-018/receipt.md)
- **T-019** Monospace is never Text (Easy Reading path too) _(general-purpose)_ - [receipt](.sdd/artifacts/T-019/receipt.md)
- **T-020** Break metrics.ts <-> model.ts import cycle: move facetedMetrics/displayRange to filters/facets.ts _(general-purpose)_ deps: T-012 - [receipt](.sdd/artifacts/T-020/receipt.md)
- **T-021** Axis values in the Compare model _(general-purpose)_ - [receipt](.sdd/artifacts/T-021/receipt.md)
- **T-022** Measure and draw the instance in Compare _(general-purpose)_ deps: T-021 - [receipt](.sdd/artifacts/T-022/receipt.md)
- **T-023** Compare regression in the browser _(general-purpose)_ deps: T-022 - [receipt](.sdd/artifacts/T-023/receipt.md)
- **T-024** Review PR 1 (feat/compare-axes) _(code-reviewer)_ deps: T-023 - [receipt](.sdd/artifacts/T-024/receipt.md)
- **T-025** Shared axis controls and named instances _(general-purpose)_ deps: T-024, T-035 - [receipt](.sdd/artifacts/T-025/receipt.md)
- **T-026** Axis values in the Analyze URL _(general-purpose)_ deps: T-025 - [receipt](.sdd/artifacts/T-026/receipt.md)
- **T-027** Review PR 2 (feat/axis-controls) _(code-reviewer)_ deps: T-026 - [receipt](.sdd/artifacts/T-027/receipt.md)
- **T-028** Axis sweep functions _(general-purpose)_ deps: T-027, T-038 - [receipt](.sdd/artifacts/T-028/receipt.md)
- **T-029** Sweep worker and Axes tab _(general-purpose)_ deps: T-028 - [receipt](.sdd/artifacts/T-029/receipt.md)
- **T-030** Review PR 3 (feat/axis-sweep) _(code-reviewer)_ deps: T-029 - [receipt](.sdd/artifacts/T-030/receipt.md)
- **T-035** Fix PR 1 review findings and name the flaky unit test _(general-purpose)_ deps: T-024 - [receipt](.sdd/artifacts/T-035/receipt.md)
- **T-036** Fix PR 2 review findings (B1 glyph axes, B2 Back navigation) _(general-purpose)_ deps: T-026 - [receipt](.sdd/artifacts/T-036/receipt.md)
- **T-037** Make compare-axes 'a file loads one time' e2e test stable (flaky before T-036) _(general-purpose)_ - [receipt](.sdd/artifacts/T-037/receipt.md)
- **T-038** Fix the flaky static test 'compare shows two weights' (hover lost after filter/scroll) _(general-purpose)_ - [receipt](.sdd/artifacts/T-038/receipt.md)
- **T-041** Fix small PR 3 review findings _(general-purpose)_ deps: T-030 - [receipt](.sdd/artifacts/T-041/receipt.md)
