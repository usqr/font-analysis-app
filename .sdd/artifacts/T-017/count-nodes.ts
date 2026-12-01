import fs from 'node:fs';
import { classifyFamily } from '/home/claude/font-analysis-app/src/lib/filters/taxonomy.ts';
import { resolveCategory } from '/home/claude/font-analysis-app/src/lib/extendedTags.ts';
import { groupByFamily } from '/home/claude/font-analysis-app/src/lib/fontFamilies.ts';
const db = JSON.parse(fs.readFileSync('/home/claude/font-analysis-app/google-fonts-db.json', 'utf8'));
const fams = groupByFamily(db.fonts);
for (const extended of [true, false]) {
  const c: Record<string, number> = {};
  const folders: Record<string, Set<string>> = {};
  for (const fam of fams) {
    const regular = fam.fonts.find((f: any) => f.style === 'normal') ?? fam.fonts[0];
    const cls = classifyFamily(fam.fonts, resolveCategory(regular, fam.fonts, extended), regular.metrics);
    for (const id of ['serif', 'sans', 'serif/slab', 'usage/text']) if (cls.has(id)) {
      c[id] = (c[id] ?? 0) + 1;
      (folders[id] ??= new Set()).add(String(regular.filePath ?? '').split('/').slice(-2, -1)[0]);
    }
  }
  console.log('extended', extended, 'groups', fams.length, c, Object.fromEntries(Object.entries(folders).map(([k, v]) => [k, v.size])));
}
