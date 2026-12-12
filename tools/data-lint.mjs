// Data checks: legacy/ is untouched v23, and the content files the app loads are whole.
// Prints one line per problem and exits 1 if any. Usage: npm run lint:data
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const V23 = {
  'legacy/index.html': 'f90be1fd30b05ae2b44a8c2976eb0eb038a9d47b2aa6c24b411978a0628d42f3',
  'legacy/nawawi.json': '77088cb7e31948cc5fe00ad6e7ca203e60f55653dab041b2b280122f98585aed',
  'legacy/quran.json': '476a935dc4e36558f5bea9f940e43492efa4cb71da1f2faad753cc6fcd6ce2cb',
};
const bad = [];
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

for (const [f, h] of Object.entries(V23)) if (sha(f) !== h) bad.push(`${f} changed: legacy/ is read-only (v23)`);

const q = JSON.parse(readFileSync('public/quran.json', 'utf8'));
if (!Array.isArray(q.s) || q.s.length !== 114) bad.push('public/quran.json: expected 114 surahs');
else {
  const ayat = q.s.reduce((n, s) => n + (Array.isArray(s.v) ? s.v.length : 0), 0);
  if (ayat !== 6236) bad.push(`public/quran.json: expected 6236 ayat, found ${ayat}`);
  q.s.forEach((s, i) => { if (!s.n || !Array.isArray(s.v) || !s.v.length) bad.push(`public/quran.json: surah ${i + 1} incomplete`); });
}
if (sha('public/quran.json') !== V23['legacy/quran.json']) bad.push('public/quran.json differs from legacy: needs a content check before it may change');

const nw = JSON.parse(readFileSync('public/nawawi.json', 'utf8'));
if (!Array.isArray(nw) || nw.length !== 42) bad.push('public/nawawi.json: expected 42 hadith');
else nw.forEach((h, i) => { if (h.n !== i + 1 || !h.ti || !h.t) bad.push(`public/nawawi.json: hadith ${i + 1} incomplete`); });
if (sha('public/nawawi.json') !== V23['legacy/nawawi.json']) bad.push('public/nawawi.json differs from legacy: needs a content check before it may change');

// docs/legacy-map.md must describe the current legacy file, so agents can trust its line numbers.
{
  const map = readFileSync('docs/legacy-map.md', 'utf8');
  const src = readFileSync('legacy/index.html', 'utf8').split('\n');
  if (!map.includes(`${src.length} lines`)) bad.push('docs/legacy-map.md is stale: run npm run map');
  for (const name of ['clock', 'alerts', 'startGuide', 'mlOpen', 'crOpen', 'hzInc', 'openQ', 'openNW']) {
    const m = map.match(new RegExp('\\| `' + name + '` \\| (\\d+) \\|'));
    if (!m || !src[Number(m[1]) - 1].includes(name)) bad.push(`docs/legacy-map.md: wrong line for ${name}`);
  }
}

if (bad.length) { for (const b of bad) console.log('✗ ' + b); process.exit(1); }
console.log('data-lint: ok (legacy v23 intact, legacy map current, Quran 114/6236, Nawawi 42)');
