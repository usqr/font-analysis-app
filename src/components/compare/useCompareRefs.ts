import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { VariableAxis } from '../../types';
import {
  COMPARE_MAX, compareParam, duplicateRef, entryKey, parseCompareParam, readStoredEntries, replaceRef, writeStoredEntries,
  type CompareEntry, type CompareRef,
} from '../../lib/compareEntries';
import { editedEntry } from '../../lib/comparedFont';
import { canonicalAxes, type AxisValues } from '../../lib/fontInstance';
import { AXIS_DEBOUNCE_MS } from '../analyze/useFontAnalysis';
import { loadedFont, loadFonts, type LoadResults } from './parsedFonts';

/** The names of a tray entry. */
type Names = Pick<CompareEntry, 'family' | 'label'>;

export interface CompareRow {
  /** Stays the same during the edits of the version. */
  id: number;
  ref: CompareRef;
  /** The names in the tray. `edited` if the label is for old axis values. */
  names?: Names & { edited?: boolean };
}

interface Rows {
  /** The rows as they were read. A different object starts a new load. */
  start: CompareRow[];
  rows: CompareRow[];
  /** The tray entries after the maximum, which the page does not show. */
  rest: CompareEntry[];
  edited: boolean;
}

let lastId = 0;
const newRow = (ref: CompareRef, names?: CompareRow['names']): CompareRow => ({ id: ++lastId, ref, names });

/** The styles in the URL. Without `ids` in the URL, the styles that the Library tray holds. */
function readRows(param: string | null): Rows {
  const tray = param === null ? readStoredEntries() : [];
  const list = param === null
    ? tray.map(({ fontId, axes, family, label }) => newRow(axes ? { fontId, axes } : { fontId }, { family, label }))
    : parseCompareParam(param).map((ref) => newRow(ref));
  const start = list.slice(0, COMPARE_MAX);
  return { start, rows: start, rest: tray.slice(COMPARE_MAX), edited: false };
}

/** One form for each version that loaded. A version that is there two times stays one time, the first. */
function mergeRows(rows: CompareRow[], results: LoadResults): CompareRow[] {
  const seen = new Set<string>();
  return rows.flatMap((row) => {
    const file = loadedFont(results, row.ref.fontId);
    const ref = file ? replaceRef([row.ref], 0, canonicalAxes(file.base, row.ref.axes ?? {}))[0] : row.ref;
    const key = entryKey(ref);
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ ...row, ref }];
  });
}

function toEntry({ ref, names }: CompareRow, results: LoadResults): CompareEntry {
  const file = loadedFont(results, ref.fontId);
  const family = names?.family ?? file?.data.familyName ?? ref.fontId;
  if (names && !names.edited) return { ...ref, key: entryKey(ref), family, label: names.label };
  if (!file) return { ...ref, key: entryKey(ref), family, label: family };
  return editedEntry(ref, file.base, { family, subfamily: file.data.subfamilyName });
}

/** The rows with the axis values of one version changed, and its names marked. */
function editRow(rows: CompareRow[], i: number, axes: AxisValues | undefined): CompareRow[] {
  const refs = replaceRef(rows.map((r) => r.ref), i, axes);
  return rows.map((r, k) => (k === i ? { ...r, ref: refs[k], names: r.names && { ...r.names, edited: true } } : r));
}

function duplicateRow(rows: CompareRow[], i: number, axis: VariableAxis): CompareRow[] {
  const refs = rows.map((r) => r.ref);
  const next = duplicateRef(refs, i, axis);
  if (next === refs) return rows;
  const copy = newRow(next[i + 1], rows[i].names && { ...rows[i].names!, edited: true });
  return [...rows.slice(0, i + 1), copy, ...rows.slice(i + 1)];
}

const NO_RESULTS: LoadResults = new Map();

/** Loads the font files of `start`. Null while they load. `onLoad` gets the results of the last load only. */
function useLoadResults(start: CompareRow[], onLoad: (results: LoadResults) => void): LoadResults | null {
  const [loaded, setLoaded] = useState<{ start: CompareRow[]; results: LoadResults } | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadFonts(start.map((r) => r.ref.fontId)).then((results) => {
      if (cancelled) return;
      onLoad(results);
      setLoaded({ start, results });
    });
    return () => { cancelled = true; };
  }, [start, onLoad]);
  return loaded?.start === start ? loaded.results : null;
}

/**
 * Keeps the source of the rows equal to the edited rows: the `ids` parameter, or the tray if there is no parameter.
 * If the parameter changes from outside (a link, Back), `onExternal` gets it, and the edits are not written.
 */
function useRowsSource({ rows, rest, edited }: Rows, results: LoadResults | null, param: string | null, onExternal: (param: string | null) => void) {
  const navigate = useNavigate();
  const seen = useRef(param);
  /** The values that this page wrote, and that the parameter did not show yet. */
  const written = useRef(new Set<string>());

  useEffect(() => {
    if (param !== seen.current) {
      seen.current = param;
      const own = param !== null && written.current.delete(param);
      if (!own) { onExternal(param); return; }
    }
    if (!edited || !results) return;
    // At once: a page that closes must not lose the last edit.
    if (param === null) { writeStoredEntries([...rows.map((r) => toEntry(r, results)), ...rest]); return; }
    const refs = rows.map((r) => r.ref);
    const own = refs.map(entryKey).join(',');
    if (own === param) return;
    const href = window.location.href;
    const timer = setTimeout(() => {
      // A navigation that React did not show yet must not be undone.
      if (window.location.href !== href) return;
      written.current.add(own);
      navigate({ search: `?ids=${compareParam(refs)}` }, { replace: true });
    }, AXIS_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [rows, rest, edited, results, param, navigate, onExternal]);
}

/** The compared versions, their font files, and the functions that change them. */
export function useCompareRefs() {
  const [params] = useSearchParams();
  const param = params.get('ids');
  const navigate = useNavigate();
  const [state, setState] = useState(() => readRows(param));
  const { start, rows } = state;

  const merge = useCallback((results: LoadResults) => setState((s) => ({ ...s, rows: mergeRows(s.rows, results) })), []);
  const read = useCallback((p: string | null) => setState(readRows(p)), []);
  const results = useLoadResults(start, merge);
  useRowsSource(state, results, param, read);

  const change = (id: number, fn: (rows: CompareRow[], i: number) => CompareRow[]) => setState((s) => {
    const i = s.rows.findIndex((r) => r.id === id);
    const next = i < 0 ? s.rows : fn(s.rows, i);
    return next === s.rows ? s : { ...s, rows: next, edited: true };
  });

  // With `ids` in the URL, the page does not show the tray, so Clear does not empty it.
  const clear = () => {
    if (param === null) {
      writeStoredEntries([]);
      setState(readRows(null));
    }
    navigate('/compare');
  };

  return {
    rows, clear,
    loading: rows.length > 0 && results === null,
    results: results ?? NO_RESULTS,
    replace: (id: number, axes: AxisValues | undefined) => change(id, (list, i) => editRow(list, i, axes)),
    duplicate: (id: number, axis: VariableAxis) => change(id, (list, i) => duplicateRow(list, i, axis)),
  };
}
