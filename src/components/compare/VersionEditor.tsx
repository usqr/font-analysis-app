import { useMemo } from 'react';
import { allAxisValues, canonicalAxes, type AxisValues } from '../../lib/fontInstance';
import { readAxes, readInstances } from '../../lib/fontAxes';
import { AxisControls, type AxisState } from '../axes/AxisControls';
import type { ComparedFont } from './types';

/** The axis controls of one version. `onAxes` gets the values in the form of `canonicalAxes`. */
export function VersionEditor({ font, onAxes }: { font: ComparedFont; onAxes: (axes: AxisValues | undefined) => void }) {
  const { base } = font;
  const list = useMemo(() => readAxes(base), [base]);
  const instances = useMemo(() => readInstances(base), [base]);
  const values = allAxisValues(base, font.axes);
  const set = (next: AxisValues) => onAxes(canonicalAxes(base, next));
  const axes: AxisState = {
    list, values,
    onChange: (tag, value) => set({ ...values, [tag]: value }),
    onSet: set,
    onReset: () => set({}),
  };
  return <AxisControls axes={axes} instances={instances} />;
}
