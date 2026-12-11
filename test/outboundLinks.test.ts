import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FeedbackLink } from '../src/components/FeedbackLink.tsx';
import { RepoLink } from '../src/components/RepoLink.tsx';

const html = renderToStaticMarkup(createElement(RepoLink));

test('RepoLink points to the fontgauge repo', () => {
  assert.match(html, /href="https:\/\/github\.com\/usqr\/fontgauge"/);
});

test('RepoLink has an accessible name and a hidden icon', () => {
  assert.match(html, /aria-label="Fontgauge on GitHub \(opens in a new tab\)"/);
  assert.match(html, /<svg[^>]*aria-hidden="true"/);
});

test('RepoLink opens a new tab without an opener', () => {
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
});

test('FeedbackLink opens the issue forms in a new tab and has an accessible name', () => {
  const link = renderToStaticMarkup(createElement(FeedbackLink));
  assert.match(link, /href="https:\/\/github\.com\/usqr\/fontgauge\/issues\/new\/choose"/);
  assert.match(link, /aria-label="Send feedback \(opens in a new tab\)"/);
  assert.match(link, /rel="noopener noreferrer"/);
  assert.match(link, /<svg[^>]*aria-hidden="true"/);
});
