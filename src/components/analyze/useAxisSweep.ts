import { useEffect, useState } from 'react';
import type { FontData } from '../../types';
import type { SweepPoint } from '../../lib/axisSweep';
import type { SweepMessage, SweepRequest } from '../../lib/axisSweep.worker';
import { axisValuesKey, parseAxisValuesKey, type AxisValues } from '../../lib/fontInstance';
import { AXIS_DEBOUNCE_MS } from './useFontAnalysis';

interface Sweep { points: SweepPoint[]; busy: boolean; error: string | null }
/** The results and the request that they come from. */
interface Result extends Sweep { bytes: ArrayBuffer; tag: string; key: string }

const START: Sweep = { points: [], busy: true, error: null };
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
const NO_BYTES: Sweep = { points: [], busy: false, error: 'The font file is not available.' };

/** Runs one sweep in a worker. The return value ends it. After an error, the ready points stay. */
function runSweep(request: SweepRequest, onChange: (sweep: Sweep) => void): () => void {
  const worker = new Worker(new URL('../../lib/axisSweep.worker.ts', import.meta.url), { type: 'module' });
  const points: SweepPoint[] = [];
  const listeners = new AbortController();
  const stop = () => {
    listeners.abort();
    worker.terminate();
  };
  const on = { signal: listeners.signal };
  worker.addEventListener('message', ({ data }: MessageEvent<SweepMessage>) => {
    if (data !== 'done') points.push(data);
    onChange({ points: [...points], busy: data !== 'done', error: null });
    if (data === 'done') stop();
  }, on);
  const fail = (error: string) => {
    onChange({ points: [...points], busy: false, error });
    stop();
  };
  worker.addEventListener('error', (e) => fail(e.message ?? ''), on);
  worker.addEventListener('messageerror', () => fail('A result was not readable.'), on);
  // Without a transfer list, the worker gets a copy of the bytes.
  worker.postMessage(request);
  return stop;
}

/**
 * The measurements of the font across the axis `tag`. The other axes are at their values in `axes`.
 * The value of the swept axis is not a part of the request, so its change does not start a new sweep.
 */
export function useAxisSweep(fontData: FontData, tag: string, axes: AxisValues): Sweep {
  const [result, setResult] = useState<Result | null>(null);
  const { font, bytes } = fontData;
  const others = { ...axes };
  delete others[tag];
  const key = axisValuesKey(font, others);

  useEffect(() => {
    if (!bytes) return;
    let stop: (() => void) | undefined;
    const timer = setTimeout(() => {
      const show = (sweep: Sweep) => setResult({ ...sweep, bytes, tag, key });
      try {
        stop = runSweep({ bytes, tag, axes: parseAxisValuesKey(key) }, show);
      } catch (e) {
        show({ points: [], busy: false, error: messageOf(e) });
      }
    }, AXIS_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      stop?.();
      // A return to this request starts a new sweep, so its old results must not show as ready.
      setResult(null);
    };
  }, [bytes, tag, key]);

  if (!bytes) return NO_BYTES;
  // The results of a different request must not show.
  const current = result?.bytes === bytes && result.tag === tag && result.key === key;
  return current ? result : START;
}
