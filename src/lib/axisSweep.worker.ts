// Measures a variable font at samples across one axis. It sends one point for each message, then 'done'.
import { measureSample, sampleStops, type SweepPoint } from './axisSweep';
import { readAxes } from './fontAxes';
import type { AxisValues } from './fontInstance';
import * as opentype from './opentype';

export interface SweepRequest { bytes: ArrayBuffer; tag: string; axes: AxisValues }
export type SweepMessage = SweepPoint | 'done';

const send = (message: SweepMessage) => self.postMessage(message);

self.onmessage = (e: MessageEvent<SweepRequest>) => {
  const { bytes, tag, axes } = e.data;
  const font = opentype.parse(bytes);
  const axis = readAxes(font).find((a) => a.tag === tag);
  if (!axis) throw new Error(`The font has no axis ${tag}.`);
  for (const at of sampleStops(axis)) send(measureSample(font, tag, at, axes));
  send('done');
};
