import { useMemo } from 'react';
import type { FontFamily, StoredFontMeta } from '../../types';
import { resolveCategory, type ResolvedCategory } from '../../lib/extendedTags';
import { metricExtents, METRICS, type FamilyFacts, type MetricKey } from '../../lib/libraryFilters';
import { classifyFamily } from '../../lib/filters/taxonomy';

const SCRIPT_ORDER = ['Latin Extended', 'Cyrillic', 'Greek', 'Arabic', 'Hebrew', 'Devanagari',
  'Bengali', 'Tamil', 'Telugu', 'Thai', 'Georgian', 'Armenian', 'CJK', 'Hangul', 'Japanese Kana', 'Vietnamese'];

/** The font that stands for the family in metrics and categories: the upright regular. */
function regularOf(fonts: StoredFontMeta[]): StoredFontMeta {
  return fonts.find((f) => f.weight >= 380 && f.weight <= 420 && f.style === 'normal')
    ?? fonts.find((f) => f.style === 'normal') ?? fonts[0];
}

function scriptsOf(fonts: StoredFontMeta[]): Set<string> {
  const out = new Set<string>();
  for (const f of fonts) for (const s of f.scriptSupport ?? []) out.add(s);
  return out;
}

function factsOf(fam: FontFamily, classes: Set<string>, starred: boolean): FamilyFacts {
  const fonts = fam.fonts;
  const metrics = regularOf(fonts)?.metrics;
  return {
    name: fam.familyName,
    starred,
    sources: fam.sources ?? [fam.source ?? 'local'],
    variable: !!fam.hasVariable,
    styleCount: fonts.length,
    axisCount: Math.max(0, ...fonts.map((f) => f.variableAxes?.length ?? 0)),
    metrics,
    scripts: scriptsOf(fonts),
    latinOnly: !fonts.some((f) => !f.scriptSupport || f.scriptSupport.some((s) => s !== 'Basic Latin')),
    classes,
  };
}

/**
 * Per-family data for the filters. `resolved` and `classes` change only with the
 * families or the tag mode, so a star change does not re-render the tiles and
 * does not classify the families again.
 */
export function useFamilyFacts(families: FontFamily[], extended: boolean, isStarred: (name: string) => boolean) {
  const resolved = useMemo(() => {
    const map = new Map<string, ResolvedCategory>();
    for (const fam of families) map.set(fam.familyName, resolveCategory(regularOf(fam.fonts), fam.fonts, extended));
    return map;
  }, [families, extended]);

  const classes = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const fam of families) map.set(fam.familyName, classifyFamily(fam.fonts, resolved.get(fam.familyName), regularOf(fam.fonts)?.metrics));
    return map;
  }, [families, resolved]);

  const facts = useMemo(() => {
    const map = new Map<string, FamilyFacts>();
    for (const fam of families) map.set(fam.familyName, factsOf(fam, classes.get(fam.familyName) ?? new Set(), isStarred(fam.familyName)));
    return map;
  }, [families, classes, isStarred]);

  const metricsData = useMemo(() => {
    const all = families.map((fam) => regularOf(fam.fonts)?.metrics);
    const values = Object.fromEntries(METRICS.map(({ key }) => [key, all.flatMap((m) => (m?.[key] != null ? [m[key]] : []))])) as Record<MetricKey, number[]>;
    return { extents: metricExtents(all), values };
  }, [families]);

  const scripts = useMemo(() => {
    const present = scriptsOf(families.flatMap((f) => f.fonts));
    return SCRIPT_ORDER.filter((s) => present.has(s));
  }, [families]);

  return { resolved, facts, scripts, ...metricsData };
}
