# Fontgauge brand

The logo is the "f" mark and the "fontgauge" wordmark (concept G).
The code for the logo is in `src/lib/brand.ts`. The `/design-system` page shows all of the brand data.

## The wordmark (concept G)

| Part | Font | Settings |
|---|---|---|
| `font` | Fraunces Italic | wght 500, opsz 144 (`lg`) or opsz 24 (`sm`), SOFT 100, WONK 1, tracking -0.01em |
| `gauge` | JetBrains Mono | wght 400, calt 0, tracking 0 |

- The seam between the two words is +0.04em.
- The em is 28 units. The x-height is 14 units.
- The word starts at x 30. The baseline is at y 27.
- The words are outlined paths. The app does not load Fraunces or JetBrains Mono.

## The mark

- The "f" path: `M13 27V11a6 6 0 0 1 6-6h5v4h-5a2 2 0 0 0-2 2v16z`.
- The crossbar is a 12 × 3 rectangle at x 10, y 13. The top of the crossbar is on the x-height of the word.
- The crossbar is the one vermilion part of the logo. The wordmark alone has no vermilion.

## Colors

| Theme | Ink | Accent |
|---|---|---|
| Light | `#171A1E` | `#C8381A` |
| Dark | `#F6F7F8` | `#FF6A45` |

## Clear space and minimum sizes

- Keep a clear space of 14 units (the x-height) on all sides of the logo.
- The smallest mark is 16 px. Below 16 px, use `public/favicon.svg`.
- The smallest lockup is 20 px high. The lockup in the top bar is 24 px high (`--brand-h`).
- Use the `sm` outlines (opsz 24) below 48 px. Use the `lg` outlines (opsz 144) at 48 px and more.

## Rules

- Do not change the colors, and do not add a second accent.
- Do not set the wordmark in live text. Use the outlined paths.
- Do not stretch, turn or outline the logo.
- Do not put the logo on a background with low contrast.

## Make the files again

1. Get the Fraunces and JetBrains Mono variable fonts (OFL) into one folder.
2. Make the outlines for each optical size:

   ```sh
   uv run --with fonttools --with uharfbuzz python design/brand/outline.py <fontdir> 24
   uv run --with fonttools --with uharfbuzz python design/brand/outline.py <fontdir> 144
   ```

3. Copy the paths and the `left` and `right` values into `src/lib/brandPaths.ts`.
4. Write the SVG files in `public/brand/`:

   ```sh
   npm run build:brand
   ```

The licenses of the two fonts are in `public/brand/OFL-Fraunces.txt` and `public/brand/OFL-JetBrainsMono.txt`.
