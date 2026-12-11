import { FEEDBACK_URL } from '../lib/feedback';

// A speech bubble in the line style of ui/Icon. currentColor makes it follow the theme.
export function FeedbackLink() {
  return (
    <a className="icon-btn feedback-link" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" aria-label="Send feedback (opens in a new tab)" title="Send feedback">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" />
      </svg>
    </a>
  );
}
