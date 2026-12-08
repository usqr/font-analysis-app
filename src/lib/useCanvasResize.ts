import { useEffect, useState, type RefObject } from 'react';

export function useCanvasResize(ref: RefObject<HTMLElement | null>): number {
  const [resizeCount, setResizeCount] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new ResizeObserver(() => {
      setResizeCount((c) => c + 1);
    });
    observer.observe(el);

    // Redraw when the theme changes: the canvases read their colors from CSS.
    const bump = () => setResizeCount((c) => c + 1);
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    const onThemeInput = (e: Event) => {
      if ((e.target as HTMLInputElement | null)?.name === 'theme') bump();
    };
    scheme.addEventListener('change', bump);
    document.addEventListener('change', onThemeInput);
    return () => {
      observer.disconnect();
      scheme.removeEventListener('change', bump);
      document.removeEventListener('change', onThemeInput);
    };
  }, [ref]);

  return resizeCount;
}
