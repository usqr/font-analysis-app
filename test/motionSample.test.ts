import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MotionSample } from '../src/components/MotionSample.tsx';
import { MOTION } from '../src/lib/designTokens.ts';

const render = (name: string) => {
  const token = MOTION.find((t) => t.name === name);
  assert.ok(token, `no motion token ${name}`);
  return renderToStaticMarkup(createElement(MotionSample, { token }));
};

for (const token of MOTION) {
  test(`MotionSample for ${token.name} starts as a toggle that is not pressed`, () => {
    const html = render(token.name);
    assert.match(html, /^<button type="button"/);
    assert.match(html, /aria-pressed="false"/);
    assert.match(html, new RegExp(`aria-label="Move ${token.name} sample"`));
    assert.match(html, new RegExp(`--ds-motion:var\\(--${token.name}\\)`));
  });
}

test('MotionSample marks a duration token as dur and an easing token as ease', () => {
  for (const name of ['dur', 'dur-in', 'dur-out']) assert.match(render(name), /data-kind="dur"/);
  for (const name of ['ease-out', 'ease-in']) assert.match(render(name), /data-kind="ease"/);
});
