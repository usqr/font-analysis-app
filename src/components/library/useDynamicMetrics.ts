import { useMemo } from 'react';
import { facetedMetrics } from '../../lib/filters/facets';
import type { Extents } from '../../lib/filters/metrics';
import type { FamilyFacts, Filters } from '../../lib/filters/model';

/** Metric extents and values over the families that the other filters let through. */
export function useDynamicMetrics(facts: Map<string, FamilyFacts>, filters: Filters, globalExt: Extents) {
  return useMemo(() => facetedMetrics(facts.values(), filters, globalExt), [facts, filters, globalExt]);
}
