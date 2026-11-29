// Shared code for the axis sweep tests (test/variableSweep.test.ts, test-variable/).
import fs from 'node:fs';
import type { Font } from 'opentype.js';
import { parse } from '../src/lib/opentype.ts';
import { readAxes } from '../src/lib/fontAxes.ts';
import { fontAt } from '../src/lib/fontInstance.ts';
import { measureContrast, measureFillRatio, measureXHeight } from '../src/lib/glyphMeasures.ts';

export const SWEEP_STEP = 10;
/** The largest permitted change of a contrast ratio from one step to the next (factor). */
export const MAX_CONTRAST_JUMP = 1.5;
/**
 * On these axes the design itself changes the contrast fast (hairlines get
 * thinner along opsz). A sweep flags only spikes there, not steps.
 */
const SPIKE_ONLY_AXES = new Set(['opsz']);

const jump = (a: number, b: number) => Math.max(a / b, b / a) > MAX_CONTRAST_JUMP;

/** True if the ratio at i jumps away from the two neighbors in the same direction. */
function isSpike(ratios: (number | null)[], i: number): boolean {
  const [a, r, b] = [ratios[i - 1], ratios[i], ratios[i + 1]];
  if (!a || !r || !b) return false;
  return jump(a, r) && jump(r, b) && (r - a) * (r - b) > 0;
}

export function loadFont(path: string): Font {
  const b = fs.readFileSync(path);
  return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

/** min, min + 10, ..., and max. */
export function sweepValues(min: number, max: number, step = SWEEP_STEP): number[] {
  const values: number[] = [];
  for (let v = min; v < max; v += step) values.push(v);
  values.push(max);
  return values;
}

export interface SweepPoint { value: number; o: number | null; O: number | null; fill: number | null; xHeight: number | null; oWidth: number }

export function measureAt(font: Font, tag: string, value: number): SweepPoint {
  const inst = fontAt(font, { [tag]: value });
  const bb = inst.charToGlyph('o').getBoundingBox();
  return {
    value,
    o: measureContrast(inst, 'o')?.contrastRatio ?? null,
    O: measureContrast(inst, 'O')?.contrastRatio ?? null,
    fill: measureFillRatio(inst),
    xHeight: measureXHeight(inst)?.xHeight ?? null,
    oWidth: bb.x2 - bb.x1,
  };
}

/** The problems in one axis sweep. An empty list means that the measurements are reliable. */
export function sweepProblems(tag: string, points: SweepPoint[]): string[] {
  const problems: string[] = [];
  for (const [i, p] of points.entries()) {
    for (const k of ['o', 'O'] as const) {
      const r = p[k];
      if (r !== null && !(r >= 1)) problems.push(`${tag}=${p.value}: "${k}" ratio ${r}`);
      const prev = points[i - 1]?.[k];
      if (i > 0 && (prev === null) !== (r === null)) problems.push(`${tag}=${p.value}: "${k}" counter found at one step only`);
      const ratios = points.map((q) => q[k]);
      if (isSpike(ratios, i)) problems.push(`${tag}=${p.value}: "${k}" ratio spike ${prev} → ${r} → ${ratios[i + 1]}`);
      if (!SPIKE_ONLY_AXES.has(tag) && r && prev && jump(r, prev)) problems.push(`${tag}=${p.value}: "${k}" ratio jumps ${prev.toFixed(2)} → ${r.toFixed(2)}`);
    }
    if (p.fill === null || p.xHeight === null) problems.push(`${tag}=${p.value}: no fill or x-height`);
  }
  const monotonic = (get: (p: SweepPoint) => number, tolerance: number, what: string) => {
    for (let i = 1; i < points.length; i++) {
      if (get(points[i]) < get(points[i - 1]) - tolerance) problems.push(`${tag}=${points[i].value}: ${what} goes down`);
    }
  };
  if (tag === 'wght') monotonic((p) => p.fill ?? 0, 0.01, 'the fill');
  if (tag === 'wdth') monotonic((p) => p.oWidth, 1, 'the "o" width');
  return problems;
}

/** Sweeps each axis of the font. Returns the problems of all axes. */
export function sweepFont(font: Font): { problems: string[]; steps: number } {
  const problems: string[] = [];
  let steps = 0;
  for (const a of readAxes(font)) {
    const points = sweepValues(a.minValue, a.maxValue).map((v) => measureAt(font, a.tag, v));
    steps += points.length;
    problems.push(...sweepProblems(a.tag, points));
  }
  return { problems, steps };
}
