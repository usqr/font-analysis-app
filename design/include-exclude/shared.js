/* PROTOTYPE (T-009) — throwaway. Shared data + polarity model for the include/exclude variants.
   Counts: Google tags CSV, score >= 50 (approximate; the real numbers come from T-003/T-006).
   Scripts: family counts from google-fonts-db.json scriptSupport. */

const TREE = [
  { id: 'serif', label: 'Serif', n: 147, kids: [
    { id: 'serif/humanist', label: 'Humanist', n: 32 },
    { id: 'serif/garalde', label: 'Garalde', n: 54 },
    { id: 'serif/transitional', label: 'Transitional', n: 140 },
    { id: 'serif/didone', label: 'Didone', n: 21, kids: [{ id: 'serif/didone/fatface', label: 'Fat Face', n: 8 }] },
    { id: 'serif/slab', label: 'Slab', n: 61, kids: [
      { id: 'serif/slab/clarendon', label: 'Clarendon', n: 17 },
      { id: 'serif/slab/geometric', label: 'Geometric', n: 13 },
      { id: 'serif/slab/humanist', label: 'Humanist', n: 31 },
    ] },
  ] },
  { id: 'sans', label: 'Sans', n: 1702, kids: [
    { id: 'sans/grotesque', label: 'Grotesque', n: 90 },
    { id: 'sans/neogrotesque', label: 'Neo-grotesque', n: 98 },
    { id: 'sans/geometric', label: 'Geometric', n: 121 },
    { id: 'sans/humanist', label: 'Humanist', n: 389 },
    { id: 'sans/rounded', label: 'Rounded', n: 88 },
  ] },
  { id: 'glyphic', label: 'Glyphic', n: 24 },
  { id: 'script', label: 'Script', n: 611, kids: [
    { id: 'script/formal', label: 'Formal', n: 70 },
    { id: 'script/informal', label: 'Informal / Handwritten', n: 455 },
    { id: 'script/upright', label: 'Upright', n: 86 },
  ] },
  { id: 'blackletter', label: 'Blackletter', n: 20 },
  { id: 'display', label: 'Display', n: 156, kids: [
    { id: 'display/stencil', label: 'Stencil', n: 13 },
    { id: 'display/inline', label: 'Inline / Shaded', n: 23 },
    { id: 'display/pixel', label: 'Pixel', n: 43 },
    { id: 'display/woodtype', label: 'Woodtype', n: 23 },
    { id: 'display/brush', label: 'Brush', n: 54 },
  ] },
  { id: 'mono', label: 'Monospace', n: 96 },
];
const USAGE = [{ id: 'usage/text', label: 'Text', n: 212 }, { id: 'usage/color', label: 'Color', n: 9 }];
const SCRIPTS = [
  ['Cyrillic', 326], ['Greek', 202], ['Vietnamese', 678], ['Japanese Kana', 116], ['CJK', 102],
  ['Hebrew', 72], ['Arabic', 70], ['Devanagari', 69], ['Hangul', 56], ['Thai', 36],
].map(([l, n]) => ({ id: 'script:' + l, label: l, n }));

/* A small sample of real families, to show what a selection matches. */
const SAMPLE = [
  ['EB Garamond', 'serif/garalde', 'Cyrillic Greek Vietnamese', 'text'],
  ['Lora', 'serif/transitional', 'Cyrillic Vietnamese', 'text'],
  ['Playfair Display', 'serif/didone', 'Cyrillic Vietnamese'],
  ['Abril Fatface', 'serif/didone/fatface', ''],
  ['Arvo', 'serif/slab/geometric', ''],
  ['Zilla Slab', 'serif/slab/humanist', ''],
  ['Work Sans', 'sans/grotesque', 'Vietnamese'],
  ['Inter', 'sans/neogrotesque', 'Cyrillic Greek Vietnamese', 'text'],
  ['Montserrat', 'sans/geometric', 'Cyrillic Vietnamese'],
  ['Open Sans', 'sans/humanist', 'Cyrillic Greek Hebrew Vietnamese', 'text'],
  ['Nunito', 'sans/rounded', 'Cyrillic Vietnamese'],
  ['Noto Sans JP', 'sans/humanist', 'Japanese Kana CJK Cyrillic'],
  ['Cinzel', 'glyphic', ''],
  ['Great Vibes', 'script/formal', 'Cyrillic Vietnamese'],
  ['Caveat', 'script/informal', 'Cyrillic'],
  ['Dancing Script', 'script/informal', 'Vietnamese'],
  ['UnifrakturMaguntia', 'blackletter', ''],
  ['Stardos Stencil', 'display/stencil', ''],
  ['Bungee Shade', 'display/inline', 'Vietnamese'],
  ['Silkscreen', 'display/pixel', ''],
  ['Rye', 'display/woodtype', ''],
  ['Nabla', 'display', 'Vietnamese', 'color'],
  ['JetBrains Mono', 'mono', 'Cyrillic Greek Vietnamese'],
  ['Noto Sans Arabic', 'sans/humanist', 'Arabic'],
].map(([name, node, scr, use]) => ({
  name, node, scripts: new Set(scr ? scr.split(' ').map((s) => s === 'Japanese' ? 'Japanese Kana' : s).filter((s) => s !== 'Kana') : []),
  usage: use ? 'usage/' + use : null,
}));

/* ---------- index ---------- */
const NODES = new Map();
(function walk(list, parent) {
  for (const n of list) { n.parent = parent; NODES.set(n.id, n); if (n.kids) walk(n.kids, n); }
})([...TREE, ...USAGE, ...SCRIPTS], null);
const isUnder = (id, anc) => id === anc || id.startsWith(anc + '/');
const pathLabel = (id) => { const out = []; for (let n = NODES.get(id); n; n = n.parent) out.unshift(n.label); return out.join(' › '); };
const groupOf = (id) => id.startsWith('script:') ? 'scripts' : id.startsWith('usage/') ? 'usage' : 'cats';

/* ---------- state: FacetSelection = { [id]: 'in' | 'out' } ---------- */
const sel = new Map();
const subs = [];
function setPol(id, pol) {
  if (pol) sel.set(id, pol); else sel.delete(id);
  // Whole-branch rule (T-007): an explicit value on a parent replaces its descendants' values.
  if (pol) for (const k of [...sel.keys()]) if (k !== id && isUnder(k, id) && sel.get(k) === pol) sel.delete(k);
  subs.forEach((f) => f());
}
const pol = (id) => sel.get(id) || null;
/* What the tree shows on a row: own value, or 'mixed' when only some descendants have a value. */
function shown(id) {
  const own = pol(id);
  for (let p = NODES.get(id).parent; p; p = p.parent) if (pol(p.id) && !own) return { pol: pol(p.id), inherited: true };
  if (own) return { pol: own };
  const desc = [...sel.keys()].filter((k) => k !== id && isUnder(k, id));
  return desc.length ? { pol: 'mixed' } : { pol: null };
}

/* ---------- matching: includes OR in a group, excludes AND NOT, the more specific node wins ---------- */
function deepest(ids, nodeId) {
  let best = null;
  for (const k of ids) if (isUnder(nodeId, k) && (!best || k.length > best.length)) best = k;
  return best;
}
function matchCats(nodeId) {
  const hit = deepest([...sel.keys()].filter((k) => groupOf(k) === 'cats'), nodeId);
  if (hit) return sel.get(hit) === 'in';
  // An include under an excluded parent is an exception, not a restriction.
  const isException = (k) => [...sel].some(([o, v]) => v === 'out' && o !== k && isUnder(k, o));
  return ![...sel].some(([k, v]) => groupOf(k) === 'cats' && v === 'in' && !isException(k));
}
function matches(f) {
  if (!matchCats(f.node)) return false;
  const u = [...sel].filter(([k]) => groupOf(k) === 'usage');
  if (u.some(([k, v]) => v === 'out' && f.usage === k)) return false;
  const uin = u.filter(([, v]) => v === 'in');
  if (uin.length && !uin.some(([k]) => f.usage === k)) return false;
  const s = [...sel].filter(([k]) => groupOf(k) === 'scripts');
  if (s.some(([k, v]) => v === 'out' && f.scripts.has(NODES.get(k).label))) return false;
  const sin = s.filter(([, v]) => v === 'in');
  return !sin.length || sin.some(([k]) => f.scripts.has(NODES.get(k).label));
}

/* ---------- read-outs ---------- */
function expression() {
  const parts = [];
  for (const [g, name] of [['cats', 'Category'], ['usage', 'Usage'], ['scripts', 'Scripts']]) {
    const e = [...sel].filter(([k]) => groupOf(k) === g);
    if (!e.length) continue;
    const exc = (k) => e.some(([o, v]) => v === 'out' && o !== k && isUnder(k, o));
    const ins = e.filter(([k, v]) => v === 'in' && !exc(k)).map(([k]) => pathLabel(k));
    const outs = e.filter(([, v]) => v === 'out').map(([k]) => pathLabel(k));
    const keep = e.filter(([k, v]) => v === 'in' && exc(k)).map(([k]) => pathLabel(k));
    let s = ins.length ? '(' + ins.join(' OR ') + ')' : 'any';
    if (outs.length) s += ' AND NOT (' + outs.join(' OR ') + ')';
    if (keep.length) s += ' — except ' + keep.join(', ') + ' (more specific wins)';
    parts.push(name + ': ' + s);
  }
  return parts.length ? parts.join('\n') : '(no facet filters)';
}
function chipLabel(id) {
  const v = sel.get(id);
  const label = id.startsWith('script:') ? NODES.get(id).label : pathLabel(id);
  return (v === 'out' ? 'Not ' : '') + label;
}

function renderReadouts() {
  const chips = document.getElementById('chips');
  chips.replaceChildren(...[...sel.keys()].map((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'achip' + (sel.get(id) === 'out' ? ' is-out' : '');
    b.innerHTML = `<span>${chipLabel(id)}</span><span aria-hidden="true">×</span>`;
    b.setAttribute('aria-label', 'Remove filter: ' + chipLabel(id));
    b.onclick = () => setPol(id, null);
    return b;
  }));
  if (!sel.size) chips.innerHTML = '<span class="muted">No active filters</span>';
  document.getElementById('expr').textContent = expression();
  document.getElementById('json').textContent = JSON.stringify(Object.fromEntries(sel), null, 1);
  const hits = SAMPLE.filter(matches);
  document.getElementById('hits-n').textContent = `${hits.length} / ${SAMPLE.length}`;
  document.getElementById('hits').replaceChildren(...SAMPLE.map((f) => {
    const li = document.createElement('li');
    li.className = matches(f) ? 'hit' : 'miss';
    li.innerHTML = `<b>${f.name}</b><span>${pathLabel(f.node)}${f.usage ? ' · ' + NODES.get(f.usage).label : ''}${f.scripts.size ? ' · ' + [...f.scripts].join(', ') : ''}</span>`;
    return li;
  }));
}
subs.push(renderReadouts);

function announce(id) {
  const v = pol(id);
  document.getElementById('live').textContent = `${chipLabel(id).replace(/^Not /, '')}: ${v === 'in' ? 'included' : v === 'out' ? 'excluded' : 'no filter'}. ${SAMPLE.filter(matches).length} sample families match.`;
}

/* Expanded state is shared by all variants. */
const open = new Set(['serif', 'script', 'serif/slab']);
function walkVisible(list, depth, fn) {
  for (const n of list) { fn(n, depth); if (n.kids && open.has(n.id)) walkVisible(n.kids, depth + 1, fn); }
}
function twisty(n) {
  if (!n.kids) return '<span class="tw-sp"></span>';
  return `<button type="button" class="tw" data-tw="${n.id}" aria-expanded="${open.has(n.id)}" aria-label="${open.has(n.id) ? 'Collapse' : 'Expand'} ${n.label}">${open.has(n.id) ? '▾' : '▸'}</button>`;
}
function bindTwisties(root, rerender) {
  root.querySelectorAll('[data-tw]').forEach((b) => b.onclick = () => {
    const id = b.dataset.tw; open.has(id) ? open.delete(id) : open.add(id); rerender();
    root.querySelector(`[data-tw="${id}"]`)?.focus();
  });
}

/* Demo presets: the same cases on every page, so the variants compare directly. */
const PRESETS = {
  'Serif or Sans': [['serif', 'in'], ['sans', 'in']],
  'Not Script': [['script', 'out']],
  'Not Script, but Formal': [['script', 'out'], ['script/formal', 'in']],
  'Serif, not Slab': [['serif', 'in'], ['serif/slab', 'out']],
  'Not Cyrillic': [['script:Cyrillic', 'out']],
};
function renderPresets() {
  const el = document.getElementById('presets');
  el.replaceChildren(...Object.entries(PRESETS).map(([name, list]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn'; b.textContent = name;
    b.onclick = () => { sel.clear(); list.forEach(([k, v]) => sel.set(k, v)); subs.forEach((f) => f()); };
    return b;
  }));
  const r = document.createElement('button');
  r.type = 'button'; r.className = 'btn'; r.textContent = 'Reset';
  r.onclick = () => { sel.clear(); subs.forEach((f) => f()); };
  el.append(r);
  const q = new URLSearchParams(location.search).get('preset');
  if (q && PRESETS[q]) PRESETS[q].forEach(([k, v]) => sel.set(k, v));
}
