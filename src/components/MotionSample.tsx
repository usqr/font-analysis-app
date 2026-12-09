import { useState, type CSSProperties } from 'react';
import type { Token } from '../lib/designTokens';

/** The motion token kind: a duration token or an easing token. */
function motionKind(name: string): 'dur' | 'ease' {
  return name.startsWith('dur') ? 'dur' : 'ease';
}

/** A dot that moves with a motion token. A push toggles it, so the sample works with a pointer and a keyboard. */
export function MotionSample({ token }: { token: Token }) {
  const [moved, setMoved] = useState(false);
  return (
    <button
      type="button"
      className="ds-move"
      aria-label={`Move ${token.name} sample`}
      aria-pressed={moved}
      onClick={() => setMoved((m) => !m)}
      style={{ '--ds-motion': `var(--${token.name})` } as CSSProperties}
      data-kind={motionKind(token.name)}
    />
  );
}
