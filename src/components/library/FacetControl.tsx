import { useEffect, useRef, type ReactNode } from 'react';
import type { FacetState } from '../../lib/libraryFilters';

/**
 * Props of one facet value (a category or a script) in the sidebar.
 * - `id`: the facet key, for example `serif` or `Greek`.
 * - `state`: `'in'`, `'out'` or `undefined` (no filter).
 * - `onChange`: called with the next state. `undefined` clears the value.
 * - `prefix`: optional content before the label, for example a category dot.
 * - `className`: the chip class. The default is `chip`.
 * - `mixed`: a tree parent with only some children selected (an indeterminate checkbox).
 * - `inheritedOut`: the value has no state, and an excluded ancestor hides it (a faint ✕).
 * - `name`: the accessible name when `label` is not unique, for example `Serif › Humanist`.
 * - `note`: an accessible description, for example `Excluded by Serif`.
 */
export interface FacetControlProps {
  id: string;
  label: string;
  state: FacetState | undefined;
  onChange: (next: FacetState | undefined) => void;
  prefix?: ReactNode;
  className?: string;
  mixed?: boolean;
  inheritedOut?: boolean;
  name?: string;
  note?: string;
}

/** Render prop that draws one facet value. The include/exclude track supplies a three-state control. */
export type FacetControl = (props: FacetControlProps) => ReactNode;

/** The default control: a checkbox chip. It sets `'in'` or clears the value. */
export function CheckboxChip({ label, name, state, onChange, prefix, className = 'chip', mixed = false }: FacetControlProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <label className={className}>
      <input ref={ref} type="checkbox" aria-label={name} checked={state === 'in'} onChange={() => onChange(state === 'in' ? undefined : 'in')} />
      <span>{prefix}{label}</span>
    </label>
  );
}
