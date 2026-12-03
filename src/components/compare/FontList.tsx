import { useId, useState } from 'react';
import type { VariableAxis } from '../../types';
import { COMPARE_MAX } from '../../lib/compareEntries';
import { readAxes } from '../../lib/fontAxes';
import type { AxisValues } from '../../lib/fontInstance';
import { GlyphsVaryNote } from '../axes/GlyphsVaryNote';
import { Dot } from './Dot';
import type { ComparedFont } from './types';
import { VersionEditor } from './VersionEditor';

/** The functions that change a version. `id` is the id of its row. */
export interface VersionActions {
  /** True if the page has the maximum of versions. */
  full: boolean;
  replace: (id: number, axes: AxisValues | undefined) => void;
  duplicate: (id: number, axis: VariableAxis) => void;
}

/** The buttons of a variable font, and its axis controls. */
function VersionControls({ font, actions, reasonId }: { font: ComparedFont; actions: VersionActions; reasonId: string }) {
  const [open, setOpen] = useState(false);
  const editorId = useId();
  const name = `${font.family} ${font.style}`;
  // A copy must be different, so it needs an axis with a range.
  const axis = readAxes(font.base).find((a) => a.minValue < a.maxValue);
  if (!axis) return null;
  // `aria-disabled` keeps the focus on the button after a click.
  return (
    <>
      <div className="version-actions">
        <button type="button" className="btn btn-ghost btn-sm" aria-expanded={open} aria-controls={editorId} aria-label={`Edit axes of ${name}`} onClick={() => setOpen(!open)}>
          Edit axes
        </button>
        <button
          type="button" className="btn btn-ghost btn-sm" aria-label={`Duplicate ${name}`}
          aria-disabled={actions.full} aria-describedby={actions.full ? reasonId : undefined}
          onClick={actions.full ? undefined : () => actions.duplicate(font.id, axis)}
        >
          Duplicate
        </button>
      </div>
      <div className="version-editor" id={editorId} role="group" aria-label={`Axes of ${name}`} hidden={!open}>
        {open && <VersionEditor font={font} onAxes={(axes) => actions.replace(font.id, axes)} />}
      </div>
    </>
  );
}

/** The list of the fonts: their visibility, and the controls of the variable fonts. */
export function FontList({ fonts, hidden, onToggle, actions }: {
  fonts: ComparedFont[];
  hidden: Set<number>;
  onToggle: (id: number) => void;
  actions: VersionActions;
}) {
  const reasonId = useId();
  return (
    <section className="sec" aria-labelledby="cmp-fonts">
      <h3 className="sec-title" id="cmp-fonts">Fonts</h3>
      <ul className="font-list">
        {fonts.map((f, i) => (
          <li key={f.id}>
            <label className="check">
              <input type="checkbox" checked={!hidden.has(f.id)} onChange={() => onToggle(f.id)} />
              <Dot color={f.color} />
              <span className="fam">{f.family}</span>
              <span className="sty">{f.style}{f.variable ? ' · Variable' : ''}</span>
            </label>
            {f.variable && <VersionControls font={f} actions={actions} reasonId={reasonId} />}
            {/* One note for each file, at its first version. */}
            {fonts.findIndex((o) => o.base === f.base) === i && <GlyphsVaryNote font={f.base} />}
          </li>
        ))}
      </ul>
      {actions.full && fonts.some((f) => f.variable) && <p className="hint" id={reasonId}>Compare has {COMPARE_MAX} styles, which is the maximum.</p>}
    </section>
  );
}
