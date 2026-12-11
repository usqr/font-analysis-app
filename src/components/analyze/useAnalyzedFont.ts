import { useCallback } from 'react';
import type { AnalysisTab, FontData, FullAnalysis } from '../../types';
import { useAxesUrl, useUrlAxes } from './useAxesUrl';
import { useFontAnalysis } from './useFontAnalysis';
import { useLibraryFont } from './useLibraryFont';

/** The font of the Analyze view and its analysis. The URL holds the axis values of a library font. */
export function useAnalyzedFont(fontId: string | undefined, reloadTick: number, activeTab: AnalysisTab) {
  const state = useFontAnalysis(activeTab);
  const { load, fontData, axisValues, setAxisValues } = state;
  const urlAxes = useUrlAxes();
  const openFont = useCallback((data: FontData, stored?: FullAnalysis) => load(data, stored, urlAxes()), [load, urlAxes]);
  const { loading, lib, error } = useLibraryFont(fontId, reloadTick, openFont);
  // Only a loaded library font has URL state. After a failed load, `fontData` and `lib` are still the font before it.
  const urlFont = !loading && !error && fontId && lib?.meta.id === fontId ? fontData?.font ?? null : null;
  useAxesUrl(urlFont, axisValues, setAxisValues);
  return { ...state, loading, lib, error };
}
