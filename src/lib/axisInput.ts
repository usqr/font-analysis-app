import type { VariableAxis } from '../types';
import { round2 } from './format.js';

const DECIMAL = /^[-+]?(\d+\.?\d*|\.\d+)$/;

/** The axis value in `text`, rounded and clamped to the axis range. Null if the text is not a decimal number. */
export function parseAxisInput(text: string, axis: VariableAxis): number | null {
  const t = text.trim();
  if (!DECIMAL.test(t)) return null;
  return Math.min(axis.maxValue, Math.max(axis.minValue, round2(Number(t))));
}
