import { BRAND_COLORS, brandParts, type BrandSize, type BrandTheme, type BrandVariant } from '../lib/brand';

interface BrandProps {
  variant: BrandVariant;
  size?: BrandSize;
  /** A fixed theme. Without it, the logo follows the page theme (.brand-ink and .brand-accent). */
  theme?: BrandTheme;
  className?: string;
  /** Hide the logo from screen readers when it only shows a size or a token. */
  decorative?: boolean;
}

export function Brand({ variant, size = 'sm', theme, className, decorative = false }: BrandProps) {
  const parts = brandParts(variant, size);
  const colors = theme ? BRAND_COLORS[theme] : null;
  const bar = parts.accent;
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Fontgauge' };
  return (
    <svg className={className} viewBox={parts.viewBox} {...a11y}>
      <g className={colors ? undefined : 'brand-ink'} fill={colors?.ink}>
        {parts.ink.map((d, i) => <path key={i} d={d} />)}
      </g>
      {bar && (
        <rect
          className={colors ? undefined : 'brand-accent'}
          fill={colors?.accent}
          x={bar.x} y={bar.y} width={bar.width} height={bar.height}
        />
      )}
    </svg>
  );
}
