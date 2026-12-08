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
  get label() { return token('--text-2'); },
  get text() { return token('--text'); },
  /** Main accent: thickest stroke, primary measure. */
  get thick() { return token('--series-1'); },
  /** Second accent: thinnest stroke, secondary measure. */
  get thin() { return token('--series-4'); },
  get track() { return token('--surface-2'); },
};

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
