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
  get base() { return token('--text-3'); },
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
