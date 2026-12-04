import { useMemo, useState } from 'react';
import type { AnalysisTab } from '../../types';
import { readAxes } from '../../lib/fontAxes';
import type { TabDef } from './SubTabs';
import { useAnalyzedFont } from './useAnalyzedFont';

const TABS: TabDef[] = [
  { id: 'contrast', label: 'Contrast' },
  { id: 'xheight', label: 'X-Height' },
  { id: 'proportions', label: 'Proportions' },
  { id: 'weight', label: 'Weight' },
  { id: 'spacing', label: 'Spacing' },
  { id: 'axes', label: 'Axes' },
  { id: 'glyphs', label: 'Glyphs' },
];

/** An uploaded font has no library id, so it has no glyph view. A static font has no Axes view. */
function tabsOf(fontId: string | undefined, variable: boolean): TabDef[] {
  return TABS.filter((t) => (t.id !== 'glyphs' || fontId) && (t.id !== 'axes' || variable));
}

/** The analyzed font, its axes, and the tab that shows. */
export function useAnalysisTab(fontId: string | undefined, reloadTick: number) {
  const [activeTab, setActiveTab] = useState<AnalysisTab>('contrast');
  const state = useAnalyzedFont(fontId, reloadTick, activeTab);
  const { fontData } = state;
  const axes = useMemo(() => (fontData ? readAxes(fontData.font) : []), [fontData]);
  const tabs = useMemo(() => tabsOf(fontId, axes.length > 0), [fontId, axes]);
  // A static font can load while the Axes tab is open. React renders again before it shows this state.
  if (fontData && activeTab === 'axes' && !axes.length) setActiveTab('contrast');
  return { ...state, activeTab, setActiveTab, tabs, axes };
}
