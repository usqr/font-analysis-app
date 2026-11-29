import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFont, sweepFont, sweepProblems, sweepValues, type SweepPoint } from './axisSweep.ts';

test('sweepValues steps by 10 and always ends at the maximum', () => {
  assert.deepEqual(sweepValues(300, 335), [300, 310, 320, 330, 335]);
  assert.deepEqual(sweepValues(-10, 0), [-10, 0]);
  assert.deepEqual(sweepValues(0, 1), [0, 1]);
});

test('sweepProblems finds jumps, lost counters and a fill that goes down', () => {
  const p = (value: number, o: number | null, fill: number): SweepPoint => ({ value, o, O: 1.2, fill, xHeight: 500, oWidth: 400 });
  const problems = sweepProblems('wght', [p(100, 1.2, 0.3), p(110, 3, 0.31), p(120, null, 0.2)]);
  assert.equal(problems.length, 3, problems.join('\n'));
});

test('sweepProblems permits steady opsz steps but finds an opsz spike', () => {
  const p = (value: number, o: number): SweepPoint => ({ value, o, O: 2, fill: 0.3, xHeight: 500, oWidth: 400 });
  assert.deepEqual(sweepProblems('opsz', [p(10, 2), p(20, 4), p(30, 8), p(40, 16)]), []);
  const spike = sweepProblems('opsz', [p(10, 2), p(20, 8), p(30, 2.1)]);
  assert.equal(spike.length, 1, spike.join('\n'));
  assert.match(spike[0], /spike/);
});

test('Akshar (variable, overlapping contours): reliable measurements at each step of 10 on each axis', () => {
  const { problems, steps } = sweepFont(loadFont('test/fixtures/Akshar-VF.ttf'));
  assert.equal(steps, 41 + 11); // wght 300..700, CTRS 0..100
  assert.deepEqual(problems, []);
});
