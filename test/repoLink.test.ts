import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { REPO_URL, RepoLink } from '../src/components/RepoLink.tsx';

const html = renderToStaticMarkup(createElement(RepoLink));

test('RepoLink points to the fontgauge repo', () => {
  assert.equal(REPO_URL, 'https://github.com/usqr/fontgauge');
  assert.match(html, /href="https:\/\/github.com\/usqr\/fontgauge"/);
});

test('RepoLink has an accessible name and a hidden icon', () => {
  assert.match(html, /aria-label="Fontgauge on GitHub"/);
  assert.match(html, /<svg[^>]*aria-hidden="true"/);
});

test('RepoLink opens a new tab without an opener', () => {
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
});
