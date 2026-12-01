import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FontFamily } from '../../types';
import {
  DEFAULT_FILTERS, activeChips, matches, readStoredFilters, writeStoredFilters, type Filters,
} from '../../lib/libraryFilters';
import type { TagMode } from './FilterSidebar';
import { useFamilyFacts } from './useFamilyFacts';

const TAG_MODE_KEY = 'fa:tagMode';

export function readTagMode(): TagMode {
  try {
    return localStorage.getItem(TAG_MODE_KEY) === 'metadata' ? 'metadata' : 'extended';
  } catch {
    return 'extended';
  }
}

function writeTagMode(mode: TagMode) {
  try {
    localStorage.setItem(TAG_MODE_KEY, mode);
  } catch {
    // Storage can be blocked (private mode). The choice then lasts for this page only.
  }
}

/** The Library filters: the stored state, the tag mode, the family facts and the visible families. */
export function useLibraryFilters(families: FontFamily[], isStarred: (name: string) => boolean) {
  const [tagMode, setTagModeState] = useState<TagMode>(readTagMode);
  const [filters, setFilters] = useState<Filters>(readStoredFilters);
  useEffect(() => writeStoredFilters(filters), [filters]);

  const { resolved, facts, extents, values, scripts } = useFamilyFacts(families, tagMode === 'extended', isStarred);
  const visible = useMemo(
    () => families.filter((f) => matches(facts.get(f.familyName)!, filters, extents)),
    [families, facts, filters, extents],
  );
  const chips = useMemo(() => activeChips(filters, extents), [filters, extents]);

  const update = useCallback((fn: (f: Filters) => Filters) => setFilters(fn), []);
  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);
  const setTagMode = useCallback((mode: TagMode) => {
    setTagModeState(mode);
    writeTagMode(mode);
  }, []);

  return { tagMode, setTagMode, filters, update, resetFilters, visible, chips, resolved, facts, extents, values, scripts };
}
