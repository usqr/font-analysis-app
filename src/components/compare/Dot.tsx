import type { CSSProperties } from 'react';

/** The color of a compared font. */
export const Dot = ({ color }: { color: string }) => <span className="cat-dot" style={{ '--c': color } as CSSProperties} aria-hidden="true" />;
