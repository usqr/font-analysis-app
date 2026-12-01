# Library category tree: Vox-ATypI plus "Text" and "Color" (T-003)

This file proposes a category tree for the Library filter. Each node has its Vox-ATypI name, the UI label, the source signals and the family count in the Google DB. T-004 (human gate) approves or changes the tree.

## How to get the counts again

The scripts only read data. Run them from the repo root:

```bash
S=$(mktemp -d)
npx tsx .sdd/artifacts/T-003/dump-extended-tags.ts > $S/ext.json
python3 -I .sdd/artifacts/T-003/count_taxonomy.py $S/ext.json
```

- `dump-extended-tags.ts` calls `extendedTagsFor()` from `src/lib/extendedTags.ts` on each DB font. It prints JSON to stdout.
- The full output of the last run is in `.sdd/artifacts/T-003/count-output.md`.
- `count_taxonomy.py` reads `google-fonts/tags/all/families.csv`, each `METADATA.pb`, the sfnt table directory and OS/2 PANOSE of each font file, and `google-fonts-db.json`. It takes about 1 second.
- The data state: `google-fonts-db.json` has 3647 fonts. These fonts are in 2041 family directories with a `METADATA.pb`. Of these families, 1944 have rows in `families.csv`.
- A family has a Google tag when its highest score for the tag path (over all axis rows) is at least the threshold. The proposed threshold is **50**. The table also shows the counts at a score of 1 or more.

## Vox-ATypI reference

Vox-ATypI has three groups. The Classicals are Humanist, Garalde and Réale (Transitional). The Moderns are Didone, Mécane (slab serif) and Linéale (sans serif, with Grotesque, Neo-grotesque, Geometric and Humanist). The Calligraphics are Glyphic (Incise), Script (Scripte), Graphic (Manuaire), Blackletter (Fraktur) and Gaelic. Rounded, Upright script, Monospace and the usage tags are not Vox classes. The tree adds them because users search for them.

## Node table

Counts are Google DB families. "Tag" = `families.csv`. "META" = `METADATA.pb`. "Ext" = extended tags (outline of "H", with `METADATA` category from the font file as default). "Union" = tag ≥ 50, or META, or Ext.

| Node (UI label) | Vox-ATypI name | Google tag paths (score ≥ 50) | METADATA.pb | Extended tags | Tag ≥1 | Tag ≥50 | META | Ext | Union |
|---|---|---|---|---|---:|---:|---:|---:|---:|
| **Serif** | Classicals + Didone + Mécane | `/Serif/*`, `/Slab/*` | `stroke` SERIF or SLAB_SERIF, or `category` SERIF | `category=serif` | 320 | 286 | 469 | 422 | 514 |
| Serif › Humanist | Humanist (Venetian) | `/Serif/Humanist Venetian` | – | – | 49 | 32 | – | – | 32 |
| Serif › Garalde | Garalde | `/Serif/Old Style Garalde` | – | – | 67 | 54 | – | – | 54 |
| Serif › Transitional | Réale | `/Serif/Transitional`, `/Serif/Scotch` | – | – | 175 | 151 | – | – | 151 |
| Serif › Didone | Didone | `/Serif/Didone`, `/Serif/Modern`, `/Serif/Fat Face` | – | – | 74 | 58 | – | – | 58 |
| Serif › Slab | Mécane | `/Slab/*` | `stroke` SLAB_SERIF | `slab=true` | 72 | 59 | 30 | 70 | 91 |
| Serif › Slab › Clarendon | Mécane | `/Slab/Clarendon` | – | – | 21 | 17 | – | – | 17 |
| Serif › Slab › Geometric | Mécane | `/Slab/Geometric` | – | – | 23 | 13 | – | – | 13 |
| Serif › Slab › Humanist | Mécane | `/Slab/Humanist` | – | – | 44 | 31 | – | – | 31 |
| **Sans** | Linéale | `/Sans/*` (not Glyphic) | `stroke` SANS_SERIF, or `category` SANS_SERIF | `category=sans-serif` | 805 | 761 | 986 | 1400 | 1526 |
| Sans › Grotesque | Linéale: Grotesque | `/Sans/Grotesque` | – | – | 118 | 90 | – | – | 90 |
| Sans › Neo-grotesque | Linéale: Neo-grotesque | `/Sans/Neo Grotesque` | – | – | 126 | 98 | – | – | 98 |
| Sans › Geometric | Linéale: Geometric | `/Sans/Geometric`, `/Sans/Superellipse` | – | – | 258 | 183 | – | – | 183 |
| Sans › Humanist | Linéale: Humanist | `/Sans/Humanist` | – | – | 471 | 389 | – | – | 389 |
| Sans › Rounded | (not Vox) | `/Sans/Rounded` | – | – | 103 | 88 | – | – | 88 |
| **Glyphic** | Glyphic (Incise) | `/Sans/Glyphic` | – | – | 32 | 24 | – | – | 24 |
| **Script** | Script (Scripte) + handwritten Graphic (Manuaire) | `/Script/*` | `category` or `classifications` HANDWRITING | `category=script` | 406 | 376 | 393 | 62 | 441 |
| Script › Formal | Script (Scripte) | `/Script/Formal` | – | – | 82 | 70 | – | – | 70 |
| Script › Informal / Handwritten | Graphic (Manuaire) | `/Script/Informal`, `/Script/Handwritten` | – | – | 334 | 308 | – | – | 308 |
| Script › Upright | (not Vox) | `/Script/Upright Script` | – | – | 103 | 86 | – | – | 86 |
| **Blackletter** | Blackletter (Fraktur) | `/Theme/Blackletter` | – | – | 29 | 20 | – | – | 20 |
| **Display** | Graphic (Manuaire), decorative | the 7 leaf paths below | `category` or `classifications` DISPLAY | `category=display` | 200 | 152 | 858 | 63 | 892 |
| Display › Stencil | Graphic | `/Theme/Stencil` | – | – | 16 | 13 | – | – | 13 |
| Display › Inline / Shaded | Graphic | `/Theme/Inline`, `/Theme/Shaded` | – | – | 31 | 23 | – | – | 23 |
| Display › Pixel | Graphic | `/Theme/Pixel` | – | – | 45 | 43 | – | – | 43 |
| Display › Woodtype | Graphic | `/Theme/Woodtype`, `/Theme/Tuscan` | – | – | 41 | 24 | – | – | 24 |
| Display › Brush | Graphic | `/Theme/Brush` | – | – | 78 | 54 | – | – | 54 |
| **Monospace** | (not Vox) | `/Monospace/Monospace` | `category` or `classifications` MONOSPACE | `category=monospace` | 58 | 58 | 59 | 94 | 97 |
| **Usage › Text** | (not Vox) | rules below, or `/Purpose/Easy Reading` | rules below | – | – | – | – | – | 180 |
| **Usage › Color** | (not Vox) | sfnt tables COLR/CPAL/`SVG `/sbix/CBDT | – | – | – | – | – | – | 23 |

Notes on the counts:

- The nodes overlap. A family can have more than one tag (for example `/Sans/Humanist` and `/Sans/Rounded`). The tree is a set of filters, not a partition.
- Each DB family is in at least one top-level node.
- Many families are in a top node only because of `METADATA.pb`, and have no leaf tag ≥ 50: Serif 196, Sans 268, Script 50, Display 726. The UI must show them under the parent node. A proposal: an "Other" row under each parent.
- Display is large (892) because `METADATA` DISPLAY is a wide class. Only 152 Display families have a leaf tag.
- `/Sans/Superellipse` (93 families at any score) is put under Geometric. `/Theme/Medieval` is not put under Blackletter. T-004 must confirm both.

## Fallbacks for local fonts

Local fonts have no Google tags and no `METADATA.pb`. They have PANOSE, the name heuristics of `classifyFont` (`server/scanner.ts`), the extended tags and the metrics (`contrast`, `xHeight`, `weight`, `width`).

**PANOSE is a weak signal.** Only 1052 of 2041 Google families have a non-zero PANOSE in the regular file. The most frequent value in each node is "family type 2, serif style 0" (Latin text, "any"). Thus PANOSE helps only when it is set:

- serif style 2–10 → Serif; 11–13 → Sans; 6 (square) → Slab (8 of 37 Google slabs); 14 (flared) → Glyphic; 15 (rounded) → Rounded;
- family type 3 → Script; 4 → Display; proportion 9 → Monospace.

| Node | Local fallback (in order) |
|---|---|
| Serif, Sans | Extended tags (`category`). Then PANOSE serif style. Then `classifyFont`. |
| Serif › Humanist / Garalde / Transitional | No reliable signal. The font stays under "Serif › Other". |
| Serif › Didone | Serif with `contrast` < 0.2 (thin/thick). Name: `bodoni|didot|didone|fat ?face`. |
| Serif › Slab | Extended tag `slab`. PANOSE serif style 6. Name: `slab`. |
| Slab › Clarendon / Geometric / Humanist | No reliable signal. The font stays under "Slab › Other". |
| Sans › Grotesque / Neo-grotesque / Geometric / Humanist | Name: `grotesk|grotesque`, `geometric`. Otherwise "Sans › Other". |
| Sans › Rounded | PANOSE serif style 15. Name: `rounded`. |
| Glyphic | PANOSE serif style 14. Name: `optima|incise|glyphic`. |
| Script | PANOSE family type 3. `classifyFont` (name: `script|handwrit|brush|calligraph`). |
| Script › Formal / Informal | No reliable signal. The font stays under "Script › Other". |
| Script › Upright | Script with `post.italicAngle` = 0. |
| Blackletter | Name: `fraktur|blackletter|gothic|textur|schwabacher|rotunda`. |
| Display | PANOSE family type 4 or 5. `classifyFont` (name patterns). |
| Display › Stencil / Inline / Shaded / Pixel / Woodtype / Brush | Name: `stencil`, `inline`, `shadow|shaded`, `pixel|bitmap|\d+bit`, `wood|tuscan`, `brush`. |
| Monospace | `post.isFixedPitch`, PANOSE proportion 9, the advance-width check in `scanner.ts`. |
| Text | The same metric rules as for Google fonts. The style and italic rules use the files of the local family. |
| Color | The same sfnt table scan. |

## Usage › Text

"Text" is a usage tag. It crosses the tree: a family can be Serif › Garalde and Text.

Proposed rule. A family is Text if it has `/Purpose/Easy Reading` (any score), or if all of these are true for the regular style (normal, weight nearest to 400):

| Rule | Proposed value | Families that fail |
|---|---|---:|
| `METADATA` category SERIF or SANS_SERIF, and no DISPLAY, HANDWRITING or SYMBOLS classification | – | 1114 |
| No `/Script/*`, `/Theme/*` or `/Special use/*` tag ≥ 50 | – | 678 |
| Contrast (thin/thick) | ≥ 0.25 (thick ≤ 4 × thin) | 299 |
| X-height / em | 0.40 – 0.58 | 381 |
| Weight (fill ratio of "o") | 0.25 – 0.48 | 754 |
| Number of styles (weights × normal/italic; a `wght` axis gives each 100 step in its range) | ≥ 4 | 1238 |
| Italic (italic file, `ital` axis or `slnt` axis) | yes | 1672 |

Result: 169 families pass all the rules. With `/Purpose/Easy Reading` (14 families), the total is **180**.

- Examples that pass: Roboto, Open Sans, Inter, Lora, Merriweather, Source Serif 4, EB Garamond, Noto Serif, PT Serif, Literata, Atkinson Hyperlegible, Libre Baskerville, IBM Plex Sans, Crimson Pro, Zilla Slab, Barlow, Figtree.
- Examples that fail: Abril Fatface, Lobster, Bodoni Moda (contrast 0.19), Playfair Display (DISPLAY and contrast 0.20), Roboto Mono (MONOSPACE).
- Known wrong results: Red Hat Mono and Redaction 20 pass. Red Hat Mono has the two categories SANS_SERIF and MONOSPACE, and the rule does not exclude MONOSPACE. Redaction 20 has no `/Special use/Redaction` tag in `families.csv`.
- The weight band started at 0.18–0.42. That band removed Roboto, Inter, Noto Serif and Literata (regular fill 0.43–0.44), so the band is now 0.25–0.48.
- The italic rule removes the most families. Many good text faces without an italic (for example many Noto scripts) do not pass. T-004 must decide if the italic is necessary.

## Usage › Color

The script reads the sfnt table directory of each font file in `google-fonts/` (`*/*/*.ttf|otf|ttc`).

- Font files scanned: **3835**. Files with a color table: **24**, in **23** families. All 23 families are in the DB.
- By table: COLR 24, CPAL 24, `SVG ` 8, CBDT 1, sbix 0.
- Files: Aref Ruqaa Ink (2 files), Bitcount Ink / Grid / Prop Single and Double Ink (6), Blaka Ink, Bungee Color, Bungee Spice, Bungee Tint, Cairo Play, Coral Pixels, Foldit, Honk, Kalnia Glaze, Nabla, Noto Color Emoji, Noto Color Emoji Compat Test, Noto Znamenny Musical Notation, Reem Kufi Fun, Reem Kufi Ink, Sixtyfour Convergence.
- Noto Znamenny Musical Notation has COLR/CPAL, but it is a notation font. Its color is not a design feature.

## Questions for T-004

1. Do you approve the tree? In particular: Superellipse under Sans › Geometric, Medieval not under Blackletter, Glyphic as a top-level node, and Monospace as a top-level node and not a usage tag.
2. Do you accept the tag threshold of 50? At a score of 1 or more, the leaves get 10–50 % more families, with more wrong results.
3. Must the UI show an "Other" row under Serif, Sans, Script and Display for families without a leaf tag (196, 268, 50 and 726 families)?
4. What does "Color" mean? This file assumes color fonts (COLR/CPAL, SVG, sbix, CBDT): 23 families. Another meaning is a color swatch on the tiles. No data for that exists.
5. Is "Text" a usage tag that combines with the other nodes (this file assumes so), or an exclusive category?
6. Do you accept the "Text" thresholds? Must a Text family have an italic? Can Monospace families be Text?
7. For local fonts, most leaves have no reliable signal. Is it correct that these fonts stay under "Other"? Or do you want name heuristics, with more wrong results?
8. Dynamic counts (counts that change with the other filters) are out of scope. Do you want a follow-up task?

## Data gaps for the implementation (T-005, T-006)

- `google-fonts-db.json` stores no Google tags, no `METADATA` stroke or classifications, no PANOSE, no style count and no color-table flag. The build (`server/buildGoogleFontsDb.ts`) must add them. The scanner must add PANOSE, `post.isFixedPitch`, `post.italicAngle` and the color tables for local fonts.
