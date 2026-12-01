// The category node of a whole family, for the Library tile and the Analyze header.
// Pure functions, so `node --test` runs them.
import type { StoredFontMeta } from '../../types';
import { resolveCategory } from '../extendedTags';
import { classifyFamily, tileNode } from './taxonomy';

/** The font that stands for the family in metrics and categories: the upright regular. */
export function regularOf(fonts: StoredFontMeta[]): StoredFontMeta {
  return fonts.find((f) => f.weight >= 380 && f.weight <= 420 && f.style === 'normal')
    ?? fonts.find((f) => f.style === 'normal') ?? fonts[0];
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
