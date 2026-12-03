import { useId, useState } from 'react';
import type { Font } from 'opentype.js';
import type { StoredFontMeta } from '../../types';
import { addState, COMPARE_MAX, readStoredEntries, setEntry, writeStoredEntries } from '../../lib/compareEntries';
import { versionEntry } from '../../lib/comparedFont';
import type { AxisValues } from '../../lib/fontInstance';

/** Adds the shown version of a library font to the Compare tray. */
export function AddToCompare({ meta, font, values }: { meta: StoredFontMeta; font: Font; values: AxisValues }) {
  const [list, setList] = useState(readStoredEntries);
  const reasonId = useId();
  const entry = versionEntry(meta, font, values);
  const state = addState(list, entry.key);

  const add = () => {
    // Read again, because a different browser tab can change the tray.
    let next = readStoredEntries();
    if (addState(next, entry.key) === 'add') {
      next = setEntry(next, entry, true);
      writeStoredEntries(next);
    }
    setList(next);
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
    </>
  );
}
