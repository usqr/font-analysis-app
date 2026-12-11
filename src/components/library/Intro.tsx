import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { StoredFontMeta } from '../../types';
import { exampleLinks } from '../../lib/examples';
import { FEEDBACK_URL } from '../../lib/feedback';
import { readJson, writeJson } from '../../lib/storage';
import { Icon } from '../ui/Icon';

const INTRO_KEY = 'fa:intro';

/** The first-visit banner of the Library: what Fontgauge does, examples, and a feedback link. */
export function Intro({ fonts }: { fonts: StoredFontMeta[] }) {
  const [open, setOpen] = useState(() => readJson(INTRO_KEY) !== 'closed');
  const links = useMemo(() => exampleLinks(fonts), [fonts]);
  if (!open) return null;

  const close = () => {
    writeJson(INTRO_KEY, 'closed');
    setOpen(false);
    // The close button goes away, so give the focus to the search box, not to the page.
    document.querySelector<HTMLInputElement>('.lib-page .search input')?.focus();
  };

  return (
    <section className="intro" aria-labelledby="intro-title">
      <div className="intro-text">
        <h2 className="intro-title" id="intro-title">Measure every letter.</h2>
        <p className="intro-sub">
          Analyze and compare contrast, x-height, weight and width of {fonts.length.toLocaleString('en-US')} fonts, or of your own font files.
        </p>
      </div>
      <div className="intro-actions">
        {links.map((l, i) => (
          <Link key={l.to} className={`btn btn-sm${i === 0 ? ' btn-primary' : ''}`} to={l.to}>{l.label}</Link>
        ))}
        <a className="btn btn-sm btn-ghost" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
          Give feedback<span className="sr"> (opens in a new tab)</span>
        </a>
      </div>
      <button type="button" className="icon-btn intro-close" aria-label="Close the introduction" onClick={close}>
        <Icon name="x" />
      </button>
    </section>
  );
}
