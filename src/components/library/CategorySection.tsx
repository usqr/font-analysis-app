import { useMemo } from 'react';
import { nodeCounts, type FamilyFacts, type Filters } from '../../lib/libraryFilters';
import { TAXONOMY } from '../../lib/filters/taxonomy';
import { CategoryTree } from './CategoryTree';
import { CheckboxChip, type FacetControl } from './FacetControl';

const TREE = TAXONOMY.filter((n) => n.id !== 'usage');
const USAGE = TAXONOMY.find((n) => n.id === 'usage')?.children ?? [];

/** The Category tree and the Usage group (Text, Color). Each row shows the number of families in the library. */
export function CategorySection({ cats, update, facts, Control = CheckboxChip }: {
  cats: Filters['cats'];
  update: (fn: (f: Filters) => Filters) => void;
  facts: Map<string, FamilyFacts>;
  Control?: FacetControl;
}) {
  const counts = useMemo(() => nodeCounts([...facts.values()].map((f) => f.classes)), [facts]);
  const tree = { cats, update, counts, Control };
  return (
    <>
      <section className="fgroup" aria-labelledby="g-cat">
        <h3 className="group-title" id="g-cat">Category</h3>
        <CategoryTree label="Category" nodes={TREE} {...tree} />
      </section>
      <section className="fgroup" aria-labelledby="g-usage">
        <h3 className="group-title" id="g-usage">Usage</h3>
        <CategoryTree label="Usage" nodes={USAGE} {...tree} />
      </section>
    </>
  );
}
