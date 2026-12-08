import { fontScales } from '../../lib/compareLayout';
import { layoutText } from '../../lib/textLayout';
import { SampleText } from './SampleText';
import type { StageProps } from './types';

const LABEL_H = 20;  // height of the label above each line
const PAD = 14;      // vertical padding above and below each line

/** One line of the sample text for each visible font, with its label. The lines have the same scale. */
export function StackedStage({ fonts, text, size, normalize, width }: StageProps) {
  const desc = `“${text}” at ${size}px, one line for each font: ${fonts.map((f) => `${f.family} ${f.style}`).join(', ') || 'no fonts'}`;
  if (!fonts.length) return <svg className="stage" width={1} height={1} role="img" aria-label={desc} />;

  const ks = fontScales(fonts.map((f) => ({ upm: f.upm, xHeight: f.xh })), size, normalize);
  const top = Math.max(...fonts.map((f, i) => f.asc * ks[i]));
  const bottom = Math.max(...fonts.map((f, i) => -f.desc * ks[i]));
  const lineH = Math.ceil(LABEL_H + top + bottom + 2 * PAD);
  const textW = Math.max(...fonts.map((f, i) => layoutText(f.font, text).advance * ks[i]));
  const W = Math.ceil(Math.max(width - 40, textW + 24));
  const H = lineH * fonts.length;

  return (
    <svg className="stage" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc}>
      {fonts.map((f, i) => {
        const base = Math.round(i * lineH + LABEL_H + PAD + top);
        const xh = Math.round(base - f.xh * ks[i]) + 0.5;
        return (
          <g key={f.id}>
            <line x1={0} x2={W} y1={xh} y2={xh} style={{ stroke: f.color }} strokeOpacity={0.55} strokeDasharray="4 4" />
            <line x1={0} x2={W} y1={base + 0.5} y2={base + 0.5} style={{ stroke: 'var(--text-muted)' }} strokeOpacity={0.7} />
            <text className="g-label" x={0} y={i * lineH + LABEL_H / 2} dominantBaseline="middle">{f.family} {f.style}</text>
            <SampleText font={f} text={text} k={ks[i]} x={0} y={base} />
          </g>
        );
      })}
    </svg>
  );
}
