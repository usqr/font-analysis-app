import fs from 'node:fs';
import { classifyFamily } from '/home/claude/font-analysis-app/src/lib/filters/taxonomy.ts';
import { resolveCategory } from '/home/claude/font-analysis-app/src/lib/extendedTags.ts';
import { groupByFamily } from '/home/claude/font-analysis-app/src/lib/fontFamilies.ts';
const db = JSON.parse(fs.readFileSync('/home/claude/font-analysis-app/google-fonts-db.json', 'utf8'));
const fams = groupByFamily(db.fonts);
for (const want of ['sans-serif', 'serif']) {
  const node = want === 'serif' ? 'serif' : 'sans';
  const gap: Record<string, number> = {}; const ex: string[] = []; let extra = 0; const exEx: string[] = [];
  for (const fam of fams) {
    const regular = fam.fonts.find((f: any) => f.style === 'normal') ?? fam.fonts[0];
    const r = resolveCategory(regular, fam.fonts, true);
    const cls = classifyFamily(fam.fonts, r, regular.metrics);
    if (r?.category === want && !cls.has(node)) {
      const tops = [...cls].filter((c) => !c.includes('/')).sort().join('+') || '(none)';
      const k = `${r.origin} -> ${tops}`; gap[k] = (gap[k] ?? 0) + 1; if (ex.length < 8) ex.push(fam.familyName);
    }
    if (r?.category !== want && cls.has(node)) { extra++; if (exEx.length < 6) exEx.push(fam.familyName); }
  }
  console.log(want, 'ext-only (not in node):', gap, ex, '\n in node but ext differs:', extra, exEx);
}
