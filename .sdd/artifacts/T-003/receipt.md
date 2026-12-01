# Receipt — T-003 Research: category tree from ATypI Vox plus Text and Color, mapped to available data

**Agent:** taxonomist   **Status:** done   **Attempt:** 1

## What changed
- `.sdd/artifacts/taxonomy.md`: the node table (Vox-ATypI name, UI label, signals, counts), the local-font fallbacks, the Text rules, the color count and the questions for T-004.
- `.sdd/artifacts/T-003/count_taxonomy.py`: a read-only counting script (Python, standard library only).
- `.sdd/artifacts/T-003/dump-extended-tags.ts`: a read-only dump of `extendedTagsFor()` for each DB font.
- `.sdd/artifacts/T-003/count-output.md`: the output of the last run.
- No change to src/, server/, test/ or the DB.

## Acceptance criteria
- [x] taxonomy.md has a node table and counts from a read-only script. The command is in the section "How to get the counts again".
- [x] Each leaf has at least one Google tag path (score >= 50) and a stated local fallback (a signal, or "stays under Other").
- [x] Color-font files: 24 files in 23 families, of 3835 scanned (COLR 24, CPAL 24, SVG 8, CBDT 1, sbix 0).

## Verification run
```
$ npx tsx .sdd/artifacts/T-003/dump-extended-tags.ts > $S/ext2.json
$ python3 -I .sdd/artifacts/T-003/count_taxonomy.py $S/ext2.json > $S/out2.md && diff $S/out.md $S/out2.md && echo SAME
SAME
```

## Not done / deliberately deferred
- The Wikiwand page was not fetched. The Vox-ATypI names come from the standard classification.
- The local fallbacks are proposals. Only PANOSE was measured against Google tags (weak: 1052 of 2041 families have a non-zero PANOSE, and the usual value is serif style 0).

## For the reviewer
- The Text thresholds (contrast >= 0.25, x-height 0.40-0.58, weight 0.25-0.48, >= 4 styles, italic) were tuned by hand on about 16 probe families. The italic rule removes the most families.
- `dump-extended-tags.ts` imports `src/lib/extendedTags.ts`. Another agent refactors src/, so the import can break later.

## Follow-ups filed
- None. The data gaps for T-005/T-006 are at the end of taxonomy.md.
