# Fontgauge

**Measure every letter.** Analyze and compare contrast, x-height, weight and width of 3,500+ files from Google Fonts, or of your own font files.

**[Open Fontgauge →](https://usqr.github.io/fontgauge/)** · [Give feedback](https://github.com/usqr/fontgauge/issues/new/choose) · [Design system](https://usqr.github.io/fontgauge/#/design-system)

To start, open the site and select an example in the banner: **Analyze Fraunces**, **Compare Inter and Roboto** or **Compare two weights of Roboto Slab**. You can also upload your own font on the [Analyze page](https://usqr.github.io/fontgauge/#/analyze). The browser parses the file, and the file does not go to a server.

| Library | Analyze | Compare |
|---|---|---|
| [![The Library: a grid of font families with filters](docs/screenshots/library.webp)](docs/screenshots/library.webp) | [![Analyze: the stroke contrast of Fraunces](docs/screenshots/analyze.webp)](docs/screenshots/analyze.webp) | [![Compare: Inter and Roboto on one baseline](docs/screenshots/compare.webp)](docs/screenshots/compare.webp) |

Found a wrong category or a wrong measurement? Open the category menu of a font and select **Report a wrong category**, or [open an issue](https://github.com/usqr/fontgauge/issues/new/choose).

The web app is the static build of this repo. The full app also runs locally with an Express server: it scans your font folders. See [Getting Started](#getting-started).

## Features

- **Library** — 3,500+ font files (2,000+ families) from Google Fonts, and the fonts of your local folders in the full app. A grid view and a list view. Each family tile shows a live "Aa" preview, a weight slider, an italic toggle, a star, and an "Add to compare" button. A variable family also has a slider for a second axis, with a select if the font has more axes. A static family has a width select instead. A tag at the top of the tile shows the source. The line under the name shows the category, the number of styles, and "VF" for a variable family. Search by family name.
- **Filters** — A category tree: Serif (with Slab), Sans, Glyphic, Script, Blackletter, Display, Monospace, and the Usage nodes Text and Color. The checkbox of a row includes a node. The ✕ button (or the X key) excludes it. Excluded items show as "Not …" chips. Other filters:
  - Starred families, and an All / Variable / Static switch. With Variable, a filter for the number of axes shows.
  - The number of styles in a family (minimum and maximum).
  - Scripts, with include and exclude: 16 scripts (Latin Extended, Cyrillic, Greek, Arabic, Hebrew, CJK, Hangul, Devanagari, Thai, and so on), and "Latin only" for families with Basic Latin only.
  - Histogram ranges for contrast, weight, width and x-height. Each histogram shows the families that pass the other filters.
  - Local / Google source (full app only).
- **Tags source** — "File meta" uses the category in the font file. "Extended" (the default) also analyzes the "H" outline: it corrects serif fonts that the file labels as sans, and it adds "Slab". An asterisk (*) marks a category from that analysis. For a local font, the scan finds the file category from the monospace checks, strong name keywords, sFamilyClass, PANOSE, a serif check of the glyphs, the contrast, and the name.
- **Categories** — The category tag of a tile and of the Analyze header opens a menu. Set the category of the whole family there. The menu of a tile also has **Report a wrong category**. Bulk Edit sets the category of many families. Your category always wins. The full app keeps it in `font-overrides.json`. The web app keeps stars, categories and tags in `localStorage`.
- **Analyze** — Tabs for Contrast, X-Height, Proportions, Weight, Spacing, Axes and Glyphs. The browser measures the font at the current axis values. For a library font, the URL keeps them (`?axes=wght:640`). The Axes tab sweeps one axis and shows the change of contrast, weight, x-height, width and spacing. The Glyphs tab has pages, a search, and an OpenType-feature filter. The side panel shows the results, the font info, the variable axes with a description of each registered axis, the OpenType features, and the raw metadata (name, OS/2, head, post). Upload a TTF, OTF, WOFF or WOFF2 file to analyze it in the browser. **Add to Compare** adds the style at the current axis values.
- **Compare** — Up to 5 styles, or versions of one variable font at different axis values. "Edit axes" changes a version and "Duplicate" adds a copy. The list comes from the Compare tray or from the `ids` URL parameter. Two layouts:
  - Overlay: the sample text of each font on one baseline, with the metric lines of each font.
  - Stacked: one line for each font, at the same size (or at the same x-height, with "Normalize x-height").

  Set the sample text and the size, and normalize the x-height. If the text is wider than the stage, the stage makes all fonts smaller by the same factor, to a minimum of 24px. Below that size, the canvas scrolls. Hide a font with its checkbox. The Metrics table compares the UPM, the vertical metrics, the glyph count, contrast, weight, o-width and spacing, with the differences to a baseline font. The settings panel collapses, and its edge changes its width.
- **First visit and feedback** — On the web app, the Library shows an introduction with example links (Analyze Fraunces, Compare Inter and Roboto, Compare two weights of Roboto Slab). The top bar and the introduction link to the feedback forms.
- **Format Support** — TTF, OTF, WOFF and WOFF2 (decompressed with wawoff2).
- **Smart Naming** — Handles URW-style abbreviated names (also fonts without preferredFamilyName), the typographic subfamily (name ID 17), super-family groups across width and type variants (for example Alfabet types, Bungee variants), and names from file names. Supports space-separated Noto-style names.
- **Deduplication** (full app) — Variant-key deduplication with a format priority (OTF > TTF > WOFF > WOFF2). Local and Google variants stay separate. A family with local and Google files shows as one tile, with a "Local + Google" source tag.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Client | React 19, React Router, Tailwind CSS 4 |
| Server | Express 5, Node.js |
| Font Parsing | opentype.js, wawoff2 |
| Build | Vite, TypeScript |
| Testing | Playwright |

## Getting Started

### Prerequisites

- Node.js 26 (current LTS, see `.nvmrc`)
- npm

### Install & Run

```bash
npm install
npm run dev
```

This starts both the Vite dev server and the Express API server (port 3001). The Vite proxy forwards `/api` requests to the backend.

The app ships with a pre-built Google Fonts database (`google-fonts-db.json`, ~3500 fonts). To access the actual font files for preview and analysis, clone the Google Fonts repo:

```bash
git clone --depth=1 https://github.com/google/fonts.git google-fonts/
```

### Rebuilding the Google Fonts Database

If you want to rebuild the Google Fonts starter database (e.g., after updating the repo):

```bash
cd google-fonts && git pull && cd ..
npm run build:google-db
```

This scans all fonts in the cloned repo, computes metrics, extracts SVG vectors, and writes `google-fonts-db.json`.

### Screenshots and link preview

- `npm run build:og` writes `public/og.png`, the 1200 × 630 link preview.
- `npm run build:shots` writes `docs/screenshots/*.webp` from a running Pages build. It needs `cwebp` (`brew install webp`). Start the build first: `npm run build:pages && npx vite preview --port 4173`.

### GitHub Pages (static build)

`npm run build:pages` makes a static build of the Google Fonts set in `dist/`. It has no Express server:

- The font list is `dist/google-fonts.json` (`google-fonts-db.json` without glyph SVGs, ~7 MB).
- Font files come from jsDelivr (or `raw.githubusercontent.com` for files over 20 MB) at the `google/fonts` commit of `google-fonts/`. Moved files are remapped. Missing files are dropped.
- Folder scans, font uploads, deletes, and the Local/Google filter are hidden. Stars, categories, and tags are kept in `localStorage`.
- Routes use the URL hash (`#/analyze/<id>`), because Pages has no SPA fallback.

`.github/workflows/pages.yml` deploys on each push to `master`. It fetches only the file list of `google/fonts` at `GOOGLE_FONTS_REF`. Update that SHA when you rebuild `google-fonts-db.json`.

```bash
npm run test:unit     # Unit tests (node:test)
npm run test:static   # Builds the static site and runs e2e-static/ against vite preview
```

### Other Commands

```bash
npm run build       # TypeScript check + Vite production build
npm run lint        # ESLint
npm run preview     # Preview production build
```

## Project Structure

```
server/
  index.ts              # Express API routes
  database.ts           # JSON file database (fonts-db.json) + Google Fonts DB loading
  scanner.ts            # Font file scanning, metrics computation, classification, SVG extraction
  buildGoogleFontsDb.ts # Build script for google-fonts-db.json
src/
  components/           # React views (Library, Analyze, Compare, Glyphs, etc.)
  analysis/             # Client-side analysis modules (contrast, weight, spacing, ...)
  lib/                  # Utilities (API client, font families, OTF features, hooks)
  types/                # TypeScript type definitions
e2e/                    # Playwright E2E tests
public/fonts/           # Sample fonts for testing
google-fonts/           # Cloned google/fonts repo (gitignored, optional)
google-fonts-db.json    # Pre-built Google Fonts database (committed)
```

## API

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/pick-folder` | Native OS folder picker |
| GET | `/api/scan-stream` | Streaming font scan (NDJSON) |
| GET | `/api/database` | Get merged database (local + Google fonts) |
| POST | `/api/database` | Overwrite database |
| DELETE | `/api/database` | Wipe database |
| POST | `/api/database/dedup` | Deduplicate fonts |
| POST | `/api/database/compute-metrics` | Compute metrics + analysis + reclassify + extract SVGs |
| GET | `/api/fonts/:id/file` | Serve font binary from disk |
| GET | `/api/fonts/:id/data` | Get font base64 data (read from disk) |
| PUT | `/api/fonts/:id/category` | Set category override |
| PUT | `/api/fonts/bulk-category` | Bulk set category override |
| PUT | `/api/fonts/:id/tags` | Set tags |
| PUT | `/api/fonts/bulk-tags` | Bulk add tags |
| GET | `/api/tags` | Get all unique tags |
| GET | `/api/overrides` | Get persistent overrides |
| PUT | `/api/starred-families` | Toggle family starred status |
| DELETE | `/api/fonts/:id` | Delete a font |
| GET | `/api/font-paths` | Get saved font folder paths |
| POST | `/api/font-paths` | Add a font folder path |
| DELETE | `/api/font-paths` | Remove a font folder path |

## Testing

```bash
npx playwright install chromium
npx playwright test
```

The Playwright config auto-starts the dev server before running tests.

## Known Issues

None currently tracked.
