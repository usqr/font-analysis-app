import { NavLink, Outlet } from 'react-router-dom';
import { readJson, writeJson } from '../lib/storage';

const NAV_ITEMS = [
  { to: '/', label: 'Library' },
  { to: '/analyze', label: 'Analyze' },
  { to: '/compare', label: 'Compare' },
] as const;

const THEMES = ['system', 'light', 'dark'] as const;
type Theme = (typeof THEMES)[number];
const THEME_KEY = 'fa:theme';

// tokens.css reads the checked radio with :has(), so the switch needs no state.
function storedTheme(): Theme {
  const value = readJson(THEME_KEY);
  return THEMES.includes(value as Theme) ? (value as Theme) : 'system';
}

function Lockup() {
  return (
    <svg className="brand" viewBox="0 0 140 36" role="img" aria-label="Fontgauge">
      <g className="brand-ink">
        <path d="M13 27V11a6 6 0 0 1 6-6h5v4h-5a2 2 0 0 0-2 2v16z" />
        <rect x="9" y="13" width="13" height="3" />
      </g>
      <path className="brand-accent" d="M10 18.5h3V20h-3zM8 22h5v1.5H8zM10 25.5h3V27h-3z" />
      <g transform="translate(40 7)" fill="none" strokeWidth="2.4">
        <g className="brand-stroke">
          <path d="M3.2 20V7.7a3.5 3.5 0 0 1 3.5-3.5h2" />
          <circle cx="14" cy="15" r="3.8" />
          <path d="M22.2 10V20M22.2 14.8a3.6 3.6 0 0 1 7.2 0V20" />
          <path d="M34.2 6v11.2a1.6 1.6 0 0 0 1.6 1.6h1.8M32 11.2h5.6" />
          <circle cx="44.6" cy="15" r="3.8" />
          <path d="M48.4 10v11.2a3.8 3.8 0 0 1-3.8 3.8H41" />
          <circle cx="57" cy="15" r="3.8" />
          <path d="M60.8 10V20" />
          <path d="M65.6 10v5.2a3.6 3.6 0 0 0 7.2 0M72.8 10V20" />
          <circle cx="81.4" cy="15" r="3.8" />
          <path d="M85.2 10v11.2a3.8 3.8 0 0 1-3.8 3.8h-3.6" />
          <path d="M90 15h7.6A3.8 3.8 0 1 0 96.71 17.44" />
        </g>
        <path className="brand-accent-stroke" d="M0 11.2h7.2" />
      </g>
    </svg>
  );
}

function ThemeSwitch() {
  const initial = storedTheme();
  return (
    <div className="seg theme-switch" role="radiogroup" aria-label="Theme">
      {THEMES.map((theme) => (
        <label key={theme}>
          <input
            type="radio"
            name="theme"
            id={`theme-${theme}`}
            value={theme}
            defaultChecked={theme === initial}
            onChange={() => writeJson(THEME_KEY, theme)}
          />
          <span>{theme[0].toUpperCase() + theme.slice(1)}</span>
        </label>
      ))}
    </div>
  );
}

export function Layout() {
  return (
    <div className="app">
      <header className="topnav">
        <Lockup />
        <nav className="tabs" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="tab">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <ThemeSwitch />
      </header>
      <div className="app-main">
        <Outlet />
      </div>
    </div>
  );
}
