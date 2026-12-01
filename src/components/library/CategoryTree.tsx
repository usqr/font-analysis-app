import { useState, type CSSProperties } from 'react';
import { checkState, excludedBy, nodeLabel, setBelow, setNode, type Filters } from '../../lib/libraryFilters';
import type { TaxNode } from '../../lib/filters/taxonomy';
import { CheckboxChip, type FacetControl } from './FacetControl';
import { Icon } from '../ui/Icon';

interface TreeProps {
  nodes: TaxNode[];
  cats: Filters['cats'];
  counts: Map<string, number>;
  update: (fn: (f: Filters) => Filters) => void;
  Control: FacetControl;
}

/** Nodes with an included or excluded node under them start open, so a restored selection is visible. */
function initialOpen(nodes: TaxNode[], cats: Filters['cats']): Set<string> {
  const open = new Set<string>();
  const walk = (list: TaxNode[]) => list.forEach((n) => {
    if (setBelow(cats, n.id)) open.add(n.id);
    walk(n.children);
  });
  walk(nodes);
  return open;
}

function TreeRow({ node, open, onOpen, ...props }: TreeProps & { node: TaxNode; open: Set<string>; onOpen: (id: string) => void }) {
  const { cats, counts, update, Control } = props;
  const state = checkState(cats, node.id);
  // A checked parent with an excluded node under it shows as mixed too.
  const mixed = state === 'mixed' || (state === 'checked' && setBelow(cats, node.id, 'out'));
  const by = excludedBy(cats, node.id);
  const expanded = open.has(node.id);
  const hasChildren = node.children.length > 0;
  return (
    <li className="tree-item">
      <div className="tree-line">
        {hasChildren ? (
          <button type="button" className="icon-btn tree-twisty" aria-expanded={expanded} aria-label={`${node.label} subcategories`} onClick={() => onOpen(node.id)}>
            <Icon name="chev" />
          </button>
        ) : <span className="tree-twisty" aria-hidden="true" />}
        <Control
          id={node.id} label={node.label} name={nodeLabel(node.id)} className="tree-check" mixed={mixed}
          inheritedOut={by !== undefined} note={by && `Excluded by ${nodeLabel(by)}`}
          state={cats[node.id] === 'out' ? 'out' : state === 'checked' ? 'in' : undefined}
          onChange={(next) => update((f) => ({ ...f, cats: setNode(f.cats, node.id, next) }))}
          prefix={<span className="cat-dot" style={{ '--c': node.color } as CSSProperties} />}
        />
        <span className="tree-count">{counts.get(node.id) ?? 0}</span>
      </div>
      {hasChildren && expanded && (
        <ul className="tree-list" role="group" aria-label={`${node.label} subcategories`}>
          {node.children.map((c) => <TreeRow key={c.id} node={c} open={open} onOpen={onOpen} {...props} />)}
        </ul>
      )}
    </li>
  );
}

/** A checkbox tree. A parent selects its whole branch, and it is mixed when only some children are selected. */
export function CategoryTree({ label, Control = CheckboxChip, ...props }: Omit<TreeProps, 'Control'> & { label: string; Control?: FacetControl }) {
  const [open, setOpen] = useState(() => initialOpen(props.nodes, props.cats));
  const toggleOpen = (id: string) => setOpen((s) => {
    const next = new Set(s);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  return (
    <ul className="tree-list tree-root" aria-label={label}>
      {props.nodes.map((n) => <TreeRow key={n.id} node={n} open={open} onOpen={toggleOpen} Control={Control} {...props} />)}
    </ul>
  );
}
