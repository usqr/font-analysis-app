// Variable axes and named instances from the `fvar` table of a parsed font.
import type { Font } from 'opentype.js';
import type { VariableAxis } from '../types';
import type { AxisValues } from './fontInstance.js';
import { round2 } from './format.js';

interface FvarAxis {
  tag: string;
  minValue: number;
  defaultValue: number;
  maxValue: number;
  name?: string | { en?: string };
}

export function readAxes(font: Font): VariableAxis[] {
  const axes = (font.tables.fvar as { axes?: FvarAxis[] } | undefined)?.axes ?? [];
  return axes.map((a) => ({
    tag: a.tag,
    minValue: a.minValue,
    defaultValue: a.defaultValue,
    maxValue: a.maxValue,
    name: typeof a.name === 'object' ? a.name?.en : a.name,
  }));
}

interface FvarInstance {
  name?: { en?: string };
  postScriptName?: { en?: string } | '';
  coordinates: AxisValues;
}

/** A named instance of the font, for example "Bold", with a value for each axis. */
export interface NamedInstance { name: string; values: AxisValues }

export function readInstances(font: Font): NamedInstance[] {
  const list = (font.tables.fvar as { instances?: FvarInstance[] } | undefined)?.instances ?? [];
  return list.map((inst, i) => ({
    name: inst.name?.en || (inst.postScriptName && inst.postScriptName.en) || `Instance ${i + 1}`,
    values: { ...inst.coordinates },
  }));
}

/** The name of the instance at `values`, or null. An axis without a value is at its default. */
export function matchInstance(list: NamedInstance[], values: AxisValues, axes: VariableAxis[]): string | null {
  const at = (v: AxisValues, a: VariableAxis) => round2(v[a.tag] ?? a.defaultValue);
  return list.find((inst) => axes.every((a) => at(inst.values, a) === at(values, a)))?.name ?? null;
}

/** True if axis values can replace glyphs (GSUB feature variations). The measurements do not apply them. */
export function glyphsVary(font: Font): boolean {
  const gsub = font.tables.gsub as { variations?: unknown[] } | undefined;
  return (gsub?.variations?.length ?? 0) > 0;
}
