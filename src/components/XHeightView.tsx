import { useEffect, useRef } from 'react';
import type { FontData, XHeightResult } from '../types';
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

interface Props {
  fontData: FontData;
  result: XHeightResult | null;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

type Font = FontData['font'];

const PADDING = 60;
const LEFT_MARGIN = 100;

interface Guide {
  y: number;
  label: string;
  value: string;
  color?: string;
  dash?: number[];
  base?: boolean;
}

function drawGuide(ctx: CanvasRenderingContext2D, w: number, g: Guide) {
  ctx.strokeStyle = g.color ?? (g.base ? C.baseline : C.guide);
  ctx.lineWidth = g.color ? 1.5 : 1;
  ctx.setLineDash(g.dash ?? (g.base ? [] : DASH.guide));
  ctx.beginPath();
  ctx.moveTo(LEFT_MARGIN - 5, g.y);
  ctx.lineTo(w - PADDING, g.y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = g.color ? C.text : C.label;
  ctx.font = `12px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(g.label, LEFT_MARGIN - 12, g.y + 4);

  ctx.font = `12px ${MONO_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(g.value, w - PADDING + 8, g.y + 4);
}

function drawSampleGlyphs(ctx: CanvasRenderingContext2D, font: Font, w: number, baselineY: number, scale: number) {
  const glyphAreaW = w - LEFT_MARGIN - PADDING;
  const fontSize = font.unitsPerEm * scale;
  const samples = [
    { char: 'x', at: 0.25 },
    { char: 'T', at: 0.6 },
  ];
  for (const { char, at } of samples) {
    const glyph = realGlyph(font, char);
    if (!glyph) continue;
    const x = LEFT_MARGIN + glyphAreaW * at;
    drawGlyph(ctx, glyph, x, baselineY, fontSize, GLYPH_LOOK);
    ctx.fillStyle = C.label;
    ctx.font = `12px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(char, x + ((glyph.advanceWidth ?? 0) * scale) / 2, baselineY + 20);
  }
}

function drawStats(ctx: CanvasRenderingContext2D, w: number, h: number, result: XHeightResult) {
  ctx.fillStyle = C.text;
  ctx.font = `500 13px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`x-height / cap height — ${result.xHeightToCapHeight.toFixed(3)}`, w / 2, PADDING - 15);

  ctx.fillStyle = C.label;
  ctx.font = `12px ${MONO_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    `x/em ${result.xHeightToEm.toFixed(3)}   cap/em ${result.capHeightToEm.toFixed(3)}   UPM ${result.unitsPerEm}`,
    LEFT_MARGIN,
    h - 28,
  );
}

function drawXHeight(ctx: CanvasRenderingContext2D, w: number, h: number, font: Font, result: XHeightResult) {
  const scale = (h - PADDING * 2) / (font.ascender - font.descender);
  const baselineY = PADDING + font.ascender * scale;
  const at = (units: number) => baselineY - units * scale;

  drawSampleGlyphs(ctx, font, w, baselineY, scale);

  const guides: Guide[] = [
    { y: at(font.ascender), label: 'Ascender', value: `${font.ascender}u` },
    { y: at(result.capHeight), label: 'Cap height', value: `${result.capHeight}u`, color: C.thin, dash: DASH.thin },
    { y: at(result.xHeight), label: 'x-height', value: `${result.xHeight}u`, color: C.thick, dash: DASH.thick },
    { y: baselineY, label: 'Baseline', value: '0', base: true },
    { y: at(font.descender), label: 'Descender', value: `${font.descender}u` },
  ];
  for (const g of guides) drawGuide(ctx, w, g);

  drawStats(ctx, w, h, result);
}

export function XHeightView({ fontData, result, canvasRef: externalRef }: Props) {
  const internalRef = useRef<HTMLCanvasElement>(null);
  const ref = externalRef ?? internalRef;
  const resizeCount = useCanvasResize(ref);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { w, h } = prepareCanvas(canvas, ctx);
    if (!result) {
      drawEmptyMessage(ctx, w, h, 'X-height analysis unavailable');
      return;
    }
    drawXHeight(ctx, w, h, fontData.font, result);
  }, [fontData, result, ref, resizeCount]);

  return <canvas ref={ref} className="h-full w-full rounded-lg" style={{ minHeight: 400 }} />;
}
