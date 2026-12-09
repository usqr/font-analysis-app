// The design-system tokens as data, for the /design-system page.
// src/styles/tokens.css is the source. test/designTokens.test.ts makes sure that the two agree.

export interface Token {
  /** The custom property name, without the two dashes. */
  name: string;
  /** The value in tokens.css. */
  value: string;
  note?: string;
}

export const NEUTRALS: Token[] = [
  { name: 'n-0', value: '#ffffff' },
  { name: 'n-50', value: '#f6f7f8' },
  { name: 'n-100', value: '#edeff1' },
  { name: 'n-200', value: '#dde1e5' },
  { name: 'n-300', value: '#c3c9cf' },
  { name: 'n-400', value: '#98a1aa' },
  { name: 'n-500', value: '#67707a' },
  { name: 'n-600', value: '#545c66' },
  { name: 'n-700', value: '#3d444c' },
  { name: 'n-800', value: '#272c32' },
  { name: 'n-900', value: '#171a1e' },
  { name: 'n-950', value: '#0e1013' },
];

export const VERMILION: Token[] = [
  { name: 'vermilion-50', value: '#fbe9e4' },
  { name: 'vermilion-300', value: '#ff8466' },
  { name: 'vermilion-400', value: '#ff6a45' },
  { name: 'vermilion-600', value: '#c8381a' },
  { name: 'vermilion-700', value: '#a92d12' },
  { name: 'vermilion-950', value: '#3a1e17' },
];

/** The roles change with the theme. The page shows each role in a light tile and in a dark tile. */
export interface RoleGroup {
  title: string;
  roles: { name: string; note: string }[];
}

export const ROLE_GROUPS: RoleGroup[] = [
  {
    title: 'Surfaces and lines',
    roles: [
      { name: 'bg', note: 'The page background' },
      { name: 'surface', note: 'Cards, panels and the top bar' },
      { name: 'surface-2', note: 'Wells, hover and selected rows' },
      { name: 'line', note: 'Dividers and card borders' },
      { name: 'line-strong', note: 'Borders that must show clearly' },
      { name: 'line-control', note: 'The borders of inputs and checkboxes' },
    ],
  },
  {
    title: 'Text',
    roles: [
      { name: 'text', note: 'Body text and headings' },
      { name: 'text-2', note: 'Secondary text and labels' },
      { name: 'text-3', note: 'Hints and empty states' },
    ],
  },
  {
    title: 'Accent and state',
    roles: [
      { name: 'accent', note: 'The interactive state only: selection, links and the primary button' },
      { name: 'accent-hover', note: 'The accent on hover' },
      { name: 'accent-ink', note: 'Text on the accent' },
      { name: 'accent-soft', note: 'A selected background' },
      { name: 'focus', note: 'The focus ring' },
      { name: 'danger', note: 'Errors' },
      { name: 'star', note: 'Favorites' },
    ],
  },
  {
    title: 'Data series',
    roles: [
      { name: 'series-1', note: 'The first compared font' },
      { name: 'series-2', note: 'The second compared font' },
      { name: 'series-3', note: 'The third compared font' },
      { name: 'series-4', note: 'The fourth compared font' },
      { name: 'series-5', note: 'The fifth compared font' },
      { name: 'series-6', note: 'The sixth compared font' },
    ],
  },
];

export interface TypeStep {
  size: number;
  line: number;
  role: string;
  weight: number;
  mono?: boolean;
}

export const TYPE_SCALE: TypeStep[] = [
  { size: 48, line: 52, role: 'Display', weight: 600 },
  { size: 32, line: 40, role: 'Heading 1', weight: 600 },
  { size: 24, line: 32, role: 'Heading 2', weight: 600 },
  { size: 24, line: 32, role: 'Metric', weight: 500, mono: true },
  { size: 20, line: 28, role: 'Heading 3', weight: 600 },
  { size: 16, line: 24, role: 'Body large', weight: 400 },
  { size: 14, line: 20, role: 'Body', weight: 400 },
  { size: 13, line: 20, role: 'Dense control', weight: 500 },
  { size: 12, line: 16, role: 'Label', weight: 500, mono: true },
];

export const FONTS: Token[] = [
  { name: 'font-ui', value: '"Geist", system-ui, -apple-system, "Segoe UI", sans-serif', note: 'All UI text' },
  { name: 'font-mono', value: '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace', note: 'Labels, metrics and values' },
];

export const SPACING: Token[] = [
  { name: 'sp-1', value: '4px' },
  { name: 'sp-2', value: '8px' },
  { name: 'sp-3', value: '12px' },
  { name: 'sp-4', value: '16px' },
  { name: 'sp-5', value: '20px' },
  { name: 'sp-6', value: '24px' },
  { name: 'sp-8', value: '32px' },
  { name: 'sp-12', value: '48px' },
  { name: 'sp-16', value: '64px' },
];

export const RADII: Token[] = [
  { name: 'r-1', value: '2px', note: 'Tags and small marks' },
  { name: 'r-2', value: '4px', note: 'Controls' },
  { name: 'r-3', value: '6px', note: 'Cards and panels' },
  { name: 'r-pill', value: '999px', note: 'Chips and toggles' },
];

export const HEIGHTS: Token[] = [
  { name: 'h-sm', value: '28px', note: 'Small controls' },
  { name: 'h-md', value: '32px', note: 'Buttons and inputs' },
];

export const SHADOWS: Token[] = [
  { name: 'shadow-pop', value: '0 8px 24px light-dark(rgb(14 16 19 / 0.14), rgb(0 0 0 / 0.5))', note: 'Menus and popovers' },
  { name: 'shadow-lift', value: '0 20px 32px -12px light-dark(rgb(14 16 19 / 0.22), rgb(0 0 0 / 0.7))', note: 'A tile that you drag' },
  { name: 'shadow-sheet', value: '0 -4px 24px light-dark(rgb(14 16 19 / 0.1), rgb(0 0 0 / 0.35))', note: 'Bottom sheets' },
];

export const MOTION: Token[] = [
  { name: 'dur', value: '120ms', note: 'Hover and small state changes' },
  { name: 'dur-in', value: '200ms', note: 'An element comes in' },
  { name: 'dur-out', value: '140ms', note: 'An element goes out' },
  { name: 'ease-out', value: 'cubic-bezier(0.2, 0.7, 0.2, 1)', note: 'For elements that come in' },
  { name: 'ease-in', value: 'cubic-bezier(0.4, 0, 1, 1)', note: 'For elements that go out' },
];

export const BRAND_TOKENS: Token[] = [
  { name: 'brand-h', value: '24px', note: 'The lockup in the top bar' },
  { name: 'brand-min-lockup', value: '20px', note: 'The smallest lockup height' },
  { name: 'brand-min-mark', value: '16px', note: 'The smallest mark. Below it, use favicon.svg' },
];

/** All tokens with a fixed value, for the test against tokens.css. */
export const FIXED_TOKENS: Token[] = [
  ...NEUTRALS, ...VERMILION, ...FONTS, ...SPACING, ...RADII, ...HEIGHTS, ...SHADOWS, ...MOTION, ...BRAND_TOKENS,
];
