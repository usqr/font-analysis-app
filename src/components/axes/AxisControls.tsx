import type { VariableAxis } from '../../types';
import { matchInstance, type NamedInstance } from '../../lib/fontAxes';
import type { AxisValues } from '../../lib/fontInstance';
import { AxisField } from './AxisField';

/** The axes of a variable font, their values, and the callbacks that change them. */
export interface AxisState {
  list: VariableAxis[];
  values: AxisValues;
  onChange: (tag: string, value: number) => void;
  /** Replaces all the values. */
  onSet: (values: AxisValues) => void;
  onReset: () => void;
}

const CUSTOM = -1;

function InstanceSelect({ axes, instances }: { axes: AxisState; instances: NamedInstance[] }) {
  const match = matchInstance(instances, axes.values, axes.list);
  const current = match === null ? CUSTOM : instances.findIndex((i) => i.name === match);
  return (
    <label className="axis-inst">
      Named instance
      <select className="select" value={current} onChange={(e) => axes.onSet(instances[Number(e.target.value)].values)}>
        {current === CUSTOM && <option value={CUSTOM} disabled>Custom</option>}
        {instances.map((inst, i) => <option key={i} value={i}>{inst.name}</option>)}
      </select>
    </label>
  );
}

/** The controls for the axes of a variable font. The values change the analysis and the views of all tabs. */
export function AxisControls({ axes, instances }: { axes: AxisState; instances: NamedInstance[] }) {
  return (
    <>
      {instances.length > 0 && <InstanceSelect axes={axes} instances={instances} />}
      {axes.list.map((a) => (
        <AxisField key={a.tag} axis={a} value={axes.values[a.tag] ?? a.defaultValue} onChange={(v) => axes.onChange(a.tag, v)} />
      ))}
      <button type="button" className="btn btn-ghost btn-sm axis-reset" onClick={axes.onReset}>
        Reset axes
      </button>
    </>
  );
}
