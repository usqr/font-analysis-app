// Read-only: computes the extended tags of each DB font and prints JSON to stdout.
import { readFileSync } from 'node:fs';
import { extendedTagsFor } from '../../../src/lib/extendedTags';

const db = JSON.parse(readFileSync('google-fonts-db.json', 'utf8'));
const out: Record<string, unknown> = {};
for (const f of db.fonts) out[f.filePath] = extendedTagsFor(f);
process.stdout.write(JSON.stringify(out));
