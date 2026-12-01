# Receipt — T-009 Open design: throwaway prototypes for include/exclude

**Agent:** prototyper   **Status:** done   **Attempt:** 1

## What changed
- `design/include-exclude/index.html` — overview page that links the four variants.
- `design/include-exclude/a-tristate.html` — A: tri-state box per row and per chip.
- `design/include-exclude/b-hover-buttons.html` — B: the T-007 checkbox includes; a ✕ button (hover/focus, always on touch) excludes.
- `design/include-exclude/c-modifier-click.html` — C: Alt+click / right-click / X key / long-press menu excludes.
- `design/include-exclude/d-exclude-list.html` — D: include-only tree plus a separate "Exclude" box (select + drag).
- `design/include-exclude/shared.js`, `shared.css` — the tree, the script chips, 24 sample families, the polarity model and the read-outs.
- `.sdd/artifacts/include-exclude-options.md` — comparison and recommendation (B).
- `.sdd/artifacts/include-exclude-*.png` — 6 screenshots (index, A, B, B mobile, C, D).
- `.sdd/artifacts/T-009/shoot.mjs`, `kbd.mjs` — the Playwright scripts. No change to `src/`.

## Acceptance criteria
- [x] >=4 static prototypes open without a server — loaded over `file://` by Playwright, no page errors.
- [x] `.sdd/artifacts/include-exclude-options.md` compares options (discoverability, accessibility, mobile, tree-checkbox conflict) and recommends B.
- [x] A Playwright screenshot of each prototype is in `.sdd/artifacts/`.

## Verification run
```
$ cd /home/claude/font-analysis-app && node .sdd/artifacts/T-009/shoot.mjs
each variant: "hits": "12 / 24" (Not Script + Script › Formal + Not Cyrillic; 12 is correct by hand)
errors: []
$ node .sdd/artifacts/T-009/kbd.mjs
A space x2: {"serif":"out"}   A delete: {}   B tab+space: {"sans":"out"}
C x: {"mono":"out"}   C menu clear: {}   D drag: {"display":"out"}
$ ls design/include-exclude/*.html .sdd/artifacts/include-exclude-options.md .sdd/artifacts/*.png   # all present
```

## Not done / deliberately deferred
- No screen-reader run; the notes come from the ARIA roles.
- Counts are approximate; T-003 `taxonomy.md` did not exist, so the tree is the proposed tree from the T-003 spec.
- Prototypes not committed to a throwaway branch (brief: do not commit).

## For the reviewer
- The "more specific node wins" rule (`matchCats` in `shared.js`): an include under an excluded parent is an exception and does not restrict other branches.
- Scripts: the prototypes use OR (per spec), but the app uses AND ("Require scripts"). Gate question 1 in the options file.

## Follow-ups filed
- none (the gate questions are for T-010)
