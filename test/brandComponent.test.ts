import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Brand } from '../src/components/Brand.tsx';
import { BRAND_COLORS } from '../src/lib/brand.ts';

const render = (props: Parameters<typeof Brand>[0]) => renderToStaticMarkup(createElement(Brand, props));

test('Brand is a named image by default', () => {
  const html = render({ variant: 'lockup' });
  assert.match(html, /role="img"/);
  assert.match(html, /aria-label="Fontgauge"/);
  assert.doesNotMatch(html, /aria-hidden/);
});

test('Brand with decorative is hidden from screen readers and has no name', () => {
  const html = render({ variant: 'lockup', decorative: true });
  assert.match(html, /aria-hidden="true"/);
  assert.doesNotMatch(html, /role="img"|aria-label/);
});

test('Brand without a theme uses the brand classes and no fixed fills', () => {
  const html = render({ variant: 'lockup' });
  assert.match(html, /class="brand-ink"/);
  assert.match(html, /class="brand-accent"/);
  assert.doesNotMatch(html, /fill=/);
});

for (const theme of ['light', 'dark'] as const) {
  test(`Brand with theme ${theme} uses fixed fills and no brand classes`, () => {
    const html = render({ variant: 'lockup', theme });
    assert.match(html, new RegExp(`<g fill="${BRAND_COLORS[theme].ink}"`));
    assert.match(html, new RegExp(`<rect fill="${BRAND_COLORS[theme].accent}"`));
    assert.doesNotMatch(html, /brand-ink|brand-accent/);
  });
}

test('Brand wordmark has no accent bar', () => {
  assert.doesNotMatch(render({ variant: 'wordmark' }), /<rect/);
});
