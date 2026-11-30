// JSON values in localStorage. Storage can be blocked (private mode): a read then gives null,
// and a write does nothing, so the value lasts for this page only.

export function readJson(key: string): unknown {
  try {
    const text = localStorage.getItem(key);
    return text == null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // See the note at the top of the file.
  }
}
