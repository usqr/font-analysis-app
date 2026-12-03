import type { AxisValues } from '../../lib/fontInstance';
import { useFontFace } from '../../lib/useFontFace';
import { AxisPreview } from '../axes/AxisPreview';

/** The preview text of a library font. The font file loads when the preview is near the visible area. */
export function FontPreview({ fontId, values }: { fontId: string; values: AxisValues }) {
  const { fontFamily, ref } = useFontFace(fontId);
  return <div ref={ref}>{fontFamily && <AxisPreview family={fontFamily} values={values} />}</div>;
}
