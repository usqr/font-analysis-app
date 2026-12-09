import { useEffect, useRef } from 'react';
import type { FontData, ProportionsResult } from '../types';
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
import { describeRatio } from '../lib/analyzeLabels';

interface Props {
  fontData: FontData;
  result: ProportionsResult | null;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

/** Draws the "o" centered in the canvas and returns its box in canvas pixels. */
function drawCenteredO(ctx: CanvasRenderingContext2D, fontData: FontData, w: number, h: number): Box | null {
  const glyph = realGlyph(fontData.font, 'o');
  if (!glyph) return null;

  const bb = glyph.getBoundingBox();
  const glyphW = bb.x2 - bb.x1;
  const glyphH = bb.y2 - bb.y1;
  const scale = ((Math.min(w, h) - 160) / Math.max(glyphW, glyphH)) * 0.7;
  const cx = w / 2;
  const cy = h / 2;
  const drawX = cx - (bb.x1 + glyphW / 2) * scale;
  const drawY = cy + (bb.y1 + glyphH / 2) * scale;
  drawGlyph(ctx, glyph, drawX, drawY, fontData.font.unitsPerEm * scale, GLYPH_LOOK);

  const bw = glyphW * scale;
  const bh = glyphH * scale;
  return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, cx, cy };
}

function drawOverlays(ctx: CanvasRenderingContext2D, box: Box, result: ProportionsResult) {
  ctx.strokeStyle = C.guide;
  ctx.lineWidth = 1;
  ctx.setLineDash(DASH.box);
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.setLineDash([]);

  ctx.strokeStyle = C.thick;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(box.cx, box.cy, Math.min(box.w, box.h) / 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = C.text;
  ctx.font = `500 12px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${result.glyphWidth.toFixed(0)}u`, box.cx, box.y - 8);

  ctx.save();
  ctx.translate(box.x - 12, box.cy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`${result.glyphHeight.toFixed(0)}u`, 0, 0);
  ctx.restore();
}

function drawCaption(ctx: CanvasRenderingContext2D, w: number, h: number, ratio: number) {
  ctx.fillStyle = C.text;
  ctx.font = `500 13px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`"o" width / height — ${ratio.toFixed(3)}`, w / 2, 45);

  ctx.fillStyle = C.label;
  ctx.font = `12px ${UI_FONT}`;
  ctx.fillText(describeRatio(ratio), w / 2, h - 28);
}

export function ProportionsView({ fontData, result, canvasRef: externalRef }: Props) {
  const internalRef = useRef<HTMLCanvasElement>(null);
  const ref = externalRef ?? internalRef;
  const resizeCount = useCanvasResize(ref);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { w, h } = prepareCanvas(canvas, ctx);
    if (!result) {
      drawEmptyMessage(ctx, w, h, 'Proportions analysis unavailable');
      return;
    }
    const box = drawCenteredO(ctx, fontData, w, h);
    if (!box) return;
    drawOverlays(ctx, box, result);
    drawCaption(ctx, w, h, result.widthToHeightRatio);
  }, [fontData, result, ref, resizeCount]);

  return <canvas ref={ref} className="h-full w-full rounded-lg" style={{ minHeight: 400 }} />;
}
