// Filter model of the library sidebar. Pure functions, so `node --test` runs them.
import type { FontMetrics, FontSource } from '../../types';
import { isNodeId, nodeColor, nodeLabel } from './categories';
import { METRICS, passesMetrics, rangeActive, type Extents, type MetricKey, type Range } from './metrics';

export type VfFilter = 'all' | 'variable' | 'static';

/** `'in'` includes a value, `'out'` excludes it. A missing key means no filter on that value. */
export type FacetState = 'in' | 'out';
/** Selected values of a facet (categories, scripts), in the order that the user picked them. */
export type FacetSelection = Record<string, FacetState>;

export interface Filters {
  search: string;
  starred: boolean;
  source: FontSource | null;
  vf: VfFilter;
  cats: FacetSelection;
  stylesMin: number;
  stylesMax: number | null;
  axesMin: number;
  axesMax: number | null;
  /** A missing key means the full range. */
  ranges: Partial<Record<MetricKey, Range>>;
  /** Scripts, plus the `LATIN_ONLY` item. Includes are all required (AND). Excludes are AND NOT. */
  scripts: FacetSelection;
}

export const DEFAULT_FILTERS: Filters = {
  search: '', starred: false, source: null, vf: 'all', cats: {},
  stylesMin: 1, stylesMax: null, axesMin: 1, axesMax: null,
  ranges: {}, scripts: {},
};

/** What the filters need to know about one family. */
export interface FamilyFacts {
  name: string;
  starred: boolean;
  sources: FontSource[];
  variable: boolean;
  styleCount: number;
  axisCount: number;
  metrics?: FontMetrics;
  scripts: Set<string>;
  /** True when every font of the family supports Basic Latin only. */
  latinOnly: boolean;
  /** Classification tags of the family. Empty until the taxonomy track fills it. */
  classes: Set<string>;
}

/** The scripts item for families that support Basic Latin only (`FamilyFacts.latinOnly`). */
export const LATIN_ONLY = 'Latin only';

/** Sets the state of `key`. `undefined` removes the key. */
export function setFacet(sel: FacetSelection, key: string, state: FacetState | undefined): FacetSelection {
  const next = { ...sel };
  if (state) next[key] = state;
  else delete next[key];
  return next;
}

/** The axes filter exists only for variable families, so a change of type clears it. */
export function setVf(f: Filters, vf: VfFilter): Filters {
  return vf === 'variable' ? { ...f, vf } : { ...f, vf, axesMin: 1, axesMax: null };
}

/** The value of a count field: a whole number of 1 or more. `undefined` for other text. */
export function parseCount(text: string): number | undefined {
  const n = Number(text);
  return text.trim() !== '' && Number.isInteger(n) && n >= 1 ? n : undefined;
}

/** Makes sure that `min` ≤ `max`. The field that the user edited keeps its value. */
export function orderCounts(min: number, max: number | null, edited: 'min' | 'max'): [number, number | null] {
  if (max == null || min <= max) return [min, max];
  return edited === 'min' ? [min, min] : [max, max];
}

function inCount(n: number, min: number, max: number | null): boolean {
  return n >= min && (max == null || n <= max);
}

/** True when the node `id` is `anc` or under it. Node ids are paths, for example `serif/slab`. */
export const isUnder = (id: string, anc: string): boolean => id === anc || id.startsWith(`${anc}/`);

/**
 * One tree facet: includes are OR, excludes are AND NOT, and the more specific node wins.
 * `has(id)` is true when the family is in the node `id`; for a tree node, also in each ancestor.
 * "Not Script" + "Script › Formal" matches each non-script family and the formal scripts.
 */
export function passesTree(sel: FacetSelection, has: (id: string) => boolean): boolean {
  return treePasses(sel, has, () => true);
}

/**
 * `passesTree` on the keys of `sel` that `inGroup` accepts. It runs for each family on each
 * filter change, so the usual case (no exclude) takes one loop without allocations.
 */
function treePasses(sel: FacetSelection, has: (id: string) => boolean, inGroup: (id: string) => boolean): boolean {
  let anyIn = false;
  let hitIn = false;
  for (const k in sel) {
    if (!inGroup(k)) continue;
    if (sel[k] === 'out') return withExcludes(sel, has, inGroup);
    anyIn = true;
    hitIn ||= has(k);
  }
  return !anyIn || hitIn;
}

/** True when a key of the group, other than `self`, with the state `state`, passes `test`. */
function someKey(sel: FacetSelection, inGroup: (id: string) => boolean, self: string, state: FacetState, test: (id: string) => boolean): boolean {
  for (const k in sel) if (k !== self && sel[k] === state && inGroup(k) && test(k)) return true;
  return false;
}

function withExcludes(sel: FacetSelection, has: (id: string) => boolean, inGroup: (id: string) => boolean): boolean {
  let hitIn = false;
  let restricts = false;
  for (const k in sel) {
    if (!inGroup(k)) continue;
    const hit = has(k);
    if (sel[k] === 'out') {
      // A hit on an excluded node fails the family, unless an included node under it also holds the family.
      if (hit && !someKey(sel, inGroup, k, 'in', (c) => isUnder(c, k) && has(c))) return false;
    } else if (hit) {
      hitIn = true;
    } else if (!someKey(sel, inGroup, k, 'out', (o) => isUnder(k, o))) {
      // An include under an excluded node is an exception, not a restriction.
      restricts = true;
    }
  }
  return hitIn || !restricts;
}

/** True when the family is in the category node `id`. `classes` holds the tree ids with their ancestors. */
export function inCategory(fam: FamilyFacts, id: string): boolean {
  return fam.classes.has(id);
}

const isUsageKey = (id: string) => id.startsWith('usage/');
const isCategoryKey = (id: string) => !isUsageKey(id);

/** Categories and usage (`usage/…`) are separate groups, and each group must pass. */
function passesCats(fam: FamilyFacts, f: Filters): boolean {
  const has = (id: string) => inCategory(fam, id);
  return treePasses(f.cats, has, isCategoryKey) && treePasses(f.cats, has, isUsageKey);
}

/** Each included script is required, and no excluded script is allowed. */
function passesScripts(fam: FamilyFacts, sel: FacetSelection): boolean {
  for (const s in sel) {
    const has = s === LATIN_ONLY ? fam.latinOnly : fam.scripts.has(s);
    if (has !== (sel[s] === 'in')) return false;
  }
  return true;
}

function passesBasic(fam: FamilyFacts, f: Filters): boolean {
  if (f.search && !fam.name.toLowerCase().includes(f.search.trim().toLowerCase())) return false;
  if (f.starred && !fam.starred) return false;
  if (f.source && !fam.sources.includes(f.source)) return false;
  if (f.vf !== 'all' && fam.variable !== (f.vf === 'variable')) return false;
  if (!passesCats(fam, f)) return false;
  if (!inCount(fam.styleCount, f.stylesMin, f.stylesMax)) return false;
  return f.vf !== 'variable' || inCount(fam.axisCount, f.axesMin, f.axesMax);
}

export function matches(fam: FamilyFacts, f: Filters, ext: Extents): boolean {
  return passesBasic(fam, f) && passesMetrics(fam, f, ext) && passesScripts(fam, f.scripts);
}

export interface ActiveChip {
  id: string;
  label: string;
  /** CSS color token of the category dot. */
  color?: string;
  advanced?: boolean;
  /** True for an excluded value ("Not X"). */
  out?: boolean;
}

const notPrefix = (state: FacetState) => (state === 'out' ? 'Not ' : '');

function scriptChip(s: string, state: FacetState): ActiveChip {
  const label = state === 'out' ? `Not ${s}` : s === LATIN_ONLY ? s : `Requires ${s}`;
  return { id: `script:${s}`, label, advanced: true, out: state === 'out' || undefined };
}

const fmt2 = (n: number) => n.toFixed(2);

function advancedChips(f: Filters, ext: Extents): ActiveChip[] {
  const list: ActiveChip[] = [];
  for (const { key, label } of METRICS) {
    const r = f.ranges[key];
    if (r && rangeActive(f, key, ext)) list.push({ id: `range:${key}`, label: `${label} ${fmt2(r[0])}–${fmt2(r[1])}`, advanced: true });
  }
  for (const [s, state] of Object.entries(f.scripts)) list.push(scriptChip(s, state));
  return list;
}

export function activeChips(f: Filters, ext: Extents): ActiveChip[] {
  const list: ActiveChip[] = [];
  if (f.search.trim()) list.push({ id: 'search', label: `“${f.search.trim()}”` });
  if (f.starred) list.push({ id: 'starred', label: 'Starred' });
  if (f.source) list.push({ id: 'source', label: f.source === 'local' ? 'Local' : 'Google' });
  if (f.vf !== 'all') list.push({ id: 'vf', label: f.vf === 'variable' ? 'Variable' : 'Static' });
  for (const [c, state] of Object.entries(f.cats)) {
    if (isNodeId(c)) list.push({ id: `cat:${c}`, label: notPrefix(state) + nodeLabel(c), color: nodeColor(c), out: state === 'out' || undefined });
  }
  if (f.stylesMin > 1 || f.stylesMax != null) list.push({ id: 'styles', label: `Styles ${f.stylesMin}–${f.stylesMax ?? '∞'}` });
  if (f.vf === 'variable' && (f.axesMin > 1 || f.axesMax != null)) list.push({ id: 'axes', label: `Axes ${f.axesMin}–${f.axesMax ?? '∞'}` });
  return [...list, ...advancedChips(f, ext)];
}

/** Returns the filters without the filter that the chip `id` shows. */
export function clearChip(f: Filters, id: string): Filters {
  const [kind, value] = id.split(/:(.*)/s);
  switch (kind) {
    case 'search': return { ...f, search: '' };
    case 'starred': return { ...f, starred: false };
    case 'source': return { ...f, source: null };
    case 'vf': return setVf(f, 'all');
    case 'cat': return { ...f, cats: setFacet(f.cats, value, undefined) };
    case 'styles': return { ...f, stylesMin: 1, stylesMax: null };
    case 'axes': return { ...f, axesMin: 1, axesMax: null };
    case 'range': {
      const ranges = { ...f.ranges };
      delete ranges[value as MetricKey];
      return { ...f, ranges };
    }
    case 'script': return { ...f, scripts: setFacet(f.scripts, value, undefined) };
    default: return f;
  }
}

