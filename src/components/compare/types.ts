import type { Font } from 'opentype.js';
import type { ComparedMetrics } from '../../lib/comparedFont';
import type { AxisValues } from '../../lib/fontInstance';

/** One compared style, with the metrics that the stage and the table show. */
export interface ComparedFont extends ComparedMetrics {
  key: string;
  fontId: string;
  family: string;
  style: string;
  variable: boolean;
  /** `font-variation-settings` with every axis of a variable file. */
  variation?: string;
  /** CSS family name of the registered FontFace. */
  css: string;
  color: string;
  /** The font at `axes`. */
  font: Font;
  /** The font at its default values. */
  base: Font;
  /** The canonical axis values (see `canonicalAxes`). */
  axes?: AxisValues;
}
