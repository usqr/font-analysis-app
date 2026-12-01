// The category node of a whole family, for the Library tile and the Analyze header.
// Pure functions, so `node --test` runs them.
import type { StoredFontMeta } from '../../types';
import { resolveCategory } from '../extendedTags';
import { classifyFamily, tileNode } from './taxonomy';

const byId = (a: StoredFontMeta, b: StoredFontMeta) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * The font that stands for the family in metrics and categories: the upright regular.
 * The result does not depend on the order of `fonts` (ties go to the lowest id), so the
 * Library and the Analyze view pick the same font.
 */
export function regularOf(fonts: StoredFontMeta[]): StoredFontMeta {
  const sorted = [...fonts].sort(byId);
  return sorted.find((f) => f.weight >= 380 && f.weight <= 420 && f.style === 'normal')
    ?? sorted.find((f) => f.style === 'normal') ?? sorted[0];
}

/**
 * The tree node that the Library tile shows for the family (`tileNode`).
 * `extended` is the "extended" tag mode. Undefined when the family has no tree node.
 */
export function familyCategoryNode(fonts: StoredFontMeta[], extended: boolean): string | undefined {
  if (fonts.length === 0) return undefined;
  const regular = regularOf(fonts);
  const resolved = resolveCategory(regular, fonts, extended);
  return tileNode(classifyFamily(fonts, resolved, regular.metrics), resolved);
}
