import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CANVAS_COLORS, DASH, cssColor, drawKey } from '../src/lib/analyzeCanvasStyle.ts';

// Node has no DOM, so these tests cover the server-side fallback.

test('cssColor gives the default fallback without a document', () => {
  assert.equal(cssColor('var(--text)'), '#808080');
});

test('cssColor gives the fallback that the caller supplies', () => {
  assert.equal(cssColor('var(--text)', '#123456'), '#123456');
});

test('CANVAS_COLORS reads the fallback without a document', () => {
  assert.equal(CANVAS_COLORS.bg, '#808080');
});

test('CANVAS_COLORS.baseline reads the fallback without a document', () => {
  assert.equal(CANVAS_COLORS.baseline, '#808080');
});

test('DASH gives each series and guide its brand pattern', () => {
  assert.deepEqual(DASH, { thick: [], thin: [10, 3, 2, 3], guide: [6, 4], box: [1, 3] });
});

test('drawKey draws a 16 x 2 line with the dash and then clears the dash', () => {
  const calls: unknown[][] = [];
  const ctx = {
    set strokeStyle(v: string) { calls.push(['strokeStyle', v]); },
    set lineWidth(v: number) { calls.push(['lineWidth', v]); },
    setLineDash: (d: number[]) => calls.push(['setLineDash', d]),
    beginPath: () => calls.push(['beginPath']),
    moveTo: (x: number, y: number) => calls.push(['moveTo', x, y]),
    lineTo: (x: number, y: number) => calls.push(['lineTo', x, y]),
    stroke: () => calls.push(['stroke']),
  } as unknown as CanvasRenderingContext2D;
  drawKey(ctx, 4, 8, '#ff0000', DASH.thin);
  assert.deepEqual(calls, [
    ['strokeStyle', '#ff0000'],
    ['lineWidth', 2],
    ['setLineDash', [10, 3, 2, 3]],
    ['beginPath'],
    ['moveTo', 4, 8],
    ['lineTo', 20, 8],
    ['stroke'],
    ['setLineDash', []],
  ]);
});
