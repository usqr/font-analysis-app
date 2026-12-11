import { Link, NavLink, Outlet } from 'react-router-dom';
import { readJson, writeJson } from '../lib/storage';
import { Brand } from './Brand';
import { FeedbackLink } from './FeedbackLink';
import { RepoLink } from './RepoLink';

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
        <Link to="/" className="brand-link" aria-label="Fontgauge home">
          <Brand variant="lockup" size="sm" className="brand" decorative />
        </Link>
        <nav className="tabs" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="tab">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <ThemeSwitch />
        <FeedbackLink />
        <RepoLink />
      </header>
      <div className="app-main">
        <Outlet />
      </div>
    </div>
  );
}
