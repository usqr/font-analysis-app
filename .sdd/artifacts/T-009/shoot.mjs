import { createRequire } from 'module';
const require = createRequire('/home/claude/font-analysis-app/package.json');
const { chromium } = require('playwright');
const D = 'file:///home/claude/font-analysis-app/design/include-exclude/';
const OUT = '/home/claude/font-analysis-app/.sdd/artifacts/';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const q = '?preset=' + encodeURIComponent('Not Script, but Formal');
const results = {};
for (const [f, act] of [
  ['a-tristate', async () => { await p.click('[data-id="script:Cyrillic"]'); await p.click('[data-id="script:Cyrillic"]'); }],
  ['b-hover-buttons', async () => { await p.click('#scripts [data-out="script:Cyrillic"]'); await p.hover('#tree [data-in="serif/slab"]'); }],
  ['c-modifier-click', async () => { await p.click('#scripts [data-id="script:Cyrillic"]', { modifiers: ['Alt'] }); await p.click('#tree [data-row="serif/slab"] .lbl', { button: 'right' }); }],
  ['d-exclude-list', async () => { await p.selectOption('#exsel', 'script:Cyrillic'); await p.click('#exadd'); }],
]) {
  await p.goto(D + f + '.html' + q);
  await act();
  results[f] = { hits: await p.textContent('#hits-n'), chips: await p.$$eval('#chips .achip', (els) => els.map((e) => e.textContent.replace('×', '').trim())) };
  await p.screenshot({ path: OUT + 'include-exclude-' + f + '.png', fullPage: true });
}
await p.goto(D + 'index.html'); await p.screenshot({ path: OUT + 'include-exclude-index.png', fullPage: true });
// touch / phone view of B (the ✕ is always visible without hover)
const m = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await m.goto(D + 'b-hover-buttons.html' + q); await m.screenshot({ path: OUT + 'include-exclude-b-hover-buttons-mobile.png' });
console.log(JSON.stringify(results, null, 1)); console.log('errors:', errs.filter((e) => !/fonts\.g/.test(e)));
await b.close();
