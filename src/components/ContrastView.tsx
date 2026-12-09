import { useEffect, useRef } from 'react';
import type { FontData, ContrastResult, XHeightResult } from '../types';
import { drawGlyph } from '../lib/pathUtils';
import { useCanvasResize } from '../lib/useCanvasResize';
import { measureXHeight, realGlyph } from '../lib/glyphMeasures';
import {
  CANVAS_COLORS as C,
  DASH,
  GLYPH_LOOK,
  MONO_FONT,
  UI_FONT,
  drawEmptyMessage,
  drawKey,
  prepareCanvas,
} from '../lib/analyzeCanvasStyle';

interface Props {
  fontData: FontData;
  contrastLower: ContrastResult | null;
  contrastUpper: ContrastResult | null;
  xHeight?: XHeightResult | null;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
  /** Why the font has no contrast value (unreliableContrast.ts). */
  note?: string | null;
}

export function ContrastView({
  fontData,
  contrastLower,
  contrastUpper,
  xHeight: precomputedXHeight,
  canvasRef: externalRef,
  note,
}: Props) {
  const internalRef = useRef<HTMLCanvasElement>(null);
  const ref = externalRef ?? internalRef;
  const resizeCount = useCanvasResize(ref);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { w: W, h: H, dpr } = prepareCanvas(canvas, ctx);

    const results = [
      { result: contrastLower, label: 'o' },
      { result: contrastUpper, label: 'O' },
    ].filter((r) => r.result !== null) as {
      result: ContrastResult;
      label: string;
    }[];

    if (results.length === 0) {
      drawEmptyMessage(ctx, W, H, note ? 'No contrast value' : 'Contrast analysis unavailable');
      return;
    }

    const { font } = fontData;
    const xhResult = precomputedXHeight ?? measureXHeight(font);
    const totalHeight = font.ascender - font.descender;
    const padding = 60;
    const leftMargin = 100;
    const drawAreaH = H - padding * 2;
    const scale = drawAreaH / totalHeight;
    const baselineY = padding + font.ascender * scale;
    const glyphAreaW = W - leftMargin - padding;

    const drawGuide = (y: number, label: string, value: string, base = false) => {
      ctx.strokeStyle = base ? C.baseline : C.guide;
      ctx.lineWidth = 1;
      ctx.setLineDash(base ? [] : DASH.guide);
      ctx.beginPath();
      ctx.moveTo(leftMargin - 5, y);
      ctx.lineTo(W - padding, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = C.label;
      ctx.font = `12px ${UI_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(label, leftMargin - 12, y + 4);

      ctx.font = `12px ${MONO_FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(value, W - padding + 8, y + 4);
    };

    // Draw glyphs on the shared baseline
    const fontSize = font.unitsPerEm * scale;

    for (let i = 0; i < results.length; i++) {
      const { label } = results[i];
      const glyph = realGlyph(font, label);
      if (!glyph) continue;

      const glyphX = leftMargin + glyphAreaW * (i === 0 ? 0.25 : 0.6);
      drawGlyph(ctx, glyph, glyphX, baselineY, fontSize, GLYPH_LOOK);

      ctx.fillStyle = C.label;
      ctx.font = `12px ${UI_FONT}`;
      ctx.textAlign = 'center';
      const advW = (glyph.advanceWidth ?? 0) * scale;
      ctx.fillText(label, glyphX + advW / 2, baselineY + 20);
    }

    // Draw reference lines
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;

    const ascenderY = baselineY - font.ascender * scale;
    const descenderY = baselineY - font.descender * scale;

    drawGuide(ascenderY, 'Ascender', `${font.ascender}u`);
    if (xhResult) {
      const capHeightY = baselineY - xhResult.capHeight * scale;
      const xHeightY = baselineY - xhResult.xHeight * scale;
      drawGuide(capHeightY, 'Cap height', `${xhResult.capHeight}u`);
      drawGuide(xHeightY, 'x-height', `${xhResult.xHeight}u`);
    }
    drawGuide(baselineY, 'Baseline', '0', true);
    drawGuide(descenderY, 'Descender', `${font.descender}u`);

    // Draw contrast measurement overlays
    for (let i = 0; i < results.length; i++) {
      const { result, label } = results[i];
      const glyph = realGlyph(font, label);
      if (!glyph) continue;

      const glyphX = leftMargin + glyphAreaW * (i === 0 ? 0.25 : 0.6);

      // Thickest stroke: series 1, solid
      const t = result.thickestSample;
      const tx1 = t.outerPoint.x * scale + glyphX;
      const ty1 = t.outerPoint.y * scale + baselineY;
      const tx2 = t.innerPoint.x * scale + glyphX;
      const ty2 = t.innerPoint.y * scale + baselineY;

      // Measured points: vermilion
      ctx.fillStyle = C.baseline;
      ctx.beginPath();
      ctx.arc(tx1, ty1, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx2, ty2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = C.thick;
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH.thick);
      ctx.beginPath();
      ctx.moveTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.stroke();

      // Thinnest stroke: series 4, dash-dot
      const s = result.thinnestSample;
      const sx1 = s.outerPoint.x * scale + glyphX;
      const sy1 = s.outerPoint.y * scale + baselineY;
      const sx2 = s.innerPoint.x * scale + glyphX;
      const sy2 = s.innerPoint.y * scale + baselineY;

      ctx.fillStyle = C.baseline;
      ctx.beginPath();
      ctx.arc(sx1, sy1, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx2, sy2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = C.thin;
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH.thin);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Per-glyph label
      const advW = (glyph.advanceWidth ?? 0) * scale;
      const cx = glyphX + advW / 2;
      ctx.fillStyle = C.text;
      ctx.font = `500 13px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`"${label}" — ${result.contrastRatio.toFixed(2)}:1`, cx, padding - 15);

      ctx.font = `500 12px ${MONO_FONT}`;
      ctx.textAlign = 'left';
      const tlx = (tx1 + tx2) / 2 + 10;
      const tly = (ty1 + ty2) / 2 - 6;
      drawKey(ctx, tlx, tly - 4, C.thick, DASH.thick);
      ctx.fillStyle = C.text;
      ctx.fillText(`${result.maxWidth.toFixed(1)}u`, tlx + 20, tly);
      const slx = (sx1 + sx2) / 2 + 10;
      const sly = (sy1 + sy2) / 2 - 6;
      drawKey(ctx, slx, sly - 4, C.thin, DASH.thin);
      ctx.fillStyle = C.text;
      ctx.fillText(`${result.minWidth.toFixed(1)}u`, slx + 20, sly);
    }

    // Legend
    const ly = H - 28;
    ctx.font = `12px ${UI_FONT}`;
    ctx.textAlign = 'left';
    drawKey(ctx, leftMargin, ly - 4, C.thick, DASH.thick);
    ctx.fillStyle = C.text;
    ctx.fillText('Thickest stroke', leftMargin + 24, ly);
    drawKey(ctx, leftMargin + 200, ly - 4, C.thin, DASH.thin);
    ctx.fillStyle = C.text;
    ctx.fillText('Thinnest stroke', leftMargin + 224, ly);
  }, [fontData, contrastLower, contrastUpper, precomputedXHeight, ref, resizeCount, note]);

  const canvas = <canvas ref={ref} className="h-full w-full rounded-lg" style={{ minHeight: 400 }} />;
  if (!note) return canvas;
  return (
    <div className="with-note">
      <p className="measure-note" role="note">{note}</p>
      {canvas}
    </div>
  );
}
