// The Library tag mode (`fa:tagMode`): file metadata or extended tags.
// The Library and the Analyze header read it, so it is not in a React hook file.

export type TagMode = 'metadata' | 'extended';

export const TAG_MODE_KEY = 'fa:tagMode';

/** The stored tag mode. Without a valid stored value, or with blocked storage, it is 'extended'. */
export function readTagMode(): TagMode {
  try {
    return localStorage.getItem(TAG_MODE_KEY) === 'metadata' ? 'metadata' : 'extended';
  } catch {
    return 'extended';
  }
}

export function writeTagMode(mode: TagMode) {
  try {
    localStorage.setItem(TAG_MODE_KEY, mode);
  } catch {
    // Storage can be blocked (private mode). The choice then lasts for this page only.
  }
}
