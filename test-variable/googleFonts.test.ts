// Axis sweep over variable fonts from the local google/fonts clone (see AGENTS.md).
// Run: npm run test:variable. Each axis is measured at each step of 10.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadFont, sweepFont } from '../test/axisSweep.ts';

/** Variable fonts with a risk of wrong measurements: script, high contrast, many axes, wide ranges. */
const FONTS = [
  'robotoflex/RobotoFlex[GRAD,XOPQ,XTRA,YOPQ,YTAS,YTDE,YTFI,YTLC,YTUC,opsz,slnt,wdth,wght].ttf',
  'recursive/Recursive[CASL,CRSV,MONO,slnt,wght].ttf',
  'fraunces/Fraunces[SOFT,WONK,opsz,wght].ttf',
  'bodonimoda/BodoniModa[opsz,wght].ttf',
  'playfair/Playfair[opsz,wdth,wght].ttf',
  'dancingscript/DancingScript[wght].ttf',
  'caveat/Caveat[wght].ttf',
  'inter/Inter[opsz,wght].ttf',
  'anybody/Anybody[wdth,wght].ttf',
  'bricolagegrotesque/BricolageGrotesque[opsz,wdth,wght].ttf',
  'grandstander/Grandstander[wght].ttf',
  'sourceserif4/SourceSerif4[opsz,wght].ttf',
];

for (const file of FONTS) {
  const path = `google-fonts/ofl/${file}`;
  test(file.split('/')[0], { skip: !fs.existsSync(path) && 'google-fonts clone not found' }, () => {
    const { problems } = sweepFont(loadFont(path));
    assert.deepEqual(problems, []);
  });
}
