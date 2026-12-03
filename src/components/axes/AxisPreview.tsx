import { useState, type CSSProperties } from 'react';
import { variationSettings, type AxisValues } from '../../lib/fontInstance';
import { pctOf } from '../../lib/format';

const SIZE = { min: 12, max: 160, initial: 24 };

/** A text that the user can change, in the font at the axis values. */
export function AxisPreview({ family, values }: { family: string; values: AxisValues }) {
  const [text, setText] = useState('The quick brown fox jumps over the lazy dog');
  const [size, setSize] = useState(SIZE.initial);
  return (
    <div className="axis-preview">
      <input className="text-in" type="text" aria-label="Preview text" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="axis-preview-size">
        <input
          className="slider" type="range" min={SIZE.min} max={SIZE.max} value={size}
          style={{ '--p': pctOf(size, SIZE.min, SIZE.max) } as CSSProperties}
          aria-label="Preview size" onChange={(e) => setSize(Number(e.target.value))}
        />
        <output>{size} px</output>
      </div>
      <p className="axis-preview-text" style={{ fontFamily: `'${family}', var(--font-ui)`, fontSize: size, fontVariationSettings: variationSettings(values) }}>
        {text}
      </p>
    </div>
  );
}
