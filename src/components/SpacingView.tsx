import { useEffect, useRef } from 'react';
import type { FontData, SpacingResult } from '../types';
import { drawGlyph, drawTextPath } from '../lib/pathUtils';
import { useCanvasResize } from '../lib/useCanvasResize';
import {
  CANVAS_COLORS as C,
  DASH,
  MONO_FONT,
  UI_FONT,
  drawEmptyMessage,
  prepareCanvas,
} from '../lib/analyzeCanvasStyle';

interface Props {
  fontData: FontData;
  result: SpacingResult | null;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

export function SpacingView({ fontData, result, canvasRef: externalRef }: Props) {
  const internalRef = useRef<HTMLCanvasElement>(null);
  const ref = externalRef ?? internalRef;
  const resizeCount = useCanvasResize(ref);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h } = prepareCanvas(canvas, ctx);

    if (!result) {
      drawEmptyMessage(ctx, w, h, 'Spacing analysis unavailable');
      return;
    }

    const { font } = fontData;
    const padding = 40;
    const testString = result.testString;

    const availableW = w - padding * 2;
    const fontSize = Math.min(48, (availableW / result.totalAdvanceWidth) * font.unitsPerEm * 0.9);
    const scale = fontSize / font.unitsPerEm;

    const stringWidth = result.totalAdvanceWidth * scale;
    const startX = (w - stringWidth) / 2;
    const baselineY = h * 0.4;

    drawTextPath(ctx, font, testString, startX, baselineY, fontSize);

    let cursorX = startX;
    for (const char of testString) {
      const charGlyph = font.charToGlyph(char);
      if (!charGlyph) continue;
      const charAdvance = (charGlyph.advanceWidth ?? 0) * scale;

      ctx.strokeStyle = C.guide;
      ctx.lineWidth = 1;
      ctx.setLineDash(DASH.box);
      ctx.beginPath();
      ctx.moveTo(cursorX, baselineY - 40);
      ctx.lineTo(cursorX, baselineY + 10);
      ctx.stroke();
      ctx.setLineDash([]);

      cursorX += charAdvance;
    }

    ctx.strokeStyle = C.guide;
    ctx.lineWidth = 1;
    ctx.setLineDash(DASH.box);
    ctx.beginPath();
    ctx.moveTo(cursorX, baselineY - 40);
    ctx.lineTo(cursorX, baselineY + 10);
    ctx.stroke();
    ctx.setLineDash([]);

    const bracketY = baselineY + 30;
    ctx.strokeStyle = C.thick;
    ctx.lineWidth = 1.5;
    ctx.setLineDash(DASH.thick);
    ctx.beginPath();
    ctx.moveTo(startX, bracketY);
    ctx.lineTo(startX + stringWidth, bracketY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(startX, bracketY - 5);
    ctx.lineTo(startX, bracketY + 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(startX + stringWidth, bracketY - 5);
    ctx.lineTo(startX + stringWidth, bracketY + 5);
    ctx.stroke();

    ctx.fillStyle = C.text;
    ctx.font = `11px ${MONO_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `Total: ${result.totalAdvanceWidth.toFixed(0)}u`,
      w / 2,
      bracketY + 18,
    );

    const mWidth = result.mAdvanceWidth * scale;
    const mY = h * 0.7;

    const mGlyph = font.charToGlyph('M');
    if (mGlyph) {
      const mDrawX = w / 2 - mWidth / 2;
      drawGlyph(ctx, mGlyph, mDrawX, mY, fontSize);

      ctx.strokeStyle = C.thin;
      ctx.lineWidth = 1.5;
      const mBracketY = mY + 15;
      ctx.setLineDash(DASH.thin);
      ctx.beginPath();
      ctx.moveTo(mDrawX, mBracketY);
      ctx.lineTo(mDrawX + mWidth, mBracketY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(mDrawX, mBracketY - 5);
      ctx.lineTo(mDrawX, mBracketY + 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mDrawX + mWidth, mBracketY - 5);
      ctx.lineTo(mDrawX + mWidth, mBracketY + 5);
      ctx.stroke();

      ctx.fillStyle = C.text;
      ctx.font = `11px ${MONO_FONT}`;
      ctx.fillText(`M width: ${result.mAdvanceWidth.toFixed(0)}u`, w / 2, mBracketY + 18);
    }

    ctx.fillStyle = C.text;
    ctx.font = `600 14px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `String / M ratio: ${result.ratio.toFixed(2)}`,
      w / 2,
      h - 40,
    );

    ctx.fillStyle = C.label;
    ctx.font = `11px ${MONO_FONT}`;
    ctx.fillText(
      `Avg char width: ${result.avgCharWidth.toFixed(0)}u  ·  ${result.charCount} characters`,
      w / 2,
      h - 20,
    );
  }, [fontData, result, ref, resizeCount]);

  return (
    <canvas
      ref={ref}
      className="h-full w-full rounded-lg"
      style={{ minHeight: 400 }}
    />
  );
}
