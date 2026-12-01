# Data: detect color-font tables and import classification tags into the DB

**Ledger ID:** T-005   **Agent:** general-purpose   **Depends on:** T-002, T-004

## Goal
Put the data for the category tree into the DB: `classTags` from the Google tags and metadata, and `colorFormats` from the font tables.

## Context
- The approved tree and thresholds are in `.sdd/artifacts/taxonomy.md` (T-004 receipt).
- `StoredFontMeta.classTags` and `colorFormats` exist from T-001 (`src/types/index.ts`).
- The scanner is `server/scanner.ts`. The static build calls `stripForWeb` in `server/staticDb.ts`.
- A full DB rebuild (`npm run build:google-db`) takes about 1 hour. A patch script is cheaper.

## Change
1. Scanner: read the sfnt table directory. Find COLR (with its version), CPAL, `SVG `, sbix and CBDT/CBLC. Store the result as `colorFormats`.
2. New `server/enrichGoogleDb.ts` with the npm script `enrich:google-db`. It patches `classTags` and `colorFormats` into `google-fonts-db.json`. `classTags` come from `families.csv` (above the approved score threshold) and from `METADATA.pb` stroke and classifications. It does not do a full rebuild.
3. `stripForWeb` keeps both fields.

## Contracts
- `colorFormats?: ('COLRv0' | 'COLRv1' | 'SVG' | 'sbix' | 'CBDT')[]`
- `classTags?: string[]` with the tag paths as written in `taxonomy.md`.

## Out of scope
The classifier (T-006) and the UI (T-007). Do not touch the filter files of other tracks.

## Acceptance criteria
- [ ] Unit tests cover the table detection, with a color fixture or a synthetic sfnt header.
- [ ] After `npm run enrich:google-db`, Nabla, Bungee Spice and Noto Color Emoji have `colorFormats`.
- [ ] `npm run test:unit`, `npm run build:pages` and `npm run test:static` pass.

## Verification
```bash
npm run test:unit
npm run enrich:google-db
node -e "const d=require('./google-fonts-db.json');/* print colorFormats of Nabla, Bungee Spice, Noto Color Emoji */"
npm run build:pages && npm run test:static
```

## Risks / open questions
The DB file is 27 MB and committed. Report its size change in the receipt.
