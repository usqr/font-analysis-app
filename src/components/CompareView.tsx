import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as opentype from '../lib/opentype';
import { fetchFontData } from '../lib/api';
import { comparedMetrics, versionStyle } from '../lib/comparedFont';
import { COMPARE_MAX, entryKey, parseCompareParam, readStoredEntries, writeStoredEntries, type CompareRef } from '../lib/compareEntries';
import { allAxisValues, canonicalAxes, fontAt, variationSettings } from '../lib/fontInstance';
import type { StoredFontData } from '../types';
import { CompareStage } from './compare/CompareStage';
import { ComparePanel, type CompareSettings } from './compare/ComparePanel';
import type { ComparedFont } from './compare/types';
import { Icon } from './ui/Icon';

interface ParsedFont {
  data: StoredFontData;
  base: opentype.Font;
  css: string;
}

const parsed = new Map<string, Promise<ParsedFont>>();

async function parseStored(fontId: string): Promise<ParsedFont> {
  const data = await fetchFontData(fontId);
  const bytes = Uint8Array.from(atob(data.base64Data), (c) => c.charCodeAt(0)).buffer as ArrayBuffer;
  const base = opentype.parse(bytes);
  // SVG text can use the file only as a registered CSS font.
  const css = `__cmp_${fontId}`;
  document.fonts.add(await new FontFace(css, bytes).load());
  return { data, base, css };
}

/** Loads and parses each font file once, also when several versions use it. */
function loadParsed(fontId: string): Promise<ParsedFont> {
  let p = parsed.get(fontId);
  if (!p) {
    p = parseStored(fontId);
    // A failed load must not stay cached, so that a later visit tries again.
    p.catch(() => parsed.delete(fontId));
    parsed.set(fontId, p);
  }
  return p;
}

async function loadCompared(ref: CompareRef, i: number): Promise<ComparedFont> {
  const { data, base, css } = await loadParsed(ref.fontId);
  const axes = canonicalAxes(base, ref.axes ?? {});
  const values = allAxisValues(base, axes);
  const font = fontAt(base, values);
  return {
    ...comparedMetrics(font),
    key: entryKey({ fontId: ref.fontId, axes }),
    fontId: ref.fontId,
    family: data.familyName,
    style: versionStyle(base, axes, data.subfamilyName),
    variable: Object.keys(values).length > 0,
    variation: variationSettings(values),
    css,
    // The color comes from the position in the list, so a font that does not load keeps the other colors.
    color: `var(--font-${i + 1})`,
    font,
    base,
    axes,
  };
}

/** The fonts that loaded. A version that is there two times shows one time, the first. */
function loadedFonts(results: PromiseSettledResult<ComparedFont>[]): ComparedFont[] {
  const loaded = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  return loaded.filter((f, i) => loaded.findIndex((o) => o.key === f.key) === i);
}

/** Width of an element, kept up to date with a ResizeObserver. */
function useWidth(ref: RefObject<HTMLElement | null>, active: boolean): number {
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, active]);
  return w;
}

/** A message for the fonts that did not load, or null when all loaded. */
function loadError(results: PromiseSettledResult<unknown>[]): string | null {
  const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (failed.length === 0) return null;
  const reason = failed[0].reason;
  const msg = reason instanceof Error ? reason.message : String(reason);
  return `${failed.length} of ${results.length} ${results.length === 1 ? 'font' : 'fonts'} did not load: ${msg}`;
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

export function CompareView() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // Without `ids` in the URL, the tab shows the styles that the Library tray holds.
  const [stored, setStored] = useState(readStoredEntries);
  const refs = useMemo(
    () => (params.has('ids') ? parseCompareParam(params.get('ids')) : stored).slice(0, COMPARE_MAX),
    [params, stored],
  );
  const [fonts, setFonts] = useState<ComparedFont[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<CompareSettings>({ text: 'Hamburgefonstiv', size: 120, normalize: false, hidden: new Set() });
  const [panelW, setPanelW] = useState(320);
  const [resizing, setResizing] = useState(false);
  const canvasRef = useRef<HTMLElement>(null);
  const canvasW = useWidth(canvasRef, fonts.length > 0 && !loading);

  useEffect(() => {
    if (refs.length === 0) { setFonts([]); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    // A font that fails to load (for example, deleted since it was selected) must not hide the others.
    Promise.allSettled(refs.map(loadCompared))
      .then((results) => {
        if (cancelled) return;
        setFonts(loadedFonts(results));
        setError(loadError(results));
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refs]);

  // With `ids` in the URL, the page does not show the tray, so Clear does not empty it.
  const clear = () => {
    if (!params.has('ids')) {
      writeStoredEntries([]);
      setStored([]);
    }
    navigate('/compare');
  };

  const visible = fonts.filter((f) => !settings.hidden.has(f.key));
  const empty = refs.length === 0;
  // After a load, count the fonts that loaded: the error note names the others.
  const count = !loading && fonts.length > 0 ? fonts.length : refs.length;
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
      {!empty && loading && <div className="loading-state"><span className="spinner" aria-hidden="true" />Loading fonts for comparison…</div>}
      {!empty && !loading && fonts.length > 0 && (
        <main className="cmp">
          <section className="canvas" ref={canvasRef} aria-label="Overlay canvas">
            <p className="canvas-cap">
              {visible.map((f) => (
                <span key={f.key} className="lg"><span className="cat-dot" style={{ '--c': f.color } as CSSProperties} aria-hidden="true" />{f.family} {f.style}</span>
              ))}
              <span>
                {visible[0] ? `Labels show ${visible[0].family}. Ticks mark each font.` : 'No fonts visible. Turn on a font in the panel.'}
                {settings.normalize && visible[0] ? ' x-height normalized.' : ''}
              </span>
            </p>
            <CompareStage fonts={visible} text={settings.text || ' '} size={settings.size} normalize={settings.normalize} width={canvasW} />
          </section>
          <ComparePanel fonts={fonts} settings={settings} onChange={setSettings} width={panelW} onWidth={setPanelW} onResizing={setResizing} />
        </main>
      )}
    </div>
  );
}
