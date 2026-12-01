// Category tree of the library filters (approved in .sdd/artifacts/taxonomy.md, T-004).
// Node ids are paths (`serif`, `serif/slab`, `usage/text`). Pure functions, so `node --test` runs them.
import type { FontCategory, FontMetrics, StoredFontMeta } from '../../types';
import type { ResolvedCategory } from '../extendedTags';

export interface TaxNode {
  id: string;
  label: string;
  /** CSS color token. Children use the token of their top-level node. */
  color: string;
  children: TaxNode[];
}

const node = (id: string, label: string, color: string, children: TaxNode[] = []): TaxNode => ({ id, label, color, children });
const leaves = (parent: string, color: string, list: [string, string][]) =>
  list.map(([id, label]) => node(`${parent}/${id}`, label, color));

const SERIF = 'var(--cat-serif)';
const SLAB = 'var(--cat-slab)';
const SANS = 'var(--cat-sans)';
const SCRIPT = 'var(--cat-script)';
const DISPLAY = 'var(--cat-display)';

/** The tree. The `usage` node holds tags that combine with the other nodes. */
export const TAXONOMY: TaxNode[] = [
  node('serif', 'Serif', SERIF, [
    ...leaves('serif', SERIF, [['humanist', 'Humanist'], ['garalde', 'Garalde'], ['transitional', 'Transitional'], ['didone', 'Didone']]),
    node('serif/slab', 'Slab', SLAB, leaves('serif/slab', SLAB, [['clarendon', 'Clarendon'], ['geometric', 'Geometric'], ['humanist', 'Humanist']])),
  ]),
  node('sans', 'Sans', SANS, leaves('sans', SANS, [
    ['grotesque', 'Grotesque'], ['neo-grotesque', 'Neo-grotesque'], ['geometric', 'Geometric'], ['humanist', 'Humanist'], ['rounded', 'Rounded'],
  ])),
  node('glyphic', 'Glyphic', 'var(--cat-glyphic, var(--cat-sans))'),
  node('script', 'Script', SCRIPT, leaves('script', SCRIPT, [['formal', 'Formal'], ['informal', 'Informal / Handwritten'], ['upright', 'Upright']])),
  node('blackletter', 'Blackletter', 'var(--cat-blackletter, var(--cat-display))'),
  node('display', 'Display', DISPLAY, leaves('display', DISPLAY, [
    ['stencil', 'Stencil'], ['inline-shaded', 'Inline / Shaded'], ['pixel', 'Pixel'], ['woodtype', 'Woodtype'], ['brush', 'Brush'],
  ])),
  node('monospace', 'Monospace', 'var(--cat-mono)'),
  node('usage', 'Usage', 'var(--cat-usage, currentColor)', [
    node('usage/text', 'Text', 'var(--cat-text, currentColor)'),
    node('usage/color', 'Color', 'var(--cat-color, currentColor)'),
  ]),
];

/** Google tag path prefixes (`families.csv`) for each node. T-005 keeps only tags with a score of 50 or more. */
const TAG_NODES: [string, string][] = [
  ['/Serif/Humanist Venetian', 'serif/humanist'],
  ['/Serif/Old Style Garalde', 'serif/garalde'],
  ['/Serif/Transitional', 'serif/transitional'],
  ['/Serif/Scotch', 'serif/transitional'],
  ['/Serif/Didone', 'serif/didone'],
  ['/Serif/Modern', 'serif/didone'],
  ['/Serif/Fat Face', 'serif/didone'],
  ['/Serif/', 'serif'],
  ['/Slab/Clarendon', 'serif/slab/clarendon'],
  ['/Slab/Geometric', 'serif/slab/geometric'],
  ['/Slab/Humanist', 'serif/slab/humanist'],
  ['/Slab/', 'serif/slab'],
  ['/Sans/Grotesque', 'sans/grotesque'],
  ['/Sans/Neo Grotesque', 'sans/neo-grotesque'],
  ['/Sans/Geometric', 'sans/geometric'],
  ['/Sans/Superellipse', 'sans/geometric'],
  ['/Sans/Humanist', 'sans/humanist'],
  ['/Sans/Rounded', 'sans/rounded'],
  ['/Sans/Glyphic', 'glyphic'],
  ['/Sans/', 'sans'],
  ['/Script/Formal', 'script/formal'],
  ['/Script/Informal', 'script/informal'],
  ['/Script/Handwritten', 'script/informal'],
  ['/Script/Upright Script', 'script/upright'],
  ['/Script/', 'script'],
  ['/Theme/Blackletter', 'blackletter'],
  ['/Theme/Stencil', 'display/stencil'],
  ['/Theme/Inline', 'display/inline-shaded'],
  ['/Theme/Shaded', 'display/inline-shaded'],
  ['/Theme/Pixel', 'display/pixel'],
  ['/Theme/Woodtype', 'display/woodtype'],
  ['/Theme/Tuscan', 'display/woodtype'],
  ['/Theme/Brush', 'display/brush'],
  ['/Monospace/Monospace', 'monospace'],
];

/** `METADATA.pb` values (category, stroke, classifications) for each node. */
const META_NODES: Record<string, string> = {
  SERIF: 'serif', SLAB_SERIF: 'serif/slab', SANS_SERIF: 'sans',
  HANDWRITING: 'script', DISPLAY: 'display', MONOSPACE: 'monospace',
};

const CATEGORY_NODES: Record<string, string> = {
  'serif': 'serif', 'sans-serif': 'sans', 'monospace': 'monospace', 'display': 'display', 'script': 'script',
};

const NOT_TEXT_TAGS = ['/Script/', '/Theme/', '/Special use/'];
const NOT_TEXT_META = ['DISPLAY', 'HANDWRITING', 'SYMBOLS', 'MONOSPACE'];
const EASY_READING = '/Purpose/Easy Reading';

/** Rules of the "Text" usage tag, on the regular style. Contrast is thin/thick (1 = monoline). */
export const TEXT_RULES = { contrastMin: 0.25, xHeight: [0.4, 0.58], weight: [0.25, 0.48], stylesMin: 4 } as const;

/**
 * The `METADATA.pb` value of a class tag, or undefined for a Google tag path.
 * Accepted forms: `SERIF`, `category:SERIF`, `stroke=SLAB_SERIF`, `meta/classifications/DISPLAY`.
 */
export function metaValue(tag: string): string | undefined {
  if (tag.startsWith('/')) return undefined;
  const value = tag.split(/[:=/]/).pop() ?? '';
  return /^[A-Z_]+$/.test(value) ? value : undefined;
}

/** The parent ids of a node id, from the top: `serif/slab/clarendon` → `serif`, `serif/slab`. */
export function ancestorsOf(id: string): string[] {
  const parts = id.split('/');
  return parts.slice(1).map((_, i) => parts.slice(0, i + 1).join('/'));
}

const topOf = (id: string) => id.split('/')[0];

function nodesFromTags(tags: string[]): Set<string> {
  const out = new Set<string>();
  for (const tag of tags) {
    const meta = metaValue(tag);
    const id = meta ? META_NODES[meta] : TAG_NODES.find(([prefix]) => tag.startsWith(prefix))?.[1];
    if (id) out.add(id);
  }
  return out;
}

/** The number of styles: weights × (normal, italic). A `wght` axis gives each step of 100 in its range. */
export function styleCount(fonts: StoredFontMeta[]): number {
  const weights = new Set(fonts.map((f) => f.weight));
  for (const f of fonts) {
    const wght = f.variableAxes?.find((a) => a.tag === 'wght');
    for (let w = 100; wght && w <= 900; w += 100) if (w >= wght.minValue && w <= wght.maxValue) weights.add(w);
  }
  const slopes = new Set(fonts.map((f) => (f.style === 'normal' ? 'normal' : 'italic')));
  return weights.size * slopes.size;
}

function hasItalic(fonts: StoredFontMeta[]): boolean {
  return fonts.some((f) => f.style !== 'normal' || !!f.variableAxes?.some((a) => a.tag === 'ital' || a.tag === 'slnt'));
}

const inBand = (v: number | null | undefined, [lo, hi]: readonly number[]) => v != null && v >= lo && v <= hi;

function textMetrics(m: FontMetrics | undefined): boolean {
  return !!m && m.contrast != null && m.contrast >= TEXT_RULES.contrastMin
    && inBand(m.xHeight, TEXT_RULES.xHeight) && inBand(m.weight, TEXT_RULES.weight);
}

/**
 * The category part of the Text rule. With class tags: a `METADATA` serif or sans
 * category (not stroke), and no display, script, symbol or monospace value or tag. Without tags
 * (local fonts): the resolved category.
 */
function textCategory(tags: string[], top: Set<string>): boolean {
  const meta = tags.flatMap((t) => metaValue(t) ?? []);
  if (!meta.length) return (top.has('serif') || top.has('sans')) && !['script', 'display', 'monospace', 'glyphic', 'blackletter'].some((n) => top.has(n));
  const category = tags.filter((t) => !t.startsWith('stroke')).flatMap((t) => metaValue(t) ?? []);
  if (!category.some((v) => v === 'SERIF' || v === 'SANS_SERIF')) return false;
  if (meta.some((v) => NOT_TEXT_META.includes(v))) return false;
  return !tags.some((t) => NOT_TEXT_TAGS.some((p) => t.startsWith(p)));
}

/** Monospace families are never Text, also with the Easy Reading tag (T-004 decision 4). */
function isText(fonts: StoredFontMeta[], tags: string[], top: Set<string>, metrics: FontMetrics | undefined): boolean {
  if (top.has('monospace')) return false;
  if (tags.some((t) => t.startsWith(EASY_READING))) return true;
  return textCategory(tags, top) && textMetrics(metrics) && styleCount(fonts) >= TEXT_RULES.stylesMin && hasItalic(fonts);
}

/** True when a font of the family has a color table (COLR, `SVG `, sbix, CBDT). */
export function isColorFamily(fonts: StoredFontMeta[]): boolean {
  return fonts.some((f) => !!f.colorFormats?.length);
}

/**
 * The node of the resolved category, when the tree uses it: without class tags
 * (local fonts), or after an outline correction or a user override.
 */
function resolvedNode(tags: string[], resolved: ResolvedCategory | undefined): string | undefined {
  if (!resolved?.category || (tags.length && resolved.origin === 'metadata')) return undefined;
  return CATEGORY_NODES[resolved.category];
}

const SERIF_SANS = ['serif', 'sans'];

/**
 * The test for the top-level nodes that the resolved node `cat` removes.
 * A user override removes each other top-level node. An outline correction
 * between serif and sans removes the other one of the two.
 */
function replacedTops(cat: string, origin: ResolvedCategory['origin']): (top: string) => boolean {
  if (origin === 'override') return (top) => top !== cat;
  if (origin === 'analysis' && SERIF_SANS.includes(cat)) return (top) => top !== cat && SERIF_SANS.includes(top);
  return () => false;
}

/**
 * Tree nodes from the class tags and the resolved category. Without class tags
 * (local fonts), only the resolved category gives nodes: the font stays at the
 * parent level.
 */
function treeNodes(tags: string[], resolved: ResolvedCategory | undefined): Set<string> {
  const ids = nodesFromTags(tags);
  const cat = resolvedNode(tags, resolved);
  if (!cat || !resolved) return ids;
  ids.add(cat);
  if (resolved.slab) ids.add('serif/slab');
  const replaced = replacedTops(cat, resolved.origin);
  return new Set([...ids].filter((id) => !replaced(topOf(id))));
}

/**
 * The tree nodes of a family, with their ancestors and the usage nodes.
 * `metrics` are the metrics of the regular style.
 */
export function classifyFamily(fonts: StoredFontMeta[], resolved: ResolvedCategory | undefined, metrics: FontMetrics | undefined): Set<string> {
  const tags = [...new Set(fonts.flatMap((f) => f.classTags ?? []))];
  const ids = treeNodes(tags, resolved);
  const top = new Set([...ids].map(topOf));
  if (isText(fonts, tags, top, metrics)) ids.add('usage/text');
  if (isColorFamily(fonts)) ids.add('usage/color');
  for (const id of [...ids]) for (const a of ancestorsOf(id)) ids.add(a);
  return ids;
}

/** All nodes of the tree, depth first. */
export function allNodes(nodes: TaxNode[] = TAXONOMY): TaxNode[] {
  return nodes.flatMap((n) => [n, ...allNodes(n.children)]);
}

/** The top-level tree nodes in the order of the tile label: the most specific kind first. */
const TILE_ORDER = ['monospace', 'blackletter', 'script', 'glyphic', 'display', 'serif', 'sans'];

/**
 * The tree node that the tile shows as the family category, from the family classes
 * (`classifyFamily`), so that the tile and the Category filter always agree.
 * The node of the resolved category comes first when the family has it. A serif with
 * the slab node shows `serif/slab`. Undefined when the family has no tree node.
 */
export function tileNode(classes: Set<string>, resolved: ResolvedCategory | undefined): string | undefined {
  const own = resolved?.category && CATEGORY_NODES[resolved.category];
  const top = own && classes.has(own) ? own : TILE_ORDER.find((id) => classes.has(id));
  return top === 'serif' && classes.has('serif/slab') ? 'serif/slab' : top;
}

/** The file category of a tree node (`serif/slab` → `serif`), for the category menu. Undefined for glyphic and blackletter. */
export function nodeCategory(id: string | undefined): FontCategory | undefined {
  const top = id && topOf(id);
  return (Object.keys(CATEGORY_NODES) as FontCategory[]).find((c) => CATEGORY_NODES[c] === top);
}
