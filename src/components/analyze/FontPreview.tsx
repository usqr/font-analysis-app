import type { AxisValues } from '../../lib/fontInstance';
import { useFontFace } from '../../lib/useFontFace';
import { AxisPreview } from '../axes/AxisPreview';
import type { PreviewState } from '../axes/usePreviewText';

/** The preview text of a library font. The font file loads when the preview is near the visible area. */
export function FontPreview({ fontId, values, preview }: { fontId: string; values: AxisValues; preview: PreviewState }) {
  const { fontFamily, ref } = useFontFace(fontId);
  return <div ref={ref}>{fontFamily && <AxisPreview family={fontFamily} values={values} preview={preview} />}</div>;
}
