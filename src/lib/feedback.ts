// Links to the GitHub issue forms in .github/ISSUE_TEMPLATE/.
import { REPO_URL } from './repo';

export const FEEDBACK_URL = `${REPO_URL}/issues/new/choose`;

/**
 * Opens the "Wrong category" form with the family and the shown category filled in.
 * GitHub fills a form field from the query parameter with the same id.
 */
export function categoryReportUrl(family: string, shown: string): string {
  const q = new URLSearchParams({
    template: 'classification.yml',
    title: `Wrong category: ${family}`,
    family,
    shown,
  });
  return `${REPO_URL}/issues/new?${q}`;
}
