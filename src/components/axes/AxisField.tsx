import { useState, type CSSProperties } from 'react';
import type { VariableAxis } from '../../types';
import { getAxisInfo } from '../../lib/axisDescriptions';
import { parseAxisInput } from '../../lib/axisInput';
import { pctOf, round2 } from '../../lib/format';
import { Icon } from '../ui/Icon';

/** The number field commits on Enter and on blur. Text that is not a number restores the last value. */
function AxisNumber({ axis, label, value, onChange }: {
  axis: VariableAxis;
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const v = parseAxisInput(draft, axis);
    if (v !== null) onChange(v);
  };
  return (
    <input
      className="num" type="text" inputMode={axis.minValue < 0 ? 'text' : 'decimal'} autoComplete="off" aria-label={label}
      value={draft ?? String(round2(value))}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}
    />
  );
}

/** One axis: the slider with a mark at the default, the number field, and the reset button. */
export function AxisField({ axis, value, onChange }: { axis: VariableAxis; value: number; onChange: (value: number) => void }) {
  const info = getAxisInfo(axis.tag, axis.name);
  const { minValue: min, maxValue: max, defaultValue } = axis;
  const style = { '--p': pctOf(value, min, max), '--d': pctOf(defaultValue, min, max) } as CSSProperties;
  return (
    <div className="axis-ctl">
      <div className="axis-head">
        <span title={info.description}><b>{info.name}</b> · <span className="mono">{axis.tag}</span></span>
        <AxisNumber axis={axis} label={`${info.name} (${axis.tag}) value`} value={value} onChange={onChange} />
        <button
          type="button" className="icon-btn" aria-label={`Reset ${info.name}`} title={`Reset ${info.name}`}
          disabled={round2(value) === round2(defaultValue)} onClick={() => onChange(defaultValue)}
        >
          <Icon name="reset" />
        </button>
      </div>
      <input
        className="slider" type="range" min={min} max={max} step={max - min <= 10 ? 0.01 : 1} value={value} style={style}
        aria-label={`${info.name} (${axis.tag})`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
