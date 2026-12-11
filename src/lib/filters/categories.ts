// Category keys of the library filters, with their labels and colors.
import type { FontCategory } from '../../types';
import type { FacetSelection, FacetState } from './model';
import { allNodes, ancestorsOf } from './taxonomy';

export type CatKey = FontCategory | 'slab';

/** `short` goes on tiles, `long` in filters and menus. */
export const CAT_LABELS: Record<CatKey, { short: string; long: string }> = {
  'serif': { short: 'Serif', long: 'Serif' },
  'sans-serif': { short: 'Sans', long: 'Sans-Serif' },
  'monospace': { short: 'Mono', long: 'Monospace' },
  'display': { short: 'Display', long: 'Display' },
  'script': { short: 'Script', long: 'Script' },
  'slab': { short: 'Slab', long: 'Slab' },
};

/** CSS color token of each category dot. */
export const CAT_COLOR: Record<CatKey, string> = {
  'serif': 'var(--cat-serif)',
  'sans-serif': 'var(--cat-sans)',
  'monospace': 'var(--cat-mono)',
  'display': 'var(--cat-display)',
  'script': 'var(--cat-script)',
  'slab': 'var(--cat-slab)',
};

// ---- Category tree selection (T-007) ----
// A selected parent stands for its whole branch: its descendants are not listed.
// Unchecking one child of a selected parent lists the other children instead.

/** Tree nodes by id. */
const NODES = new Map(allNodes().map((n) => [n.id, n]));

/** The usage node only groups Text and Color. It is not a filter value. */
const USAGE = 'usage';

/** True for a node id that the Category filter accepts. */
export const isNodeId = (id: string): boolean => NODES.has(id) && id !== USAGE;

/** Flat keys from before the tree. The other old keys (`serif`, `display`, …) are node ids. */
const LEGACY_KEYS: Record<string, string> = { 'sans-serif': 'sans', slab: 'serif/slab' };

/**
 * A stored category selection with the old flat keys changed to node ids.
 * Unknown keys are dropped. When an old and a new key give the same node, the first one wins.
 */
export function migrateCats(sel: FacetSelection): FacetSelection {
  const out: FacetSelection = {};
  for (const [key, state] of Object.entries(sel)) {
    const id = LEGACY_KEYS[key] ?? key;
    if (isNodeId(id) && !(id in out)) out[id] = state;
  }
  return out;
}

/** The chip label of a node: the path below the top (`Serif › Slab`). Usage nodes show their own label. */
export function nodeLabel(id: string): string {
  const path = [...ancestorsOf(id), id].filter((a) => a !== USAGE);
  return path.map((a) => NODES.get(a)?.label ?? a).join(' › ');
}

/** The CSS color token of a node. */
export const nodeColor = (id: string): string | undefined => NODES.get(id)?.color;

/** Short tile labels where the tree label is too long. */
const TILE_LABELS: Record<string, string> = { monospace: 'Mono' };

/** The tile label of a node (`tileNode`): its own label, not the path. */
export const tileLabel = (id: string): string => TILE_LABELS[id] ?? NODES.get(id)?.label ?? id;
/** The category text of a tile: the label of its tree node, or "Untagged" if it has no node. */
export const tileCategoryText = (id: string | undefined): string => (id ? tileLabel(id) : 'Untagged');

export type CheckState = 'checked' | 'mixed' | 'unchecked';

const under = (id: string, anc: string) => id.startsWith(`${anc}/`);

/** The nearest ancestor of `id` with a value (`'in'` or `'out'`), if any. */
const nearestSet = (sel: FacetSelection, id: string) => ancestorsOf(id).findLast((a) => sel[a] !== undefined);

/**
 * The included ancestor of `id` that selects its whole branch, if any.
 * An excluded ancestor nearer to `id` stops the search: the more specific node wins.
 */
function coveringAncestor(sel: FacetSelection, id: string): string | undefined {
  const a = nearestSet(sel, id);
  return a && sel[a] === 'in' ? a : undefined;
}

/** The excluded ancestor that hides `id`, when `id` has no value and the nearest ancestor with a value excludes it. */
export function excludedBy(sel: FacetSelection, id: string): string | undefined {
  const a = sel[id] === undefined ? nearestSet(sel, id) : undefined;
  return a !== undefined && sel[a] === 'out' ? a : undefined;
}

/** True when `id` shows the faint inherited ✕ (see `excludedBy`). */
export const inheritedOut = (sel: FacetSelection, id: string): boolean => excludedBy(sel, id) !== undefined;

/** True when a descendant of `id` has a value (`state`, or any value when `state` is not given). */
export function setBelow(sel: FacetSelection, id: string, state?: FacetState): boolean {
  return Object.keys(sel).some((k) => under(k, id) && (state === undefined || sel[k] === state));
}

/** Checked when the node or its nearest set ancestor is included; mixed when only some descendants are. */
export function checkState(sel: FacetSelection, id: string): CheckState {
  if (sel[id] === 'in' || coveringAncestor(sel, id)) return 'checked';
  return setBelow(sel, id, 'in') ? 'mixed' : 'unchecked';
}

/** The selection without the included `id` and its included descendants. Excludes stay. */
function dropBranch(sel: FacetSelection, id: string): FacetSelection {
  return Object.fromEntries(Object.entries(sel).filter(([k, s]) => s !== 'in' || (k !== id && !under(k, id))));
}

/** When each child of the parent of `id` is included, the parent replaces them. */
function collapse(sel: FacetSelection, id: string): FacetSelection {
  const parentId = ancestorsOf(id).at(-1);
  const parent = parentId && parentId !== USAGE ? NODES.get(parentId) : undefined;
  // An excluded parent keeps its value: its included children are exceptions to it.
  if (!parent || sel[parent.id] === 'out' || !parent.children.every((c) => sel[c.id] === 'in')) return sel;
  return collapse({ ...dropBranch(sel, parent.id), [parent.id]: 'in' }, parent.id);
}

function check(sel: FacetSelection, id: string): FacetSelection {
  return collapse({ ...dropBranch(sel, id), [id]: 'in' }, id);
}

/** Unchecks `id`. Under a selected ancestor, the siblings on the path stay selected. */
function uncheck(sel: FacetSelection, id: string): FacetSelection {
  const anc = coveringAncestor(sel, id);
  const next = dropBranch(sel, id);
  if (!anc) return next;
  delete next[anc];
  const path = [...ancestorsOf(id), id];
  for (let i = path.indexOf(anc); i < path.length - 1; i++) {
    for (const c of NODES.get(path[i])?.children ?? []) if (c.id !== path[i + 1]) next[c.id] ??= 'in';
  }
  return next;
}

/**
 * The selection after a row control asks for `next` on node `id`. `'in'` selects the
 * whole branch (also from a mixed state); `undefined` unchecks it. `'out'` and the
 * removal of an `'out'` value change only that key (the include/exclude track).
 */
export function setNode(sel: FacetSelection, id: string, next: FacetState | undefined): FacetSelection {
  if (next === 'out' || sel[id] === 'out') {
    const rest = Object.fromEntries(Object.entries(sel).filter(([k]) => k !== id));
    // An included ancestor already covers an include here, so the key is not needed.
    if (next === 'in' && coveringAncestor(rest, id)) return rest;
    return next ? { ...rest, [id]: next } : rest;
  }
  const checked = checkState(sel, id) === 'checked';
  if (checked === (next === 'in')) return sel;
  return next === 'in' ? check(sel, id) : uncheck(sel, id);
}

/** The number of families in each node (`FamilyFacts.classes` holds the ancestors too). */
export function nodeCounts(classes: Iterable<Set<string>>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const set of classes) for (const id of set) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}
