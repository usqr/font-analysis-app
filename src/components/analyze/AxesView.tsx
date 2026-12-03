import { useState } from 'react';
import type { FontData, VariableAxis } from '../../types';
import { getAxisInfo } from '../../lib/axisDescriptions';
import { sweepSummary, type SweepMetric, type SweepPoint } from '../../lib/axisSweep';
import { readAxes } from '../../lib/fontAxes';
import { allAxisValues, type AxisValues } from '../../lib/fontInstance';
import { round2, signedFixed } from '../../lib/format';
import { SweepChart } from './SweepChart';
import { useAxisSweep } from './useAxisSweep';

interface MetricDef { id: SweepMetric; name: string; detail: string; decimals: number }

const METRICS: MetricDef[] = [
  { id: 'contrast', name: 'Contrast', detail: 'ratio of "o"', decimals: 2 },
  { id: 'weight', name: 'Weight', detail: 'filled part of "o"', decimals: 3 },
  { id: 'xHeight', name: 'X-height', detail: 'font units', decimals: 0 },
  { id: 'width', name: 'Width', detail: 'width to height of "o"', decimals: 3 },
  { id: 'spacing', name: 'Spacing', detail: 'text width to "M"', decimals: 2 },
];

interface RowData { def: MetricDef; summary: ReturnType<typeof sweepSummary> }

const axisLabel = (a: VariableAxis) => `${getAxisInfo(a.tag, a.name).name} (${a.tag})`;

/** The text of a chart for screen readers. The range is not complete before the sweep ends. */
function chartLabel({ def, summary }: RowData, axis: VariableAxis, busy: boolean): string {
  const start = `${def.name} across ${axisLabel(axis)} from ${round2(axis.minValue)} to ${round2(axis.maxValue)}: `;
  if (busy) return `${start}not ready`;
  if (!summary) return `${start}no value`;
  return `${start}minimum ${summary.min.toFixed(def.decimals)}, maximum ${summary.max.toFixed(def.decimals)}`;
}

/** The cells of one metric: "…" before the sweep ends, "–" for no value. */
function cells({ def, summary }: RowData, busy: boolean): string[] {
  if (busy || !summary) return Array<string>(3).fill(busy ? '…' : '–');
  return [summary.min.toFixed(def.decimals), summary.max.toFixed(def.decimals), signedFixed(summary.change, def.decimals)];
}

function SweepTable({ rows, busy }: { rows: RowData[]; busy: boolean }) {
  return (
    <table className="sweep-table" aria-label="Metrics across the axis">
      <thead>
        <tr><th scope="col">Metric</th><th scope="col">Minimum</th><th scope="col">Maximum</th><th scope="col">Change</th></tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.def.id}>
            <th scope="row">{row.def.name}</th>
            {cells(row, busy).map((text, i) => <td key={i}>{text}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Results({ points, busy, axis, value }: { points: SweepPoint[]; busy: boolean; axis: VariableAxis; value: number }) {
  const rows = METRICS.map((def) => ({ def, summary: sweepSummary(points, def.id) }));
  return (
    <>
      <div className="sweeps">
        {rows.map((row) => (
          <figure key={row.def.id} className="sweep">
            <figcaption>{row.def.name} · {row.def.detail}</figcaption>
            <SweepChart
              label={chartLabel(row, axis, busy)} points={points} metric={row.def.id} axis={axis} value={value}
              range={row.summary} format={(v) => v.toFixed(row.def.decimals)}
            />
          </figure>
        ))}
      </div>
      <SweepTable rows={rows} busy={busy} />
    </>
  );
}

function statusText(busy: boolean, error: string | null): string {
  if (busy) return 'Measuring the axis…';
  return error === null ? 'The results are ready.' : '';
}

/** The metrics of a variable font across one axis. The other axes keep their values. */
export function AxesView({ fontData, axisValues }: { fontData: FontData; axisValues: AxisValues }) {
  const [tag, setTag] = useState('');
  const axes = readAxes(fontData.font);
  const axis = axes.find((a) => a.tag === tag) ?? axes[0];
  const { points, busy, error } = useAxisSweep(fontData, axis.tag, axisValues);
  return (
    // A Tab stop, so that the keyboard can scroll it.
    <div className="axes-view" data-testid="axes-view" role="region" aria-label="Axis analysis" tabIndex={0} aria-busy={busy}>
      <div className="axes-head">
        <label className="axis-inst">
          Axis
          <select className="select" value={axis.tag} onChange={(e) => setTag(e.target.value)}>
            {axes.map((a) => <option key={a.tag} value={a.tag}>{axisLabel(a)}</option>)}
          </select>
        </label>
        <p className="axes-status" role="status">{statusText(busy, error)}</p>
      </div>
      {error !== null && <p className="start-error" role="alert">{`The axis analysis did not finish. ${error}`.trim()}</p>}
      {(error === null || points.length > 0) && (
        <Results points={points} busy={busy} axis={axis} value={allAxisValues(fontData.font, axisValues)[axis.tag]} />
      )}
    </div>
  );
}
