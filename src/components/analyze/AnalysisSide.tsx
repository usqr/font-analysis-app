import type { ReactNode } from 'react';
import type { FontData } from '../../types';
import type { NamedInstance } from '../../lib/fontAxes';
import { allAxisValues } from '../../lib/fontInstance';
import { signedInt } from '../../lib/format';
import { OTF_FEATURE_NAMES } from '../../lib/otfFeatures';
import type { RawMetaSection } from '../../lib/rawMetadata';
import type { Stat } from '../../lib/summaryStats';
import { AxisControls, type AxisState } from '../axes/AxisControls';
import { GlyphsVaryNote } from '../axes/GlyphsVaryNote';
import type { PreviewState } from '../axes/usePreviewText';
import { FontPreview } from './FontPreview';

function Section({ id, title, count, children }: { id: string; title: string; count?: string; children: ReactNode }) {
  return (
    <section className="side-sec" aria-labelledby={id}>
      <div className="sec-head">
        <h2 className="sec-title" id={id}>{title}</h2>
        {count && <span className="sec-count">{count}</span>}
      </div>
      {children}
    </section>
  );
}

export function AnalysisSide({ stats, fontData, filePath, axes, instances, preview, fontId, features, rawMeta }: {
  /** Null: the tab has no results section. */
  stats: Stat[] | null;
  fontData: FontData;
  filePath?: string;
  axes: AxisState;
  instances: NamedInstance[];
  preview: PreviewState;
  /** The library id. An uploaded font has none, so it has no preview text. */
  fontId?: string;
  features: string[];
  rawMeta: RawMetaSection[];
}) {
  const info: [string, string, boolean][] = [
    ['Family', fontData.familyName, false],
    ['Style', fontData.styleName, false],
    ['UPM', String(fontData.unitsPerEm), true],
    ['Ascender', signedInt(fontData.ascender), true],
    ['Descender', signedInt(fontData.descender), true],
    ['Glyphs', String(fontData.glyphCount), true],
  ];
  if (filePath) info.push(['File', filePath, false]);

  return (
    <aside className="side" aria-label="Analysis details">
      {stats && (
        <Section id="h-results" title="Results">
          {stats.length
            ? <dl className="kv">{stats.map((s) => <Kv key={s.label} label={s.label} value={s.value} num />)}</dl>
            : <p className="sec-empty">No data available</p>}
        </Section>
      )}
      <Section id="h-info" title="Font info">
        <dl className="kv">{info.map(([l, v, num]) => <Kv key={l} label={l} value={v} num={num} />)}</dl>
      </Section>
      {axes.list.length > 0 && (
        <Section id="h-axes" title="Variable axes" count={`${axes.list.length} ${axes.list.length === 1 ? 'axis' : 'axes'}`}>
          <AxisControls axes={axes} instances={instances} />
          <GlyphsVaryNote font={fontData.font} />
          {fontId && <FontPreview key={fontId} fontId={fontId} values={allAxisValues(fontData.font, axes.values)} preview={preview} />}
        </Section>
      )}
      {features.length > 0 && (
        <Section id="h-feat" title="OpenType features" count={`${features.length} ${features.length === 1 ? 'feature' : 'features'}`}>
          <ul className="feats">{features.map((t) => <li key={t} title={OTF_FEATURE_NAMES[t] ?? t}>{t}</li>)}</ul>
        </Section>
      )}
      {rawMeta.length > 0 && (
        <section className="side-sec">
          <details className="details">
            <summary className="sec-title">Raw metadata</summary>
            {rawMeta.map((sec) => (
              <div key={sec.title}>
                <h3 className="raw-title">{sec.title}</h3>
                <dl className="kv kv-raw">{sec.entries.map((e) => <Kv key={e.label} label={e.label} value={e.value} />)}</dl>
              </div>
            ))}
          </details>
        </section>
      )}
    </aside>
  );
}

function Kv({ label, value, num }: { label: string; value: string; num?: boolean }) {
  return <><dt>{label}</dt><dd className={num ? 'num-v' : undefined}>{value}</dd></>;
}
