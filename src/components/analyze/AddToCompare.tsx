import { useId, useState } from 'react';
import type { Font } from 'opentype.js';
import type { StoredFontMeta } from '../../types';
import { addState, COMPARE_MAX, readStoredEntries, setEntry, writeStoredEntries } from '../../lib/compareEntries';
import { versionEntry } from '../../lib/comparedFont';
import type { AxisValues } from '../../lib/fontInstance';
import type { LibraryFont } from './useLibraryFont';

interface Version { font: Font; values: AxisValues }

/** Adds the shown version of a library font to the Compare tray. */
function AddButton({ meta, font, values }: Version & { meta: StoredFontMeta }) {
  const [list, setList] = useState(readStoredEntries);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const reasonId = useId();
  const entry = versionEntry(meta, font, values);
  const state = addState(list, entry.key);

  const add = () => {
    // Read again, because a different browser tab can change the tray.
    const current = readStoredEntries();
    const canAdd = addState(current, entry.key) === 'add';
    if (canAdd) writeStoredEntries(setEntry(current, entry, true));
    // A blocked storage does not keep the entry.
    const saved = readStoredEntries();
    setFailedKey(canAdd && addState(saved, entry.key) !== 'in' ? entry.key : null);
    setList(saved);
  };

  // `aria-disabled` keeps the focus on the button after a click.
  return (
    <>
      <button
        type="button" className="btn" aria-disabled={state !== 'add'} aria-describedby={state === 'full' ? reasonId : undefined}
        onClick={state === 'add' ? add : undefined}
      >
        {state === 'in' ? 'In Compare' : 'Add to Compare'}
      </button>
      {state === 'full' && <span className="action-note" id={reasonId}>Compare has {COMPARE_MAX} styles, which is the maximum.</span>}
      {failedKey === entry.key && <span className="action-note is-error" role="alert">The browser did not save the style.</span>}
    </>
  );
}

/** Shows the button only for a library font that is the font of the route. */
export function AddToCompare({ lib, fontId, ...version }: Version & { lib: LibraryFont | null; fontId: string | undefined }) {
  return lib && lib.meta.id === fontId ? <AddButton meta={lib.meta} {...version} /> : null;
}
