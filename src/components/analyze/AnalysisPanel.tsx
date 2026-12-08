import type { ReactNode, RefObject } from 'react';
import type { AnalysisTab, FontData, FullAnalysis } from '../../types';
import { allAxisValues, variationSettings, type AxisValues } from '../../lib/fontInstance';
import { contrastNote } from '../../lib/unreliableContrast';
import { ContrastView } from '../ContrastView';
import { XHeightView } from '../XHeightView';
import { ProportionsView } from '../ProportionsView';
import { WeightView } from '../WeightView';
import { SpacingView } from '../SpacingView';
import { AxesView } from './AxesView';
import { GlyphsView } from '../GlyphsView';

interface PanelProps {
  tab: AnalysisTab;
  fontData: FontData;
  fontId?: string;
  analysis: FullAnalysis | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** The glyph view shows these axis values with CSS, and the Axes view marks them. The other views get a `fontData.font` at these values. */
  axisValues: AxisValues;
}

/** The view of one Analyze tab. */
function AnalysisPanel({ tab, fontData, fontId, analysis, canvasRef, axisValues }: PanelProps) {
  switch (tab) {
    case 'contrast':
      return <ContrastView fontData={fontData} contrastLower={analysis?.contrastLower ?? null} contrastUpper={analysis?.contrastUpper ?? null} xHeight={analysis?.xHeight} canvasRef={canvasRef} note={contrastNote(fontData.familyName)} />;
    case 'xheight':
      return <XHeightView fontData={fontData} result={analysis?.xHeight ?? null} canvasRef={canvasRef} />;
    case 'proportions':
      return <ProportionsView fontData={fontData} result={analysis?.proportions ?? null} canvasRef={canvasRef} />;
    case 'weight':
      return <WeightView fontData={fontData} result={analysis?.weight ?? null} canvasRef={canvasRef} />;
    case 'spacing':
      return <SpacingView fontData={fontData} result={analysis?.spacing ?? null} canvasRef={canvasRef} />;
    case 'axes':
      return <AxesView fontData={fontData} axisValues={axisValues} />;
    case 'glyphs':
      return fontId ? <GlyphsView fontData={fontData} fontId={fontId} variation={variationSettings(allAxisValues(fontData.font, axisValues))} /> : null;
  }
}

/**
 * The tab panel, with `side` next to it. The glyph tab has no side panel, so
 * it shows `axisBar` (the axis sliders) above the glyphs.
 */
export function AnalysisArea({ analyzing, side, axisBar, ...panel }: PanelProps & { analyzing: boolean; side: ReactNode; axisBar: ReactNode }) {
  const glyphs = panel.tab === 'glyphs';
  return (
    <div className={`analysis${glyphs ? ' no-side' : ''}`}>
      <div className={`stage${glyphs ? ' is-flush' : ''}`}>
        {glyphs && axisBar}
        <div className="panel" role="tabpanel" id={`panel-${panel.tab}`} aria-labelledby={`tab-${panel.tab}`}>
          <div className="canvas">
            {analyzing
              ? <div className="loading-state"><span className="spinner" aria-hidden="true" />Analyzing font…</div>
              : <AnalysisPanel {...panel} />}
          </div>
        </div>
      </div>
      {!glyphs && side}
    </div>
  );
}
