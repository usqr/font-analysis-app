import { useEffect, useRef } from 'react';
import type { FontData, WeightResult } from '../types';
import { drawGlyph } from '../lib/pathUtils';
import { useCanvasResize } from '../lib/useCanvasResize';
import { realGlyph } from '../lib/glyphMeasures';
import {
  CANVAS_COLORS as C,
  DASH,
  GLYPH_LOOK,
  MONO_FONT,
  UI_FONT,
  drawEmptyMessage,
  prepareCanvas,
} from '../lib/analyzeCanvasStyle';
import { weightClass } from '../lib/analyzeLabels';

interface Props {
  fontData: FontData;
  result: WeightResult | null;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

const BAR_W = 200;
const BAR_H = 8;

/** Draws the "o" and the dashed box that the fill ratio uses. */
function drawO(ctx: CanvasRenderingContext2D, fontData: FontData, w: number, h: number) {
  const glyph = realGlyph(fontData.font, 'o');
  if (!glyph) return;

  const bb = glyph.getBoundingBox();
  const glyphW = bb.x2 - bb.x1;
  const glyphH = bb.y2 - bb.y1;
  const scale = ((Math.min(w, h) - 160) / Math.max(glyphW, glyphH)) * 0.65;
  const cx = w / 2;
  const cy = h / 2 - 20;
  const drawX = cx - (bb.x1 + glyphW / 2) * scale;
  const drawY = cy + (bb.y1 + glyphH / 2) * scale;
  drawGlyph(ctx, glyph, drawX, drawY, fontData.font.unitsPerEm * scale, GLYPH_LOOK);

  ctx.strokeStyle = C.guide;
  ctx.lineWidth = 1;
  ctx.setLineDash(DASH.box);
  ctx.strokeRect(cx - (glyphW * scale) / 2, cy - (glyphH * scale) / 2, glyphW * scale, glyphH * scale);
  ctx.setLineDash([]);
}

function drawFillBar(ctx: CanvasRenderingContext2D, w: number, h: number, result: WeightResult) {
  const cx = w / 2;
  const barX = cx - BAR_W / 2;
  const barY = h - 74;

  ctx.fillStyle = C.track;
  ctx.strokeStyle = C.guide;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(barX, barY, BAR_W, BAR_H, BAR_H / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = C.thick;
  ctx.beginPath();
  ctx.roundRect(barX, barY, BAR_W * result.fillRatio, BAR_H, BAR_H / 2);
  ctx.fill();

  ctx.fillStyle = C.text;
  ctx.font = `500 13px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${result.fillPercentage.toFixed(1)}%`, cx, barY - 10);

  ctx.fillStyle = C.label;
  ctx.font = `12px ${UI_FONT}`;
  ctx.fillText(weightClass(result.fillPercentage), cx, barY + BAR_H + 22);
}

function drawTitle(ctx: CanvasRenderingContext2D, w: number) {
  ctx.fillStyle = C.text;
  ctx.font = `500 13px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Fill density of the "o" bounding box', w / 2, 45);
}

export function WeightView({ fontData, result, canvasRef: externalRef }: Props) {
  const internalRef = useRef<HTMLCanvasElement>(null);
  const ref = externalRef ?? internalRef;
  const resizeCount = useCanvasResize(ref);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { w, h } = prepareCanvas(canvas, ctx);
    if (!result) {
      drawEmptyMessage(ctx, w, h, 'Weight analysis unavailable');
      return;
    }
    drawTitle(ctx, w);
    drawO(ctx, fontData, w, h);
    drawFillBar(ctx, w, h, result);
  }, [fontData, result, ref, resizeCount]);

  return <canvas ref={ref} className="h-full w-full rounded-lg" style={{ minHeight: 400 }} />;
}
