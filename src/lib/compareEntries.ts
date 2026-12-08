// Styles selected for the Compare view, and their form in the `ids` URL parameter.
import type { VariableAxis } from '../types';
import { axesParam, parseAxesParam, validAxes, type AxisValues } from './fontInstance';
import { readJson, writeJson } from './storage';

const COMPARE_KEY = 'fa:compare';

/** One style: a font file, plus axis values if the file is variable. */
export interface CompareRef {
  fontId: string;
  axes?: AxisValues;
}

export interface CompareEntry extends CompareRef {
  key: string;
  family: string;
  label: string;
}

export const COMPARE_MAX = 5;

/** A ref without `axes` when there are no axis values. */
function makeRef(fontId: string, axes: AxisValues): CompareRef {
  return Object.keys(axes).length ? { fontId, axes } : { fontId };
}

/** `id` for a static file, `id@CTRS:50;wght:700` for a version of a variable file. */
export function entryKey(ref: CompareRef): string {
  const axes = axesParam(ref.axes ?? {});
  return axes ? `${ref.fontId}@${axes}` : ref.fontId;
}

/** The value of the `ids` URL parameter. The separators of the form stay readable. */
export function compareParam(refs: CompareRef[]): string {
  return encodeURIComponent(refs.map(entryKey).join(',')).replace(/%(2C|3A|3B|40)/g, decodeURIComponent);
}

/** Axis values of a ref: `CTRS:50;wght:700`, or the old form `700` for a weight. */
function parseVersion(version: string): AxisValues {
  return parseAxesParam(/[:;]/.test(version) ? version : `wght:${version}`);
}

/** Parses `ids=a,b@wght:700`. Bad axis items are dropped, and so are duplicates. */
export function parseCompareParam(param: string | null): CompareRef[] {
  const seen = new Set<string>();
  const out: CompareRef[] = [];
  for (const part of (param ?? '').split(',')) {
    const [fontId, version = ''] = part.trim().split('@');
    if (!fontId) continue;
    const ref = makeRef(fontId, parseVersion(version));
    const key = entryKey(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(ref);
  }
  return out;
}

/** Adds `entry` when `on` is true, else removes it. Returns `list` when nothing changes. */
export function setEntry(list: CompareEntry[], entry: CompareEntry, on: boolean): CompareEntry[] {
  const has = list.some((e) => e.key === entry.key);
  if (has === on) return list;
  return on ? [...list, entry] : list.filter((e) => e.key !== entry.key);
}

/** Adds `entry`, or removes it when the list has it. */
export function toggleEntry(list: CompareEntry[], entry: CompareEntry): CompareEntry[] {
  return setEntry(list, entry, !list.some((e) => e.key === entry.key));
}

/** What an "Add" button shows: the list has the entry, has the maximum of entries, or can get the entry. */
export function addState(list: CompareEntry[], key: string): 'add' | 'in' | 'full' {
  if (list.some((e) => e.key === key)) return 'in';
  return list.length >= COMPARE_MAX ? 'full' : 'add';
}

/** The list with the axis values of item `i` replaced. The other items stay the same objects. */
export function replaceRef(refs: CompareRef[], i: number, axes?: AxisValues): CompareRef[] {
  return refs.map((ref, k) => (k === i ? makeRef(ref.fontId, axes ?? {}) : ref));
}

/** `axes` with `axis` at `v`, in the form of `canonicalAxes`: only `wght` keeps its default value. */
function withAxis(axes: AxisValues, { tag, defaultValue }: VariableAxis, v: number): AxisValues {
  const out = validAxes({ ...axes, [tag]: v });
  if (v === defaultValue && tag !== 'wght') delete out[tag];
  return out;
}

/**
 * Inserts a version of item `i` after it, with `axis` at a different value: the maximum, or the minimum
 * if it is at the maximum. If the list has that version, the middle of the range. The last candidates
 * make sure that a list that is not full always gets a new version. Returns `refs` when nothing changes.
 */
export function duplicateRef(refs: CompareRef[], i: number, axis: VariableAxis): CompareRef[] {
  if (refs.length >= COMPARE_MAX) return refs;
  const { tag, minValue: min, maxValue: max, defaultValue } = axis;
  const { fontId, axes = {} } = refs[i];
  const ends = (axes[tag] ?? defaultValue) === max ? [min, max] : [max, min];
  const at = (part: number) => min + (max - min) * part;
  const keys = new Set(refs.map(entryKey));
  const ref = [ends[0], at(0.5), at(0.25), at(0.75), ends[1]]
    .map((v) => makeRef(fontId, withAxis(axes, axis, v)))
    .find((r) => !keys.has(entryKey(r)));
  return ref && min < max ? [...refs.slice(0, i + 1), ref, ...refs.slice(i + 1)] : refs;
}

/** Stored axis values. Old entries have only a `wght`. */
function storedAxes(v: { axes?: unknown; wght?: unknown }): AxisValues {
  const axes = v.axes ?? { wght: v.wght };
  return typeof axes === 'object' ? validAxes(axes) : {};
}

/** Entries from stored JSON. Items that are not valid are dropped, and so are duplicates. */
export function restoreEntries(value: unknown): CompareEntry[] {
  if (!Array.isArray(value)) return [];
  let list: CompareEntry[] = [];
  for (const v of value as Partial<CompareEntry>[]) {
    if (!v || typeof v.fontId !== 'string' || typeof v.family !== 'string' || typeof v.label !== 'string') continue;
    const ref = makeRef(v.fontId, storedAxes(v));
    list = setEntry(list, { ...ref, key: entryKey(ref), family: v.family, label: v.label }, true);
  }
  return list;
}

/** The selection of the Library tray, kept so that the Compare tab can show it. */
export function readStoredEntries(): CompareEntry[] {
  return restoreEntries(readJson(COMPARE_KEY));
}

export function writeStoredEntries(list: CompareEntry[]) {
  writeJson(COMPARE_KEY, list);
}
