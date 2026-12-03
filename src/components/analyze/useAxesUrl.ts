import { useCallback, useEffect, useRef } from 'react';
import type { Font } from 'opentype.js';
import { useSearchParams } from 'react-router-dom';
import { axesParam, axisValuesKey, canonicalAxes, parseAxesParam, type AxisValues } from '../../lib/fontInstance';
import { AXIS_DEBOUNCE_MS } from './useFontAnalysis';

/** The value of the `axes` parameter: "" when all axes are at their defaults. */
function paramOf(font: Font, values: AxisValues): string {
  return axisValuesKey(font, values) ? axesParam(canonicalAxes(font, values) ?? {}) : '';
}

/** The axis values in the URL of the page, for the font loader. Undefined when the URL has none. */
export function useUrlAxes() {
  const [params] = useSearchParams();
  const param = params.get('axes');
  // A ref, because a URL change must not load the font again.
  const ref = useRef(param);
  useEffect(() => { ref.current = param; }, [param]);
  return useCallback(() => (ref.current ? parseAxesParam(ref.current) : undefined), []);
}

/**
 * Keeps the `axes` parameter of the URL equal to the axis values of `font`.
 * A null `font` (not loaded, or not the font of the URL) changes nothing.
 * If the parameter changes from outside (a link to the same font), `onAxes` gets the new values.
 */
export function useAxesUrl(font: Font | null, values: AxisValues, onAxes: (axes: AxisValues) => void) {
  const [params, setParams] = useSearchParams();
  const param = params.get('axes') ?? '';
  const own = font ? paramOf(font, values) : param;
  const seen = useRef(param);
  // The value of the last write. It stops only the next change of the parameter from looking external:
  // Back to an entry that the app wrote must give its values.
  const written = useRef<string | null>(null);

  useEffect(() => {
    const changed = param !== seen.current;
    const external = changed && param !== written.current;
    if (changed) written.current = null;
    seen.current = param;
    if (!font || own === param) return;
    if (external) { onAxes(canonicalAxes(font, parseAxesParam(param)) ?? {}); return; }
    const href = window.location.href;
    const timer = setTimeout(() => {
      // A navigation that React did not show yet must not be undone.
      if (window.location.href !== href) return;
      written.current = own;
      setParams((p) => {
        const next = new URLSearchParams(p);
        if (own) next.set('axes', own); else next.delete('axes');
        return next;
      }, { replace: true });
    }, AXIS_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [font, own, param, onAxes, setParams]);
}
