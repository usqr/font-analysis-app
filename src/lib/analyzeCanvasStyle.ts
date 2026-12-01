// Shared look of the Analyze canvases (design/library-redesign/analyze.html).

export const CANVAS_COLORS = {
  bg: '#111215',
  guide: '#31343b',
  base: '#6c7079',
  label: '#9b9fa8',
  text: '#e6e7ea',
  /** Main accent: thickest stroke, primary measure. */
  thick: '#8ea2f0',
  /** Second accent: thinnest stroke, secondary measure. */
  thin: '#c99486',
  track: '#1b1d22',
};

export const GLYPH_LOOK = { fill: 'rgba(230, 231, 234, 0.07)', stroke: CANVAS_COLORS.label };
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
