import { fitScales, fittedSize, fontScales, spreadLabels } from '../../lib/compareLayout';
import { layoutText } from '../../lib/textLayout';
import { SampleText, TEXT_X } from './SampleText';
import type { StageProps } from './types';

const GUT = 120;      // left gutter for the guide labels
const PAD = 28;       // vertical padding inside the stage
const LABEL_GAP = 14;
const END = 24;       // space at the right of the text
const EDGE = 40;      // the stage is this much narrower than the canvas
const GUIDES = ['asc', 'cap', 'xh', 'desc'] as const;
const GUIDE_NAMES: [(typeof GUIDES)[number] | 'base', string][] = [['asc', 'Ascender'], ['cap', 'Cap height'], ['xh', 'x-height'], ['base', 'Baseline'], ['desc', 'Descender']];

/** Overlay of the sample text in each visible font, with the metric lines of each font. */
export function CompareStage({ fonts, text, size, normalize, width }: StageProps) {
  const names = fonts.map((f) => `${f.family} ${f.style}`).join(', ');
  if (!fonts.length) return <svg className="stage" width={1} height={1} role="img" aria-label={`“${text}” at ${size}px in no fonts`} />;

  const advances = fonts.map((f) => layoutText(f.font, text).advance);
  const ks0 = fontScales(fonts.map((f) => ({ upm: f.upm, xHeight: f.xh })), size, normalize);
  const ks = fitScales(ks0, advances, width - EDGE - TEXT_X - END);
  const desc = `“${text}” at ${fittedSize(size, ks0[0], ks[0])} in ${names}`;
  const top = Math.max(...fonts.map((f, i) => f.asc * ks[i]));
  const bottom = Math.max(...fonts.map((f, i) => -f.desc * ks[i]));
  const base = Math.round(PAD + top);
  const H = Math.ceil(base + bottom + PAD);
  const textW = Math.max(...advances.map((a, i) => a * ks[i]));
  const W = Math.ceil(Math.max(width - EDGE, TEXT_X + textW + END));
  const ref = fonts[0];
  const labels = spreadLabels(GUIDE_NAMES.map(([key, name]) => ({ name, y: key === 'base' ? base : base - ref[key] * ks[0] })), LABEL_GAP);

  return (
    <svg className="stage" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc}>
      {fonts.map((f, i) => GUIDES.map((key) => {
        const y = Math.round(base - f[key] * ks[i]) + 0.5;
        return (
          <g key={`${f.id}-${key}`} style={{ stroke: f.color }}>
            <line x1={GUT} x2={W} y1={y} y2={y} strokeOpacity={0.55} strokeDasharray="4 4" />
            <line x1={GUT - 12} x2={GUT - 2} y1={y} y2={y} strokeWidth={2} />
          </g>
        );
      }))}
      <line x1={GUT - 12} x2={W} y1={base + 0.5} y2={base + 0.5} style={{ stroke: 'var(--text-muted)' }} strokeOpacity={0.7} />
      {labels.map((l) => <text key={l.name} className="g-label" x={0} y={l.ly} dominantBaseline="middle">{l.name}</text>)}
      {fonts.map((f, i) => <SampleText key={f.id} font={f} text={text} k={ks[i]} y={base} opacity={0.72} />)}
    </svg>
  );
}
