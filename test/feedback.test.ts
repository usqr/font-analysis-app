import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEEDBACK_URL, categoryReportUrl } from '../src/lib/feedback.ts';

test('the feedback link opens the issue form chooser of the repo', () => {
  assert.equal(FEEDBACK_URL, 'https://github.com/usqr/fontgauge/issues/new/choose');
});

test('categoryReportUrl fills the classification form and encodes the values', () => {
  const url = new URL(categoryReportUrl('Roboto Slab & Co', 'Sans-serif'));
  assert.equal(url.pathname, '/usqr/fontgauge/issues/new');
  assert.equal(url.searchParams.get('template'), 'classification.yml');
  assert.equal(url.searchParams.get('family'), 'Roboto Slab & Co');
  assert.equal(url.searchParams.get('shown'), 'Sans-serif');
  assert.equal(url.searchParams.get('title'), 'Wrong category: Roboto Slab & Co');
});

test('the form that categoryReportUrl names exists and has the filled field ids', () => {
  const yml = readFileSync(new URL('../.github/ISSUE_TEMPLATE/classification.yml', import.meta.url), 'utf8');
  assert.match(yml, /id: family\n/);
  assert.match(yml, /id: shown\n/);
});
