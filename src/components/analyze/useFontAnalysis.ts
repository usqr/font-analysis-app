import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Font } from 'opentype.js';
import type { AnalysisTab, FontData, FullAnalysis } from '../../types';
import { measureContrast, measureWeight, measureXHeight } from '../../lib/glyphMeasures';
import { analyzeProportions } from '../../analysis/proportions';
import { analyzeSpacing } from '../../analysis/spacing';
import { extractOTFFeatures } from '../../lib/otfFeatures';
import { extractRawMetadata } from '../../lib/rawMetadata';
import { axisValuesKey, canonicalAxes, fontAt, parseAxisValuesKey, type AxisValues } from '../../lib/fontInstance';

type Cache = Partial<FullAnalysis>;

/** For each tab: does the cache have its results, and how to compute them. The glyph tab has no analysis. */
const TAB_ANALYSIS: Partial<Record<AnalysisTab, { done: (c: Cache) => boolean; run: (font: Font) => Cache }>> = {
  contrast: {
    done: (c) => c.contrastLower !== undefined,
    run: (f) => ({ contrastLower: measureContrast(f, 'o'), contrastUpper: measureContrast(f, 'O') }),
  },
  xheight: { done: (c) => c.xHeight !== undefined, run: (f) => ({ xHeight: measureXHeight(f) }) },
  proportions: { done: (c) => c.proportions !== undefined, run: (f) => ({ proportions: analyzeProportions(f) }) },
  weight: { done: (c) => c.weight !== undefined, run: (f) => ({ weight: measureWeight(f) }) },
  spacing: { done: (c) => c.spacing !== undefined, run: (f) => ({ spacing: analyzeSpacing(f) }) },
};

/** The wait before a computation for new axis values starts, so that a slider drag computes once. */
export const AXIS_DEBOUNCE_MS = 80;
/** The number of axis-value sets that keep their results. */
const MAX_INSTANCES = 30;

const toFull = (c: Cache): FullAnalysis => ({
  contrastLower: c.contrastLower ?? null,
  contrastUpper: c.contrastUpper ?? null,
  xHeight: c.xHeight ?? null,
  proportions: c.proportions ?? null,
  weight: c.weight ?? null,
  spacing: c.spacing ?? null,
});

/** One instance of the font (the axis values in `key`) and its results. */
interface Instance { key: string; font: Font; cache: Cache }

/** What the view shows: the results and the font instance that they come from. */
interface Shown { cache: Cache; font: Font; key: string }

/** The e2e specs read these values. `__FA_AXES__` is the axis key of the shown analysis. */
function exposeForTests(shown: Shown) {
  const w = window as unknown as Record<string, unknown>;
  w.__FA_ANALYSIS__ = toFull(shown.cache);
  w.__FA_AXES__ = shown.key;
  w.__FA_FONT_DATA__ = {
    unitsPerEm: shown.font.unitsPerEm,
    oBBox: shown.font.charToGlyph('o')?.getBoundingBox(),
    OBBox: shown.font.charToGlyph('O')?.getBoundingBox(),
  };
}

/** The instances of the loaded font, by axis key. The oldest one goes when there are too many. */
function useInstances() {
  const instances = useRef(new Map<string, Instance>());
  const get = useCallback((font: Font, key: string): Instance => {
    let inst = instances.current.get(key);
    if (!inst) {
      inst = { key, font: fontAt(font, parseAxisValuesKey(key)), cache: {} };
      instances.current.set(key, inst);
      const oldest = instances.current.keys().next().value;
      if (instances.current.size > MAX_INSTANCES && oldest !== undefined && oldest !== '') instances.current.delete(oldest);
    }
    return inst;
  }, []);
  /** Starts again for `font`. A stored analysis from the library is for the default instance. */
  const clear = useCallback((font?: Font, stored?: FullAnalysis) => {
    instances.current.clear();
    if (font && stored) instances.current.set('', { key: '', font, cache: { ...stored } });
  }, []);
  // A stable object: `load` depends on it, and the library loader runs again when `load` changes.
  return useMemo(() => ({ get, clear }), [get, clear]);
}

/**
 * The loaded font, its axis values, and the analysis of the font at those
 * values. Each tab computes its analysis the first time that it shows for a
 * set of axis values. The results stay until a different font loads.
 */
export function useFontAnalysis(activeTab: AnalysisTab) {
  const [fontData, setFontData] = useState<FontData | null>(null);
  const [axisValues, setAxisValues] = useState<AxisValues>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const shownRef = useRef<Shown | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const instances = useInstances();
  const key = fontData ? axisValuesKey(fontData.font, axisValues) : '';

  useEffect(() => {
    const job = TAB_ANALYSIS[activeTab];
    if (!fontData || !job) return;
    const inst = instances.get(fontData.font, key);
    const show = () => {
      const next = { cache: { ...inst.cache }, font: inst.font, key };
      exposeForTests(next);
      shownRef.current = next;
      setShown(next);
    };
    if (job.done(inst.cache)) { show(); return; }
    // A new tab shows a spinner. New axis values keep the old drawing until the new results are ready.
    const tabIsNew = !shownRef.current || !job.done(shownRef.current.cache);
    if (tabIsNew) setAnalyzing(true);
    const timer = setTimeout(() => {
      Object.assign(inst.cache, job.run(inst.font));
      show();
      setAnalyzing(false);
    }, tabIsNew ? 0 : AXIS_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      setAnalyzing(false);
    };
  }, [activeTab, fontData, key, instances]);

  /** Shows `data` at `axes`, or at its defaults. A stored analysis from the library replaces the computation of the defaults. */
  const start = useCallback((data: FontData | null, stored?: FullAnalysis, axes?: AxisValues) => {
    instances.clear(data?.font, stored);
    shownRef.current = null;
    setShown(null);
    setAxisValues((data && axes && canonicalAxes(data.font, axes)) ?? {});
    setFontData(data);
  }, [instances]);
  const load = useCallback((data: FontData, stored?: FullAnalysis, axes?: AxisValues) => start(data, stored, axes), [start]);
  const reset = useCallback(() => start(null), [start]);

  const setAxisValue = useCallback((tag: string, value: number) => setAxisValues((v) => ({ ...v, [tag]: value })), []);
  const resetAxes = useCallback(() => setAxisValues({}), []);

  const features = useMemo(() => (fontData ? extractOTFFeatures(fontData.font) : []), [fontData]);
  const rawMeta = useMemo(() => (fontData ? extractRawMetadata(fontData.font) : []), [fontData]);

  // A tab without an analysis does not measure new axis values, so the shown results can be for old ones.
  const stale = !TAB_ANALYSIS[activeTab] && shown?.key !== key;
  const analysis = useMemo(() => (shown ? toFull(shown.cache) : null), [shown]);

  return {
    fontData, analysis, shownFont: shown?.font ?? null, analyzing, stale, features, rawMeta,
    axisValues, setAxisValue, setAxisValues, resetAxes, load, reset,
  };
}
