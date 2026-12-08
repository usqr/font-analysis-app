import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CANVAS_COLORS, cssColor } from '../src/lib/analyzeCanvasStyle.ts';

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
