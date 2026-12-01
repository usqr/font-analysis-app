# Plan: Library filter upgrade

Planner output (2026-12-01). 17 tasks, T-001 to T-017. Specs are in `.sdd/specs/`.

## FINDINGS (for spec authors)
- Filter model: `src/lib/libraryFilters.ts` (257 lines). `cats: CatKey[]` is flat (serif, sans-serif, monospace, display, script, slab). Slab is a sibling of serif, not a child. `matches()` combines categories with OR, scripts with AND, and handles `excludeLatinOnly` as a special case. `fa:filters` is restored through `restoreFilters`.
- UI: `src/components/library/FilterSidebar.tsx` holds the Category chips and AdvancedFilters. `src/components/HistogramFilter.tsx` and `src/lib/histogram.ts` take the extent and values from the whole library (`useFamilyFacts.ts`, `metricsData`), so nothing reacts to other filters yet. `LibraryView.tsx` (287 lines) wires `matches`, `activeChips` and `extents`.
- Taxonomy data available in `google-fonts/tags/all/families.csv` (family, ,/Path, score):
  - Serif: Humanist Venetian, Old Style Garalde, Transitional, Scotch, Didone, Modern, Fat Face
  - Slab: Clarendon, Geometric, Humanist
  - Sans: Grotesque, Neo Grotesque, Geometric, Humanist, Glyphic, Rounded, Superellipse
  - Script: Formal, Handwritten, Informal, Upright Script
  - Theme: Blackletter, Stencil, Inline, Shaded, Pixel, Woodtype, Tuscan, Brush, and others
  - Also Monospace and Purpose/Easy Reading.
  - `METADATA.pb` also has `stroke` (SERIF, SANS_SERIF, SLAB_SERIF) and `classifications` (DISPLAY, HANDWRITING, MONOSPACE, SYMBOLS).
- None of this is in `google-fonts-db.json` today; it only has `category` and `extendedTags`. Local fonts only have PANOSE, name heuristics and extended tags (`server/scanner.ts`, `classifyFont`).
- A full DB rebuild takes about 1 hour. An enrichment script that patches the existing DB is cheaper. The static build goes through `stripForWeb` (`server/staticDb.ts`).
- Reviewer agent: `~/.claude/agents/code-reviewer.md`. The ledger is empty (meta title "Library filter upgrade").

## MERGE-CONFLICT STRATEGY
T-001 splits the hot files before any feature work starts, so the parallel tracks touch different files:
- `libraryFilters.ts` becomes `src/lib/filters/{model,categories,metrics,storage}.ts`. `libraryFilters.ts` stays as a re-export barrel.
- `FilterSidebar.tsx` gets `CategorySection.tsx` and `AdvancedFilters.tsx` split out of it.
- `LibraryView.tsx` moves its filter wiring into a new `useLibraryFilters.ts` hook.
- T-001 also fixes the shared shapes now:
  - `FacetSelection = Record<string, 'in' | 'out'>`, used for `cats` and `scripts`. A stored `string[]` migrates to all 'in'.
  - Optional `StoredFontMeta.classTags?: string[]` and `colorFormats?: ('COLRv0' | 'COLRv1' | 'SVG' | 'sbix' | 'CBDT')[]`.
  - `FamilyFacts.classes: Set<string>` and `FamilyFacts.color: boolean`.
  - A `FacetControl` render-prop seam that category and script rows use to draw their toggle.
- After that, each track owns its files:
  - Track 1 (taxonomy): `categories.ts`, `CategorySection` / `CategoryTree`.
  - Track 2 (dynamic filters): `metrics.ts`, `AdvancedFilters`, `HistogramFilter`.
  - Track 3 (include/exclude): `FacetToggle` and the polarity logic in `model.ts`.
- T-012 is the only task that crosses tracks (it applies the toggle to the tree), so it depends on T-007.

## TASKS

See the ledger (`ledger.py list`) and `.sdd/specs/`. Gates: T-004 (taxonomy, color) and T-010 (include/exclude design).

## OPEN QUESTIONS (record in the planner receipt; ask at the gates, not now)
1. What "color" means: colour fonts (assumed) or something else, such as a colour swatch on tiles. No colour data exists anywhere yet. Ask at T-004.
2. Whether "Text" is an exclusive category or a usage tag that combines with the others (the plan assumes a usage tag), and the user's tolerance for its heuristic thresholds. Ask at T-004.
3. Whether the category tree's row counts should also be dynamic. Out of scope for now; offer it as a follow-up at T-004.


### Critical Files for Implementation
- /home/claude/font-analysis-app/src/lib/libraryFilters.ts
- /home/claude/font-analysis-app/src/components/library/FilterSidebar.tsx
- /home/claude/font-analysis-app/src/components/library/useFamilyFacts.ts
- /home/claude/font-analysis-app/src/components/HistogramFilter.tsx
- /home/claude/font-analysis-app/src/components/LibraryView.tsx
- /home/claude/font-analysis-app/server/scanner.ts and /home/claude/font-analysis-app/server/staticDb.ts (T-005 data)