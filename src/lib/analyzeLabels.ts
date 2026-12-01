// Text labels of the Analyze canvases.

/** Describes the width / height ratio of the "o". */
export function describeRatio(ratio: number): string {
  if (ratio < 0.9) return 'Condensed';
  if (ratio > 1.1) return 'Extended';
  if (ratio < 0.97) return 'Slightly narrow';
  if (ratio > 1.03) return 'Slightly wide';
  return 'Circular';
}

/** Names the weight class from the fill percentage of the "o" box. */
export function weightClass(fillPercentage: number): string {
  if (fillPercentage < 20) return 'Thin / Hairline';
  if (fillPercentage < 28) return 'Light';
  if (fillPercentage < 35) return 'Regular';
  if (fillPercentage < 42) return 'Medium / Semi-bold';
  if (fillPercentage < 50) return 'Bold';
  return 'Black / Heavy';
}
