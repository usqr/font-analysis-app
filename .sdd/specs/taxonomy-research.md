# Research: a category tree from ATypI Vox plus "Text" and "Color"

**Ledger ID:** T-003   **Agent:** general-purpose   **Depends on:** none

## Goal
Propose a category tree for the Library filter. Map each node to the data that we have, and count the families.

## Context
- `google-fonts/tags/all/families.csv` (columns: family, empty, /Path, score) has these tag paths:
  - Serif: Humanist Venetian, Old Style Garalde, Transitional, Scotch, Didone, Modern, Fat Face
  - Slab: Clarendon, Geometric, Humanist
  - Sans: Grotesque, Neo Grotesque, Geometric, Humanist, Glyphic, Rounded, Superellipse
  - Script: Formal, Handwritten, Informal, Upright Script
  - Theme: Blackletter, Stencil, Inline, Shaded, Pixel, Woodtype, Tuscan, Brush, and others
  - Also Monospace and Purpose/Easy Reading.
- `METADATA.pb` has `stroke` (SERIF, SANS_SERIF, SLAB_SERIF) and `classifications` (DISPLAY, HANDWRITING, MONOSPACE, SYMBOLS).
- `google-fonts-db.json` has only `category` and `extendedTags` today. Local fonts have only PANOSE, name heuristics and extended tags (`server/scanner.ts`, `classifyFont`). See `src/lib/extendedTags.ts`.
- No color-font data exists in the DB or the scanner. The repo has color fonts (Nabla, Bungee Spice, Noto Color Emoji).

## Change
Write `.sdd/artifacts/taxonomy.md`. Start from this proposed tree:
- Serif: Humanist, Garalde, Transitional, Didone (with Fat Face), Slab (Clarendon, Geometric, Humanist)
- Sans: Grotesque, Neo-grotesque, Geometric, Humanist, Rounded
- Glyphic
- Script: Formal, Informal / Handwritten, Upright
- Blackletter
- Display: Stencil, Inline / Shaded, Pixel, Woodtype, Brush
- Monospace
- Usage: Text, Color

For each node, give:
- the ATypI name and the UI label;
- the source signals: Google tag paths with a score threshold, `METADATA.pb` stroke/classification, extended tags, PANOSE for local fonts, metrics;
- the family count in the Google DB.

"Text" is a usage tag that crosses the tree. Propose thresholds and give example families: moderate contrast, x-height and weight bands, at least 4 styles, an italic, not display/script, plus Purpose/Easy Reading.

Count the color-font files: scan the sfnt table directory of each file in `google-fonts/` for COLR, CPAL, `SVG `, sbix and CBDT.

Write the counting script in the scratchpad or `.sdd/artifacts/`. It must only read data.

## Out of scope
Changes to source code or to the DB. The approval is T-004.

## Acceptance criteria
- [ ] `.sdd/artifacts/taxonomy.md` exists, with a node table and counts from a read-only script. The command is recorded.
- [ ] Each leaf has at least one signal for Google fonts and a stated fallback for local fonts.
- [ ] The report gives the number of color-font files.

## Verification
```bash
test -f .sdd/artifacts/taxonomy.md
# run the recorded counting command again; the counts must agree
```

## Risks / open questions
Record the questions for T-004 at the end of the artifact (see `.sdd/specs/gate-taxonomy.md`).
