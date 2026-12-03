import type { ComparedFont } from './types';

/** The left edge of the sample text. The guide labels are at the left of it. */
export const TEXT_X = 136;

/** The sample text in one font. `k` is the number of pixels for each font unit. */
export function SampleText({ font: f, text, k, y, x = TEXT_X, opacity = 1 }: {
  font: ComparedFont;
  text: string;
  k: number;
  y: number;
  x?: number;
  opacity?: number;
}) {
  return (
    <text
      x={x} y={y} fillOpacity={opacity}
      style={{ fill: f.color, fontFamily: `'${f.css}'`, fontSize: `${(f.upm * k).toFixed(2)}px`, fontVariationSettings: f.variation }}
    >
      {text}
    </text>
  );
}
