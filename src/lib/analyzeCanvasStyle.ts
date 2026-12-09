// Shared look of the Analyze canvases. The colors come from the Fontgauge
// tokens in src/styles/tokens.css, so the canvases obey the theme.

let probe: HTMLElement | null = null;

/** Resolves a CSS color expression (for example `var(--text)`) to a value the canvas accepts. */
export function cssColor(expr: string, fallback = '#808080'): string {
  if (typeof document === 'undefined') return fallback;
  if (!probe) {
    probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.display = 'none';
    document.documentElement.appendChild(probe);
  }
  probe.style.color = '';
  probe.style.color = expr;
  return getComputedStyle(probe).color || fallback;
}

const token = (name: string) => cssColor(`var(${name})`);

export const CANVAS_COLORS = {
  get bg() { return token('--surface'); },
  get guide() { return token('--line-strong'); },
  /** Vermilion. Use it only for the baseline and the measured point. */
  get baseline() { return token('--accent'); },
  get label() { return token('--text-2'); },
  get text() { return token('--text'); },
  /** Series 1: thickest stroke, primary measure. Draw it with DASH.thick. */
  get thick() { return token('--series-1'); },
  /** Series 4: thinnest stroke, secondary measure. Draw it with DASH.thin. */
  get thin() { return token('--series-4'); },
  get track() { return token('--surface-2'); },
};

/**
 * Dash patterns from the brand guide. Each series has its own pattern, so
 * the chart does not depend on color only. Guides are neutral lines.
 */
export const DASH = {
  thick: [] as number[],
  thin: [10, 3, 2, 3],
  guide: [6, 4],
  box: [1, 3],
};

/** Draws a 16 x 2 line sample: the key for a series label. */
export function drawKey(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, dash: number[]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 16, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Space from the start of a key to the start of its label text. */
export const KEY_GAP = 24;

type Point = { x: number; y: number };
export type StrokeSample = { outerPoint: Point; innerPoint: Point };
/** Maps font units to canvas pixels: x + u * scale, y + u * scale. */
export type GlyphOrigin = { x: number; y: number; scale: number };

function drawDot(ctx: CanvasRenderingContext2D, p: Point) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws one measured stroke: the two vermilion points, the series line
 * between them, and the key with the value next to the line.
 * The caller sets the label font before the call.
 */
export function drawSample(
  ctx: CanvasRenderingContext2D, sample: StrokeSample, o: GlyphOrigin,
  color: string, dash: number[], valueText: string,
) {
  const a = { x: sample.outerPoint.x * o.scale + o.x, y: sample.outerPoint.y * o.scale + o.y };
  const b = { x: sample.innerPoint.x * o.scale + o.x, y: sample.innerPoint.y * o.scale + o.y };
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Draw the measured points after the line, so that the line does not cover them.
  ctx.fillStyle = CANVAS_COLORS.baseline;
  drawDot(ctx, a);
  drawDot(ctx, b);
  const lx = (a.x + b.x) / 2 + 10;
  const ly = (a.y + b.y) / 2 - 6;
  drawKey(ctx, lx, ly - 4, color, dash);
  ctx.fillStyle = CANVAS_COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText(valueText, lx + KEY_GAP, ly);
}

export const GLYPH_LOOK = {
  get fill() { return cssColor('color-mix(in srgb, var(--text) 7%, transparent)'); },
  get stroke() { return CANVAS_COLORS.label; },
};
export const UI_FONT = 'Geist, system-ui, sans-serif';
export const MONO_FONT = '"Geist Mono", ui-monospace, monospace';

/** Sizes the canvas to its box, paints the background, and returns the CSS size. */
export function prepareCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = CANVAS_COLORS.bg;
  ctx.fillRect(0, 0, w, h);
  return { w, h, dpr };
}

export function drawEmptyMessage(ctx: CanvasRenderingContext2D, w: number, h: number, text: string) {
  ctx.fillStyle = CANVAS_COLORS.label;
  ctx.font = `14px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(text, w / 2, h / 2);
}
