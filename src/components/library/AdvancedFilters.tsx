import { LATIN_ONLY, METRICS, setFacet, type Extents, type FamilyFacts, type Filters, type MetricKey } from '../../lib/libraryFilters';
import { HistogramFilter } from '../HistogramFilter';
import { CheckboxChip, type FacetControl } from './FacetControl';
import { useDynamicMetrics } from './useDynamicMetrics';

type Update = (fn: (f: Filters) => Filters) => void;

function ScriptSection({ selected, scripts, update, Control }: {
  selected: Filters['scripts']; scripts: string[]; update: Update; Control: FacetControl;
}) {
  return (
    <section className="fgroup" aria-labelledby="g-req">
      <h3 className="group-title" id="g-req">Scripts</h3>
      <div className="chips">
        {scripts.map((s) => (
          <Control
            key={s} id={s} label={s} state={selected[s]} className="chip chip-sm"
            onChange={(next) => update((f) => ({ ...f, scripts: setFacet(f.scripts, s, next) }))}
          />
        ))}
      </div>
    </section>
  );
}

export function AdvancedFilters({ facts, filters, update, extents, values, scripts, metricsPending, Control = CheckboxChip }: {
  facts: Map<string, FamilyFacts>;
  filters: Filters;
  update: Update;
  extents: Extents;
  values: Record<MetricKey, number[]>;
  scripts: string[];
  metricsPending: boolean;
  Control?: FacetControl;
}) {
  const dynamic = useDynamicMetrics(facts, filters, extents);
  return (
    <div className="adv-body">
      {metricsPending && <p className="adv-note"><span className="spinner" aria-hidden="true" />Computing font metrics…</p>}
      {METRICS.map(({ key, label }) => {
        const ext = extents[key];
        if (!ext) return null;
        return (
          <HistogramFilter
            key={key} label={label} facet={dynamic[key]} all={{ extent: ext, values: values[key] }} stored={filters.ranges[key]}
            onChange={(r) => update((f) => ({ ...f, ranges: { ...f.ranges, [key]: r } }))}
          />
        );
      })}
      <ScriptSection selected={filters.scripts} scripts={[LATIN_ONLY, ...scripts]} update={update} Control={Control} />
    </div>
  );
}
