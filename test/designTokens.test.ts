import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIXED_TOKENS, ROLE_GROUPS, TYPE_SCALE } from '../src/lib/designTokens.ts';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

/** All custom-property declarations in tokens.css. A line can hold more than one. */
function declarations(source: string): Map<string, string> {
  const out = new Map<string, string>();
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    if (!out.has(m[1])) out.set(m[1], m[2].trim().replace(/\s+/g, ' '));
  }
  return out;
}

const tokens = declarations(css);

test('each fixed token on the design-system page has the same value in tokens.css', () => {
  for (const t of FIXED_TOKENS) {
    assert.equal(tokens.get(t.name)?.toLowerCase(), t.value.toLowerCase(), `--${t.name}`);
  }
});

test('each color role on the design-system page exists in tokens.css', () => {
  for (const role of ROLE_GROUPS.flatMap((g) => g.roles)) {
    assert.ok(tokens.has(role.name), `--${role.name}`);
  }
});

test('each step of the type scale has its size and line tokens', () => {
  for (const step of TYPE_SCALE) {
    assert.equal(tokens.get(`fs-${step.size}`), `${step.size}px`);
    assert.equal(tokens.get(`lh-${step.size}`), `${step.line}px`);
  }
});
