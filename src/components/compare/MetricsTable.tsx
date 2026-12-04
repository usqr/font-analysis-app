import { useState, type CSSProperties } from 'react';
import type { SweepPoint } from '../../lib/axisSweep';
import { cellDiff, compareRows, type CompareRow } from '../../lib/compareMetrics';
import { signedFixed, signedInt } from '../../lib/format';
import { Dot } from './Dot';
import type { ComparedFont } from './types';
import { useCompareAnalysis } from './useCompareAnalysis';

/** "…" before the font is measured, "–" for no value. */
function valueText(v: number | null, digits: number, ready: boolean): string {
  if (v === null) return ready ? '–' : '…';
  return digits === 0 ? signedInt(v) : v.toFixed(digits);
}

function Cell({ row, i, base, upm, ready }: { row: CompareRow; i: number; base: number; upm: number[]; ready: boolean }) {
  const diff = cellDiff(row, i, base, upm);
  return (
    <>
      {valueText(row.values[i], row.digits, ready)}
      {diff !== null && <>{' '}<span className="diff">{signedFixed(diff, row.digits)}</span></>}
    </>
  );
}

function MetricsTable({ fonts, hidden, points, base }: {
  fonts: ComparedFont[];
  hidden: Set<number>;
  points: (SweepPoint['values'] | null)[];
  base: number;
}) {
  const off = (f: ComparedFont) => (hidden.has(f.id) ? 'is-off' : undefined);
  const upm = fonts.map((f) => f.upm);
  return (
    <table className="mtable" style={{ '--fonts': fonts.length } as CSSProperties}>
      <colgroup><col className="c-metric" />{fonts.map((f) => <col key={f.id} />)}</colgroup>
      <thead>
        <tr>
          <th scope="col">Metric</th>
          {fonts.map((f) => (
            <th key={f.id} scope="col" className={off(f)} title={`${f.family} ${f.style}`}>
              <span className="h-font"><Dot color={f.color} /><span>{f.family} {f.style}</span></span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {compareRows(fonts, points).map((row) => (
          <tr key={row.id}>
            <th scope="row">{row.name}</th>
            {fonts.map((f, i) => (
              <td key={f.id} className={off(f)}><Cell row={row} i={i} base={base} upm={upm} ready={points[i] !== null} /></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The table of the metrics, and the selection of the font that the differences refer to. */
export function MetricsSection({ fonts, hidden }: { fonts: ComparedFont[]; hidden: Set<number> }) {
  const [baseline, setBaseline] = useState<number | null>(null);
  const points = useCompareAnalysis(fonts);
  const base = fonts.findIndex((f) => f.id === baseline);
  // A removed baseline becomes "None", also if the font comes back later.
  if (baseline !== null && base < 0) setBaseline(null);
  return (
    <section className="sec" aria-labelledby="cmp-metrics">
      <h3 className="sec-title" id="cmp-metrics">Metrics</h3>
      <label className="baseline">
        Baseline
        <select className="select" value={base < 0 ? '' : fonts[base].id} onChange={(e) => setBaseline(e.target.value ? Number(e.target.value) : null)}>
          <option value="">None</option>
          {fonts.map((f) => <option key={f.id} value={f.id}>{f.family} {f.style}</option>)}
        </select>
      </label>
      {/* A Tab stop, so that the keyboard can scroll it. */}
      <div className="mtable-scroll" role="region" aria-labelledby="cmp-metrics" tabIndex={0}>
        <MetricsTable fonts={fonts} hidden={hidden} points={points} base={base} />
      </div>
      <p className="hint">Heights are in font units. They show no difference between fonts with different UPM values.</p>
    </section>
  );
}
