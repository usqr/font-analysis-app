import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '../ui/Icon';
import { FontList, type VersionActions } from './FontList';
import { MetricsSection } from './MetricsTable';
import type { ComparedFont } from './types';

const PANEL = { min: 260, max: 520, step: 16, initial: 320 };

const KEYS: Record<string, number> = { ArrowLeft: PANEL.step, ArrowRight: -PANEL.step };

export type CompareLayout = 'overlay' | 'stacked';

const LAYOUTS: [CompareLayout, string][] = [['overlay', 'Overlay'], ['stacked', 'Stacked']];

export interface CompareSettings {
  text: string;
  size: number;
  normalize: boolean;
  /** The row ids of the fonts that do not show. */
  hidden: Set<number>;
  layout: CompareLayout;
}

/** Settings panel at the right of the canvas. It can collapse to a rail, and its edge resizes it. */
export function ComparePanel({ fonts, actions, settings, onChange, width, onWidth, onResizing }: {
  fonts: ComparedFont[];
  actions: VersionActions;
  settings: CompareSettings;
  onChange: (s: CompareSettings) => void;
  width: number;
  onWidth: (w: number) => void;
  onResizing: (on: boolean) => void;
}) {
  const [open, setOpen] = useState(true);
  const [drag, setDrag] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const set = (patch: Partial<CompareSettings>) => onChange({ ...settings, ...patch });
  const clamp = (w: number) => Math.round(Math.min(PANEL.max, Math.max(PANEL.min, w)));

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(true);
    onResizing(true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !panelRef.current) return;
    onWidth(clamp(panelRef.current.getBoundingClientRect().right - e.clientX));
  };
  const onEnd = () => { setDrag(false); onResizing(false); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Home') onWidth(PANEL.min);
    else if (e.key === 'End') onWidth(PANEL.max);
    else if (e.key in KEYS) onWidth(clamp(width + KEYS[e.key]));
    else return;
    e.preventDefault();
  };
  const toggleFont = (id: number) => {
    const hidden = new Set(settings.hidden);
    if (hidden.has(id)) hidden.delete(id); else hidden.add(id);
    set({ hidden });
  };

  return (
    <aside ref={panelRef} className={`panel${open ? '' : ' is-collapsed'}`} aria-label="Compare settings">
      {open && (
        <div
          className={`handle${drag ? ' is-drag' : ''}`} role="separator" tabIndex={0} aria-orientation="vertical"
          aria-label="Resize settings panel" aria-valuemin={PANEL.min} aria-valuemax={PANEL.max} aria-valuenow={width}
          onPointerDown={onDown} onPointerMove={onMove} onLostPointerCapture={onEnd} onKeyDown={onKey}
        />
      )}
      <div className="panel-head">
        <h2 className="panel-title">Settings</h2>
        <button type="button" className="icon-btn" aria-expanded={open} aria-controls="cmp-panel-body" aria-label="Settings panel" onClick={() => setOpen(!open)}>
          <Icon name="collapse" className="collapse-ico" />
        </button>
      </div>
      <div className="panel-body" id="cmp-panel-body" hidden={!open}>
        <section className="sec">
          <label className="sec-title" htmlFor="cmp-sample">Sample text</label>
          <input className="text-in" id="cmp-sample" type="text" value={settings.text} autoComplete="off" spellCheck={false} onChange={(e) => set({ text: e.target.value })} />
        </section>
        <section className="sec">
          <div className="sec-head">
            <label className="sec-title" htmlFor="cmp-size">Size</label>
            <output className="ctl-val" htmlFor="cmp-size">{settings.size} px</output>
          </div>
          <input
            className="slider" id="cmp-size" type="range" min={24} max={240} step={1} value={settings.size}
            style={{ '--p': `${((settings.size - 24) / 216) * 100}%` } as CSSProperties}
            onChange={(e) => set({ size: Number(e.target.value) })}
          />
        </section>
        <section className="sec" aria-labelledby="cmp-layout">
          <h3 className="sec-title" id="cmp-layout">Layout</h3>
          <div className="seg" role="radiogroup" aria-labelledby="cmp-layout">
            {LAYOUTS.map(([value, name]) => (
              <label key={value}><input type="radio" name="cmp-layout" checked={settings.layout === value} onChange={() => set({ layout: value })} /><span>{name}</span></label>
            ))}
          </div>
        </section>
        <section className="sec">
          <label className="switch">Normalize x-height <input type="checkbox" role="switch" checked={settings.normalize} onChange={(e) => set({ normalize: e.target.checked })} /></label>
          <p className="hint">Scales each font to the x-height of the first visible font.</p>
        </section>
        <FontList fonts={fonts} hidden={settings.hidden} onToggle={toggleFont} actions={actions} />
        <MetricsSection fonts={fonts} hidden={settings.hidden} />
      </div>
    </aside>
  );
}
