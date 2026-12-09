import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CANVAS_COLORS, DASH, KEY_GAP, cssColor, drawKey, drawSample } from '../src/lib/analyzeCanvasStyle.ts';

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

function recordingCtx(calls: unknown[][]) {
  const set = (name: string) => (v: unknown) => calls.push([name, v]);
  const props = ['strokeStyle', 'fillStyle', 'lineWidth', 'textAlign'];
  const ctx: Record<string, unknown> = {
    setLineDash: (d: number[]) => calls.push(['setLineDash', d]),
    beginPath: () => calls.push(['beginPath']),
    moveTo: (x: number, y: number) => calls.push(['moveTo', x, y]),
    lineTo: (x: number, y: number) => calls.push(['lineTo', x, y]),
    arc: (x: number, y: number, r: number) => calls.push(['arc', x, y, r]),
    stroke: () => calls.push(['stroke']),
    fill: () => calls.push(['fill']),
    fillText: (t: string, x: number, y: number) => calls.push(['fillText', t, x, y]),
  };
  for (const p of props) Object.defineProperty(ctx, p, { set: set(p) });
  return ctx as unknown as CanvasRenderingContext2D;
}

test('drawSample draws the points, the series line, the key and the value', () => {
  const calls: unknown[][] = [];
  const sample = { outerPoint: { x: 0, y: -10 }, innerPoint: { x: 10, y: -10 } };
  drawSample(recordingCtx(calls), sample, { x: 100, y: 200, scale: 2 }, '#00f', DASH.thin, '5.0u');
  const arcs = calls.filter((c) => c[0] === 'arc');
  assert.deepEqual(arcs, [['arc', 100, 180, 3], ['arc', 120, 180, 3]]);
  assert.ok(calls.some((c) => c[0] === 'moveTo' && c[1] === 100 && c[2] === 180));
  assert.ok(calls.some((c) => c[0] === 'lineTo' && c[1] === 120 && c[2] === 180));
  const strokeAt = calls.findIndex((c) => c[0] === 'stroke');
  const firstArcAt = calls.findIndex((c) => c[0] === 'arc');
  assert.ok(strokeAt >= 0 && firstArcAt > strokeAt, 'the points are drawn after the line');
  // The label starts at the line middle + 10, the key 4px above the text.
  assert.ok(calls.some((c) => c[0] === 'moveTo' && c[1] === 120 && c[2] === 170));
  assert.deepEqual(calls.at(-1), ['fillText', '5.0u', 120 + KEY_GAP, 174]);
  assert.deepEqual(calls.filter((c) => c[0] === 'strokeStyle'), [['strokeStyle', '#00f'], ['strokeStyle', '#00f']]);
});

test('CANVAS_COLORS.baseline reads the --accent token in a document', () => {
  const g = globalThis as Record<string, unknown>;
  const saved = { document: g.document, getComputedStyle: g.getComputedStyle };
  g.document = {
    createElement: () => ({ setAttribute() {}, style: {} as Record<string, string> }),
    documentElement: { appendChild() {} },
  };
  g.getComputedStyle = (el: { style: { color: string } }) => ({ color: el.style.color });
  try {
    assert.equal(CANVAS_COLORS.baseline, 'var(--accent)');
    assert.equal(CANVAS_COLORS.thick, 'var(--series-1)');
  } finally {
    g.document = saved.document;
    g.getComputedStyle = saved.getComputedStyle;
  }
});
