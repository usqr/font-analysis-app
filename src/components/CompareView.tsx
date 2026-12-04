import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { COMPARE_MAX } from '../lib/compareEntries';
import { CompareStage } from './compare/CompareStage';
import { ComparePanel, type CompareSettings } from './compare/ComparePanel';
import { Dot } from './compare/Dot';
import { loadedFont, versionOf, type LoadResults } from './compare/parsedFonts';
import { StackedStage } from './compare/StackedStage';
import type { ComparedFont } from './compare/types';
import { useCompareRefs, type CompareRow } from './compare/useCompareRefs';
import { Icon } from './ui/Icon';

/** Width of an element, kept up to date with a ResizeObserver. */
function useWidth(ref: RefObject<HTMLElement | null>): number {
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/** A message for the fonts that did not load, or null when all loaded. */
function loadError(rows: CompareRow[], results: LoadResults): string | null {
  const failed = rows.map((r) => results.get(r.ref.fontId)).filter((r) => r?.status === 'rejected');
  if (failed.length === 0) return null;
  const reason = failed[0]!.reason as unknown;
  const msg = reason instanceof Error ? reason.message : String(reason);
  return `${failed.length} of ${rows.length} ${rows.length === 1 ? 'font' : 'fonts'} did not load: ${msg}`;
}

/** The fonts that loaded. The color comes from the position of the row, so a font that does not load keeps the other colors. */
function loadedFonts(rows: CompareRow[], results: LoadResults): ComparedFont[] {
  return rows.flatMap(({ id, ref }, i) => {
    const file = loadedFont(results, ref.fontId);
    return file ? [{ ...versionOf(ref, file), id, color: `var(--font-${i + 1})` }] : [];
  });
}

function EmptyState() {
  return (
    <main className="empty-state">
      <Icon name="compareEmpty" className="empty-ico" strokeWidth={1.2} />
      <h2>No fonts selected for comparison</h2>
      <p>Go to the Library and select 2–{COMPARE_MAX} styles.</p>
      <div className="empty-actions"><Link className="btn btn-primary" to="/">Open Library</Link></div>
    </main>
  );
}

function Canvas({ fonts, settings }: { fonts: ComparedFont[]; settings: CompareSettings }) {
  const canvasRef = useRef<HTMLElement>(null);
  const width = useWidth(canvasRef);
  const { text, size, normalize } = settings;
  const stacked = settings.layout === 'stacked';
  const Stage = stacked ? StackedStage : CompareStage;
  return (
    <section className="canvas" ref={canvasRef} aria-label={stacked ? 'Stacked canvas' : 'Overlay canvas'}>
      <p className="canvas-cap">
        {fonts.map((f) => <span key={f.id} className="lg"><Dot color={f.color} />{f.family} {f.style}</span>)}
        <span>
          {!fonts[0] && 'No fonts visible. Turn on a font in the panel.'}
          {fonts[0] && !stacked && `Labels show ${fonts[0].family} ${fonts[0].style}. Ticks mark each font.`}
          {normalize && fonts[0] && ' x-height normalized.'}
        </span>
      </p>
      <Stage fonts={fonts} text={text || ' '} size={size} normalize={normalize} width={width} />
    </section>
  );
}

export function CompareView() {
  const { rows, results, loading, clear, replace, duplicate } = useCompareRefs();
  const [settings, setSettings] = useState<CompareSettings>({ text: 'Hamburgefonstiv', size: 120, normalize: false, hidden: new Set(), layout: 'overlay' });
  const [panelW, setPanelW] = useState(320);
  const [resizing, setResizing] = useState(false);
  const fonts = useMemo(() => loadedFonts(rows, results), [rows, results]);
  const error = loadError(rows, results);
  const visible = fonts.filter((f) => !settings.hidden.has(f.id));
  const empty = rows.length === 0;
  // After a load, count the fonts that loaded: the error note names the others.
  const count = fonts.length || rows.length;
  const title = empty ? 'Compare' : `Comparing ${count} ${count === 1 ? 'font' : 'fonts'}`;

  return (
    <div className={`compare-page${resizing ? ' is-resizing' : ''}`} style={{ '--panel-w': `${panelW}px` } as CSSProperties}>
      <div className="page-head">
        <h1 className="page-title">{title}</h1>
        <span className="grow" />
        {error && <p className="page-error" role="alert">{error}</p>}
        {!empty && <button type="button" className="btn btn-sm" onClick={clear}>Clear</button>}
      </div>
      {empty && <EmptyState />}
      {loading && <div className="loading-state"><span className="spinner" aria-hidden="true" />Loading fonts for comparison…</div>}
      {fonts.length > 0 && (
        <main className="cmp">
          <Canvas fonts={visible} settings={settings} />
          <ComparePanel
            fonts={fonts} actions={{ full: rows.length >= COMPARE_MAX, replace, duplicate }}
            settings={settings} onChange={setSettings} width={panelW} onWidth={setPanelW} onResizing={setResizing}
          />
        </main>
      )}
    </div>
  );
}
