// The v23 copy in reference/v23 is a read-only model (behaviour, content, look).
// This check fails if any of its files changes, so nobody edits the reference by mistake.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const expected = {
  'reference/v23/index.html': 'f90be1fd30b05ae2b44a8c2976eb0eb038a9d47b2aa6c24b411978a0628d42f3',
  'reference/v23/quran.json': '476a935dc4e36558f5bea9f940e43492efa4cb71da1f2faad753cc6fcd6ce2cb',
  'reference/v23/nawawi.json': '77088cb7e31948cc5fe00ad6e7ca203e60f55653dab041b2b280122f98585aed',
};
let bad = 0;
for (const [file, sha] of Object.entries(expected)) {
  const got = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (got !== sha) { console.error(`reference-check: ${file} changed (expected ${sha.slice(0, 12)}…, got ${got.slice(0, 12)}…)`); bad++; }
}
if (bad) process.exit(1);
console.log('reference-check: v23 reference unchanged (3 files)');
