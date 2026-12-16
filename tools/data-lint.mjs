// Content checks (step S02): no duplicate ids, every virtue or source entry has `source` and `grade`
// fields, day rules are known, Quran and Nawawi are exact copies of the v23 reference.
// Prints how many entries still need review (grade not set). Usage: node tools/data-lint.mjs
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const errors = [];
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
for (const f of ['quran.json', 'nawawi.json'])
  if (sha(`src/content/${f}`) !== sha(`reference/v23/${f}`)) errors.push(`${f} is not an exact copy of reference/v23/${f}`);

const schedule = read('src/content/schedule.json');
const library = read('src/content/library.json');
const adhkar = read('src/content/adhkar.json');

const dupes = (ids, where) => {
  const seen = new Set();
  for (const id of ids) { if (seen.has(id)) errors.push(`duplicate id ${id} in ${where}`); seen.add(id); }
};
dupes(schedule.periods.map((p) => p.id), 'schedule periods');
dupes(schedule.periods.flatMap((p) => p.items.map((i) => i.id)), 'schedule items');
dupes(library.categories.map((c) => c.id), 'library categories');
dupes(library.categories.flatMap((c) => c.items.map((i) => i.id)), 'library items');

const RULES = new Set(['friday', 'thursday', 'fasting_day']);
let entries = 0, review = 0;
const walk = (v, path) => {
  if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`));
  if (!v || typeof v !== 'object') return;
  if ('when' in v && !RULES.has(v.when)) errors.push(`${path}: unknown day rule ${v.when}`);
  if ('f' in v) {
    entries++;
    if (!('source' in v) || !('grade' in v)) errors.push(`${path}: virtue without source/grade fields`);
    else if (!v.source) errors.push(`${path}: source is empty`);
    if (v.needs_review || !v.grade) review++;
  }
  for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
};
walk(schedule, 'schedule');
walk(library, 'library');
walk(adhkar, 'adhkar');
walk(read('src/content/plan.json'), 'plan');

if (errors.length) {
  console.error(`data-lint: ${errors.length} problem(s)\n` + errors.slice(0, 30).map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`data-lint: ok, ${entries} entries with a virtue, all with a source; ${review} still need a grade (needs_review)`);
