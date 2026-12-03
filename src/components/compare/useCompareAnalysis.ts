import { useEffect, useReducer } from 'react';
import type { Font } from 'opentype.js';
import { measureValues, type SweepPoint } from '../../lib/axisSweep';
import { AXIS_DEBOUNCE_MS } from '../analyze/useFontAnalysis';
import type { ComparedFont } from './types';

type Values = SweepPoint['values'];

/** The measurements of each version that was shown, by entry key. */
const cache = new Map<string, Values>();
const NO_VALUES: Values = { contrast: null, weight: null, xHeight: null, width: null, spacing: null };

/** A font that the code cannot measure has no values, and the other fonts still get theirs. */
function safeValues(font: Font): Values {
  try {
    return measureValues(font);
  } catch (e) {
    console.error('The measurement of a compared font failed.', e);
    return NO_VALUES;
  }
}

/**
 * The measurements of the fonts. Null until a font is measured: after the paint, one font for each task.
 * The wait makes sure that a slider drag does not measure.
 */
export function useCompareAnalysis(fonts: ComparedFont[]): (Values | null)[] {
  const [, update] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measureNext = () => {
      const next = fonts.find((f) => !cache.has(f.key));
      if (!next) return;
      cache.set(next.key, safeValues(next.font));
      update();
      timer = setTimeout(measureNext);
    };
    let frame = 0;
    // A task that starts in a frame runs after the paint of that frame.
    timer = setTimeout(() => {
      frame = requestAnimationFrame(() => { timer = setTimeout(measureNext); });
    }, AXIS_DEBOUNCE_MS);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [fonts]);

  return fonts.map((f) => cache.get(f.key) ?? null);
}
