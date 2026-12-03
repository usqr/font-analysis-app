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
  return uniqueNames(list.map((inst, i) => ({
    name: inst.name?.en || (inst.postScriptName && inst.postScriptName.en) || `Instance ${i + 1}`,
    values: { ...inst.coordinates },
  })));
}

/** Adds the axis values that differ to equal names, for example "Regular (opsz 12)". */
function uniqueNames(list: NamedInstance[]): NamedInstance[] {
  return list.map((inst) => {
    const same = list.filter((other) => other.name === inst.name);
    const differ = Object.entries(inst.values).filter(([tag, v]) => same.some((other) => other.values[tag] !== v));
    if (!differ.length) return inst;
    return { ...inst, name: `${inst.name} (${differ.map(([tag, v]) => `${tag} ${round2(v)}`).join(', ')})` };
  });
}

/** The index of the instance at `values`, or -1. Names can be equal. An axis without a value is at its default. */
export function matchInstance(list: NamedInstance[], values: AxisValues, axes: VariableAxis[]): number {
  const at = (v: AxisValues, a: VariableAxis) => round2(v[a.tag] ?? a.defaultValue);
  return list.findIndex((inst) => axes.every((a) => at(inst.values, a) === at(values, a)));
}

/** True if axis values can replace glyphs (GSUB feature variations). The measurements do not apply them. */
export function glyphsVary(font: Font): boolean {
  const gsub = font.tables.gsub as { variations?: unknown[] } | undefined;
  return (gsub?.variations?.length ?? 0) > 0;
}
