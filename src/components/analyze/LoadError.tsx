import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

/** Shows why a library font did not load, and the ways to go on. It never shows the font from before. */
export function LoadError({ message, onRetry, onOther }: { message: string; onRetry: () => void; onOther: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  // The page replaces the button that the user pushed, so give the focus to the title.
  useEffect(() => { title.current?.focus(); }, []);
  return (
    <div className="analyze-page">
      <section className="start" aria-labelledby="load-error-title">
        <div className="start-head">
          <h1 className="start-title" id="load-error-title" tabIndex={-1} ref={title}>This font did not load</h1>
          <p className="start-sub">The library does not have it, the file is damaged, or the download failed.</p>
        </div>
        <p className="start-error" role="alert">{message}</p>
        <div className="start-actions">
          <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>
          <button type="button" className="btn" onClick={onOther}>Analyze another font</button>
          <Link className="btn" to="/">Open the Library</Link>
        </div>
      </section>
    </div>
  );
}
