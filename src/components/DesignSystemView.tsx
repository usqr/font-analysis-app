import { useState, type CSSProperties, type ReactNode } from 'react';
import { BRAND_FILES, brandFileName, type BrandSize, type BrandTheme, type BrandVariant } from '../lib/brand';
import {
  BRAND_TOKENS, FONTS, HEIGHTS, MOTION, NEUTRALS, RADII, ROLE_GROUPS, SHADOWS, SPACING, TYPE_SCALE, VERMILION,
  type Token,
} from '../lib/designTokens';
import { Brand } from './Brand';

const THEMES: BrandTheme[] = ['light', 'dark'];
const BRAND_URL = `${import.meta.env.BASE_URL}brand/`;

// The clear space is 14 u on all sides. The logo is 36 u high, so at 72 px one unit is 2 px.
const CLEAR_LOGO_PX = 72;
const CLEAR_PAD_PX = (14 / 36) * CLEAR_LOGO_PX;

const DO_RULES = [
  'Use the SVG files from public/brand/. The letters are outlines, so they need no fonts.',
  'Use the light files on light backgrounds and the dark files on dark backgrounds.',
  'Keep the clear space of 14 u on all sides.',
  'Use the sm files below 48 px and the lg files at 48 px and more.',
];
const DONT_RULES = [
  'Do not change the colors, and do not add a second accent. The crossbar is the only vermilion.',
  'Do not set the wordmark in live text.',
  'Do not stretch, turn or outline the logo.',
  'Do not put the logo on a background with low contrast.',
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="ds-section" aria-labelledby={`ds-${id}`}>
      <h2 id={`ds-${id}`} className="ds-h2">{title}</h2>
      {children}
    </section>
  );
}

function LogoTile({ variant, size, theme }: { variant: BrandVariant; size: BrandSize; theme: BrandTheme }) {
  return (
    <figure className={`ds-logo is-${theme}`}>
      <Brand variant={variant} size={size} theme={theme} className={`ds-logo-svg is-${size}`} decorative />
      <figcaption className="mono">{brandFileName(variant, theme, size)}</figcaption>
    </figure>
  );
}

function LogoSection() {
  return (
    <Section id="logo" title="Logo">
      <p className="ds-lede">
        The mark is a lowercase f. Its crossbar is the one vermilion part. The wordmark sets “font” in Fraunces
        Italic and “gauge” in JetBrains Mono.
      </p>
      <div className="ds-logos">
        {BRAND_FILES.flatMap(([variant, size]) =>
          THEMES.map((theme) => <LogoTile key={`${variant}-${size}-${theme}`} variant={variant} size={size} theme={theme} />))}
      </div>
    </Section>
  );
}

function ClearSpaceSection() {
  const pad = { '--ds-clear-pad': `${CLEAR_PAD_PX}px`, '--ds-clear-h': `${CLEAR_LOGO_PX}px` } as CSSProperties;
  return (
    <Section id="clear" title="Clear space and minimum sizes">
      <div className="ds-split">
        <figure className="ds-clear" style={pad}>
          <div className="ds-clear-box"><Brand variant="lockup" size="lg" className="ds-clear-svg" /></div>
          <figcaption>Keep 14 u free on all sides. 1 u is 1/36 of the logo height.</figcaption>
        </figure>
        <ul className="ds-mins">
          <li><Brand variant="mark" className="ds-min-mark" decorative /><span>Mark: 16 px. Below 16 px, use favicon.svg.</span></li>
          <li><Brand variant="lockup" className="ds-min-lockup" decorative /><span>Lockup: 20 px high.</span></li>
          <li><Brand variant="lockup" className="brand" decorative /><span>Top bar: 24 px high (--brand-h).</span></li>
        </ul>
      </div>
    </Section>
  );
}

function RulesSection() {
  return (
    <Section id="rules" title="Rules">
      <div className="ds-split">
        <ul className="ds-rules is-do">{DO_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        <ul className="ds-rules is-dont">{DONT_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
    </Section>
  );
}

function DownloadsSection() {
  return (
    <Section id="downloads" title="Downloads">
      <ul className="ds-downloads">
        {BRAND_FILES.flatMap(([variant, size]) => THEMES.map((theme) => {
          const file = brandFileName(variant, theme, size);
          return <li key={file}><a className="mono" href={`${BRAND_URL}${file}`} download>{file}</a></li>;
        }))}
        <li><a className="mono" href={`${BRAND_URL}OFL-Fraunces.txt`} download>OFL-Fraunces.txt</a></li>
        <li><a className="mono" href={`${BRAND_URL}OFL-JetBrainsMono.txt`} download>OFL-JetBrainsMono.txt</a></li>
      </ul>
    </Section>
  );
}

function Swatches({ tokens }: { tokens: Token[] }) {
  return (
    <ul className="ds-swatches">
      {tokens.map((t) => (
        <li key={t.name}>
          <span className="ds-chip" style={{ background: `var(--${t.name})` }} />
          <span className="mono">--{t.name}</span>
          <span className="mono ds-dim">{t.value}</span>
        </li>
      ))}
    </ul>
  );
}

function PaletteSection() {
  return (
    <Section id="palette" title="Palette">
      <h3 className="ds-h3">Neutrals</h3>
      <Swatches tokens={NEUTRALS} />
      <h3 className="ds-h3">Vermilion</h3>
      <Swatches tokens={VERMILION} />
    </Section>
  );
}

function RolesSection() {
  return (
    <Section id="roles" title="Roles">
      <p className="ds-lede">Each role has a light value and a dark value. Use the roles in components, not the palette.</p>
      {ROLE_GROUPS.map((g) => (
        <div key={g.title}>
          <h3 className="ds-h3">{g.title}</h3>
          <ul className="ds-roles">
            {g.roles.map((r) => (
              <li key={r.name}>
                <span className="ds-role-pair">
                  {THEMES.map((t) => <span key={t} className="ds-chip" style={{ colorScheme: t, background: `var(--${r.name})` }} />)}
                </span>
                <span className="mono">--{r.name}</span>
                <span className="ds-dim">{r.note}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Section>
  );
}

function TypeSection() {
  return (
    <Section id="type" title="Type">
      <ul className="ds-fonts">
        {FONTS.map((f) => (
          <li key={f.name} style={{ fontFamily: `var(--${f.name})` }}>
            <span className="ds-font-sample">Measure every letter. 0123456789</span>
            <span className="mono ds-dim">--{f.name} · {f.note}</span>
          </li>
        ))}
      </ul>
      <ul className="ds-scale">
        {TYPE_SCALE.map((s) => (
          <li key={`${s.role}-${s.size}`}>
            <span className="mono ds-dim">{s.size}/{s.line} · {s.weight}</span>
            <span
              className={s.mono ? 'mono' : undefined}
              style={{ fontSize: `var(--fs-${s.size})`, lineHeight: `var(--lh-${s.size})`, fontWeight: s.weight }}
            >
              {s.role}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function TokenRows({ tokens, sample }: { tokens: Token[]; sample: (t: Token) => ReactNode }) {
  return (
    <ul className="ds-tokens">
      {tokens.map((t) => (
        <li key={t.name}>
          <span className="ds-token-sample">{sample(t)}</span>
          <span className="mono">--{t.name}</span>
          <span className="mono ds-dim">{t.value}</span>
          {t.note && <span className="ds-dim">{t.note}</span>}
        </li>
      ))}
    </ul>
  );
}

function ShapeSection() {
  return (
    <Section id="shape" title="Spacing, radius and heights">
      <h3 className="ds-h3">Spacing (4 px grid)</h3>
      <TokenRows tokens={SPACING} sample={(t) => <span className="ds-bar" style={{ width: `var(--${t.name})` }} />} />
      <h3 className="ds-h3">Radius</h3>
      <TokenRows tokens={RADII} sample={(t) => <span className="ds-box" style={{ borderRadius: `var(--${t.name})` }} />} />
      <h3 className="ds-h3">Control heights</h3>
      <TokenRows tokens={HEIGHTS} sample={(t) => <span className="ds-box is-wide" style={{ height: `var(--${t.name})` }} />} />
    </Section>
  );
}

/** A dot that moves with a motion token. A push toggles it, so the sample also works without a pointer. */
function MotionSample({ token }: { token: Token }) {
  const [moved, setMoved] = useState(false);
  return (
    <button
      type="button"
      className="ds-move"
      aria-label={`Play ${token.name}`}
      aria-pressed={moved}
      onClick={() => setMoved((m) => !m)}
      style={{ '--ds-motion': `var(--${token.name})` } as CSSProperties}
      data-kind={token.name.startsWith('dur') ? 'dur' : 'ease'}
    />
  );
}

function DepthSection() {
  return (
    <Section id="depth" title="Shadows and motion">
      <h3 className="ds-h3">Shadows</h3>
      <TokenRows tokens={SHADOWS} sample={(t) => <span className="ds-box is-card" style={{ boxShadow: `var(--${t.name})` }} />} />
      <h3 className="ds-h3">Motion</h3>
      <p className="ds-lede">Hover a row, or push the dot, to play the transition.</p>
      <TokenRows tokens={MOTION} sample={(t) => <MotionSample token={t} />} />
      <h3 className="ds-h3">Brand sizes</h3>
      <TokenRows tokens={BRAND_TOKENS} sample={() => <Brand variant="mark" className="ds-token-mark" decorative />} />
    </Section>
  );
}

export function DesignSystemView() {
  return (
    <div className="ds-page">
      <div className="page-head">
        <h1 className="page-title">Design system</h1>
        <span className="grow" />
        <p className="ds-tagline">Measure every letter.</p>
      </div>
      <div className="ds-body">
        <LogoSection />
        <ClearSpaceSection />
        <RulesSection />
        <DownloadsSection />
        <PaletteSection />
        <RolesSection />
        <TypeSection />
        <ShapeSection />
        <DepthSection />
      </div>
    </div>
  );
}
