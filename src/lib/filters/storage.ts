// Restores the Library filters from `fa:filters`.
import { readJson, writeJson } from '../storage';
import { migrateCats } from './categories';
import { METRICS, type Range } from './metrics';
import { DEFAULT_FILTERS, LATIN_ONLY, orderCounts, setVf, type FacetSelection, type Filters, type VfFilter } from './model';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isCount = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v >= 1;
const isRange = (v: unknown): v is Range => Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1]) && v[0] <= v[1];

function restoreRanges(v: unknown): Filters['ranges'] {
  const ranges: Filters['ranges'] = {};
  if (!v || typeof v !== 'object') return ranges;
  for (const { key } of METRICS) {
    const r = (v as Record<string, unknown>)[key];
    if (isRange(r)) ranges[key] = [r[0], r[1]];
  }
  return ranges;
}

/**
 * A facet selection from stored JSON. An old `string[]` (before include/exclude) migrates to all `'in'`.
 * Keys that `valid` rejects, and states other than `'in'` / `'out'`, are dropped.
 */
export function restoreSelection(v: unknown, valid: (key: string) => boolean = () => true): FacetSelection {
  if (Array.isArray(v)) {
    const keys = v.filter((s): s is string => typeof s === 'string' && valid(s));
    return Object.fromEntries(keys.map((k) => [k, 'in']));
  }
  if (!v || typeof v !== 'object') return {};
  return Object.fromEntries(Object.entries(v).filter(([k, s]) => valid(k) && (s === 'in' || s === 'out')));
}

/** The old `excludeLatinOnly: true` becomes "Not Latin only" in the scripts, unless the scripts already hold that item. */
function migrateLatinOnly(scripts: FacetSelection, excludeLatinOnly: unknown): FacetSelection {
  return excludeLatinOnly === true && !(LATIN_ONLY in scripts) ? { ...scripts, [LATIN_ONLY]: 'out' } : scripts;
}

/** Filters from stored JSON. A field that is missing or not valid gets its default value. */
export function restoreFilters(value: unknown): Filters {
  if (!value || typeof value !== 'object') return DEFAULT_FILTERS;
  const v = value as Record<string, unknown>;
  const d = DEFAULT_FILTERS;
  const vf: VfFilter = v.vf === 'variable' || v.vf === 'static' ? v.vf : 'all';
  const filters: Filters = {
    search: typeof v.search === 'string' ? v.search : d.search,
    starred: v.starred === true,
    source: v.source === 'local' || v.source === 'google' ? v.source : null,
    vf,
    cats: migrateCats(restoreSelection(v.cats)),
    stylesMin: isCount(v.stylesMin) ? v.stylesMin : d.stylesMin,
    stylesMax: isCount(v.stylesMax) ? v.stylesMax : null,
    axesMin: isCount(v.axesMin) ? v.axesMin : d.axesMin,
    axesMax: isCount(v.axesMax) ? v.axesMax : null,
    ranges: restoreRanges(v.ranges),
    scripts: migrateLatinOnly(restoreSelection(v.scripts), v.excludeLatinOnly),
  };
  [filters.stylesMin, filters.stylesMax] = orderCounts(filters.stylesMin, filters.stylesMax, 'min');
  [filters.axesMin, filters.axesMax] = orderCounts(filters.axesMin, filters.axesMax, 'min');
  return setVf(filters, vf);
}

const FILTERS_KEY = 'fa:filters';

/**
 * The last filters of the Library. Old flat category keys migrate to tree node ids
 * (`slab` → `serif/slab`). Slab comes from the Google tags too, so it stays in both tag modes.
 */
export function readStoredFilters(): Filters {
  return restoreFilters(readJson(FILTERS_KEY));
}

export function writeStoredFilters(f: Filters) {
  writeJson(FILTERS_KEY, f);
}
