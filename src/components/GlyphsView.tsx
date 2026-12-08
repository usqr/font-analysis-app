import { useState, useMemo, useCallback, useEffect, Component, type ReactNode, type CSSProperties } from 'react';
import type { Font, Glyph } from 'opentype.js';
import type { FontData } from '../types';
import { OTF_FEATURE_NAMES } from '../lib/otfFeatures';
import { fontFileUrl } from '../lib/api';

class GlyphsErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
          <p className="text-lg">Failed to render glyphs</p>
          <p className="max-w-md text-center text-sm text-[var(--text-muted)]">{this.state.error.message}</p>
          <button
            onClick={() => this.setState({ error: null })}
            className="rounded border border-[var(--border-strong)] px-3 py-1 text-sm transition-colors hover:bg-[var(--surface-2)]"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface GlyphInfo {
  index: number;
  glyph: Glyph;
  name: string;
  unicode: number | null;
  char: string;
}

interface FeatureSubstitution {
  fromGlyphId: number;
  toGlyphIds: number[];
}

function extractFeatureSubstitutions(font: Font): Map<string, FeatureSubstitution[]> {
  const result = new Map<string, FeatureSubstitution[]>();
  const gsub = (font.tables as any).gsub;
  if (!gsub?.features || !gsub?.lookups) return result;

  for (const feat of gsub.features) {
    const tag = feat.tag as string;
    if (!tag) continue;
    const subs: FeatureSubstitution[] = [];
    const lookupIndexes: number[] = feat.feature?.lookupListIndexes ?? [];

    for (const li of lookupIndexes) {
      const lookup = gsub.lookups[li];
      if (!lookup) continue;

      for (const sub of lookup.subtables ?? []) {
        const coveredGlyphs = getCoverageGlyphs(sub.coverage);
        if (!coveredGlyphs.length) continue;

        if (lookup.lookupType === 1) {
          if (sub.substitute) {
            for (let i = 0; i < coveredGlyphs.length; i++) {
              if (sub.substitute[i] != null) {
                subs.push({ fromGlyphId: coveredGlyphs[i], toGlyphIds: [sub.substitute[i]] });
              }
            }
          } else if (sub.deltaGlyphId != null) {
            for (const gid of coveredGlyphs) {
              subs.push({ fromGlyphId: gid, toGlyphIds: [gid + sub.deltaGlyphId] });
            }
          }
        } else if (lookup.lookupType === 3) {
          const altSets: number[][] = sub.alternateSets ?? [];
          for (let i = 0; i < coveredGlyphs.length; i++) {
            if (altSets[i]?.length) {
              subs.push({ fromGlyphId: coveredGlyphs[i], toGlyphIds: altSets[i] });
            }
          }
        } else if (lookup.lookupType === 4) {
          const ligSets: any[] = sub.ligatureSets ?? [];
          for (let i = 0; i < coveredGlyphs.length; i++) {
            const ligs = ligSets[i];
            if (!Array.isArray(ligs)) continue;
            for (const lig of ligs) {
              if (lig.ligGlyph != null) {
                subs.push({ fromGlyphId: coveredGlyphs[i], toGlyphIds: [lig.ligGlyph] });
              }
            }
          }
        }
      }
    }

    if (subs.length > 0) {
      const existing = result.get(tag) ?? [];
      result.set(tag, existing.concat(subs));
    }
  }

  return result;
}

function getCoverageGlyphs(coverage: any): number[] {
  if (!coverage) return [];
  if (Array.isArray(coverage.glyphs)) return coverage.glyphs;
  if (Array.isArray(coverage.ranges)) {
    const glyphs: number[] = [];
    for (const r of coverage.ranges) {
      for (let g = r.start; g <= r.end; g++) glyphs.push(g);
    }
    return glyphs;
  }
  return [];
}

const GLYPHS_PER_PAGE = 200;

const fontFaceCache = new Map<string, string>();

function useGlyphFontFace(fontId: string): string | null {
  const [fontFamily, setFontFamily] = useState<string | null>(
    fontFaceCache.has(fontId) ? fontFaceCache.get(fontId)! : null,
  );

  useEffect(() => {
    if (fontFaceCache.has(fontId)) {
      setFontFamily(fontFaceCache.get(fontId)!);
      return;
    }

    let cancelled = false;
    const cssName = `__glyph_${fontId.slice(0, 8)}`;
    const url = fontFileUrl(fontId);
    const style = document.createElement('style');
    style.textContent = `@font-face { font-family: '${cssName}'; src: url('${url}'); font-display: block; }`;
    document.head.appendChild(style);

    document.fonts.load(`16px '${cssName}'`).then(() => {
      if (cancelled) return;
      fontFaceCache.set(fontId, cssName);
      setFontFamily(cssName);
    }).catch(() => {});

    return () => { cancelled = true; };
  }, [fontId]);

  return fontFamily;
}

function GlyphCell({ info, cellSize, fontFamily }: {
  info: GlyphInfo;
  cellSize: number;
  fontFamily: string | null;
}) {
  const label = info.unicode != null
    ? `U+${info.unicode.toString(16).toUpperCase().padStart(4, '0')}`
    : `#${info.index}`;

  const glyphFontSize = cellSize * 0.55;

  return (
    <div
      className="flex flex-col items-center rounded border border-[var(--border)] bg-[var(--surface-1)] transition-colors hover:border-[var(--line-control)]"
      style={{ width: cellSize, height: cellSize + 28 }}
      title={`${info.name}\n${label}${info.char ? ` "${info.char}"` : ''}`}
    >
      <div
        className="flex items-center justify-center"
        style={{ width: cellSize - 4, height: cellSize - 4 }}
      >
        {info.char && fontFamily ? (
          <span
            className="select-none text-[var(--text)]"
            style={{
              fontFamily: `'${fontFamily}'`,
              fontSize: `${glyphFontSize}px`,
              lineHeight: 1,
              // The axis values of the grid. Only the glyphs get them, not the labels.
              fontVariationSettings: 'var(--glyph-variation)',
            }}
          >
            {info.char}
          </span>
        ) : (
          <span className="text-[var(--text-faint)]" style={{ fontSize: `${glyphFontSize * 0.5}px` }}>
            ?
          </span>
        )}
      </div>
      <div className="w-full truncate px-1 text-center text-[10px] text-[var(--text-muted)]" title={info.name}>
        {label}
      </div>
      <div className="w-full truncate px-1 text-center text-[9px] text-[var(--text-faint)]" title={info.name}>
        {info.name.length > 12 ? info.name.slice(0, 11) + '\u2026' : info.name}
      </div>
    </div>
  );
}

/** `variation` is a CSS `font-variation-settings` value: the axis values of the Analyze view. */
export function GlyphsView({ fontData, fontId, variation }: { fontData: FontData; fontId: string; variation: string }) {
  return (
    <GlyphsErrorBoundary>
      <GlyphsViewInner fontData={fontData} fontId={fontId} variation={variation} />
    </GlyphsErrorBoundary>
  );
}

function GlyphsViewInner({ fontData, fontId, variation }: { fontData: FontData; fontId: string; variation: string }) {
  const [cellSize, setCellSize] = useState(72);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null);

  const fontFamily = useGlyphFontFace(fontId);

  const allGlyphs = useMemo<GlyphInfo[]>(() => {
    try {
      const font = fontData.font;
      if (!font?.glyphs) return [];
      const count = font.glyphs.length ?? 0;
      const infos: GlyphInfo[] = [];
      for (let i = 0; i < count; i++) {
        const g = font.glyphs.get(i);
        if (!g) continue;
        const unicode = (g as any).unicode ?? null;
        let char = '';
        try { if (unicode != null) char = String.fromCodePoint(unicode); } catch { /* invalid codepoint */ }
        infos.push({
          index: i,
          glyph: g,
          name: g.name ?? `.glyph${i}`,
          unicode,
          char,
        });
      }
      return infos;
    } catch {
      return [];
    }
  }, [fontData.font]);

  const featureSubs = useMemo(() => {
    try { return extractFeatureSubstitutions(fontData.font); }
    catch { return new Map<string, FeatureSubstitution[]>(); }
  }, [fontData.font]);
  const featureTags = useMemo(() => Array.from(featureSubs.keys()).sort(), [featureSubs]);

  const featureGlyphIds = useMemo<Set<number> | null>(() => {
    if (!selectedFeature) return null;
    const subs = featureSubs.get(selectedFeature);
    if (!subs) return null;
    const ids = new Set<number>();
    for (const s of subs) {
      ids.add(s.fromGlyphId);
      for (const to of s.toGlyphIds) ids.add(to);
    }
    return ids;
  }, [selectedFeature, featureSubs]);

  const filtered = useMemo(() => {
    let items = allGlyphs;

    if (featureGlyphIds) {
      items = items.filter((g) => featureGlyphIds.has(g.index));
    }

    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();

    if (q.startsWith('u+')) {
      const hex = q.slice(2);
      return items.filter((g) => g.unicode != null && g.unicode.toString(16).toLowerCase().startsWith(hex));
    }

    return items.filter((g) =>
      g.name.toLowerCase().includes(q) ||
      g.char.toLowerCase().includes(q) ||
      (g.unicode != null && g.unicode.toString(16).toLowerCase().includes(q))
    );
  }, [allGlyphs, search, featureGlyphIds]);

  useEffect(() => { setPage(0); }, [search, selectedFeature]);

  const totalPages = Math.ceil(filtered.length / GLYPHS_PER_PAGE);
  const pageGlyphs = filtered.slice(page * GLYPHS_PER_PAGE, (page + 1) * GLYPHS_PER_PAGE);

  const handleFeatureClick = useCallback((tag: string) => {
    setSelectedFeature((prev) => prev === tag ? null : tag);
  }, []);

  return (
    <div className="flex h-full flex-col" data-testid="glyphs-view">
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] px-4 py-2">
        <input
          type="text"
          placeholder="Search glyphs (name, char, U+hex)…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-56 rounded border border-[var(--border-strong)] bg-[var(--surface-2)] px-2 py-1 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
        />
        <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          Size
          <input
            type="range"
            min={48}
            max={160}
            value={cellSize}
            onChange={(e) => setCellSize(Number(e.target.value))}
            className="h-1 w-24 accent-[var(--accent)]"
          />
          <span className="w-8 text-right text-[var(--text-muted)]">{cellSize}</span>
        </label>
        <span className="text-xs text-[var(--text-muted)]">
          {filtered.length} / {allGlyphs.length} glyphs
        </span>
      </div>

      {featureTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] px-4 py-2">
          <span className="text-xs text-[var(--text-muted)] self-center mr-1">OTF Features:</span>
          {featureTags.map((tag) => (
            <button
              key={tag}
              onClick={() => handleFeatureClick(tag)}
              className={`rounded px-1.5 py-0.5 text-xs transition-colors ${
                selectedFeature === tag
                  ? 'bg-[var(--accent-fill)] text-[var(--on-accent)]'
                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:bg-[var(--surface-4)] hover:text-[var(--text)]'
              }`}
              title={OTF_FEATURE_NAMES[tag] ?? tag}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-wrap gap-2" data-testid="glyph-grid" style={{ '--glyph-variation': variation } as CSSProperties}>
          {pageGlyphs.map((info) => (
            <GlyphCell
              key={info.index}
              info={info}
              cellSize={cellSize}
              fontFamily={fontFamily}
            />
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="flex h-32 items-center justify-center text-sm text-[var(--text-muted)]">
            No glyphs match your search
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 border-t border-[var(--border)] px-4 py-2">
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            className="rounded border border-[var(--border-strong)] px-2 py-1 text-xs text-[var(--text)] transition-colors hover:bg-[var(--surface-2)] disabled:opacity-30"
          >
            Prev
          </button>
          <span className="text-xs text-[var(--text-muted)]">
            Page {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className="rounded border border-[var(--border-strong)] px-2 py-1 text-xs text-[var(--text)] transition-colors hover:bg-[var(--surface-2)] disabled:opacity-30"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
