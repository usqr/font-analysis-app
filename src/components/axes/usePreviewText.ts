import { useState } from 'react';

interface PreviewText { text: string; size: number }

/** The preview text and its size, and the callback that changes them. */
export interface PreviewState extends PreviewText { update: (change: Partial<PreviewText>) => void }

/** The owner of this state keeps the text when the preview is not shown. */
export function usePreviewText(): PreviewState {
  const [value, setValue] = useState<PreviewText>({ text: 'The quick brown fox jumps over the lazy dog', size: 24 });
  return { ...value, update: (change) => setValue((v) => ({ ...v, ...change })) };
}
