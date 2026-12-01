import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { FacetControlProps } from './FacetControl';
import { Icon } from '../ui/Icon';

/**
 * The include/exclude control (T-010 design B).
 * The checkbox includes the value. The ✕ button at the end excludes it (`aria-pressed`).
 * The ✕ shows on hover and focus, while the value is excluded, and always on touch screens.
 * Under an excluded ancestor, the ✕ shows faintly. The X key on a focused checkbox or ✕ toggles the exclusion.
 */
export function FacetToggle({ label, name = label, note, state, onChange, prefix, className = 'chip', mixed = false, inheritedOut = false }: FacetControlProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);
  const out = state === 'out';
  const toggleOut = () => onChange(out ? undefined : 'out');
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== 'x' || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    toggleOut();
  };
  const cls = `facet-toggle${className.includes('chip') ? ' is-chip' : ''}${out ? ' is-out' : ''}${inheritedOut ? ' is-inh-out' : ''}`;
  return (
    // The span only catches the X key of the two controls inside it.
    <span className={cls} onKeyDown={onKeyDown}>
      <label className={className}>
        <input
          ref={ref} type="checkbox" aria-keyshortcuts="x" aria-label={name} aria-description={note} checked={state === 'in'}
          onChange={() => onChange(state === 'in' ? undefined : 'in')}
        />
        <span>{prefix}{label}</span>
      </label>
      <button
        type="button" className="facet-x" aria-pressed={out} aria-keyshortcuts="x"
        aria-label={`Exclude ${name}`} aria-description={note} title={`Exclude ${label} (X)`} onClick={toggleOut}
      >
        <Icon name="x" />
      </button>
    </span>
  );
}
