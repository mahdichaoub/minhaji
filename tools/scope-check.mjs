// Scope check: every file changed on this branch must be listed in the feature SPEC's
// "Files it may touch" section (globs in backticks), or be the feature's own folder,
// the registry or the log. Usage: node tools/scope-check.mjs F12 [base]
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const id = (process.argv[2] || '').toUpperCase();
if (!/^F\d\d$/.test(id)) { console.error('usage: node tools/scope-check.mjs F12 [base-branch]'); process.exit(1); }
const dir = existsSync('src/features') ? readdirSync('src/features').find((d) => d.toUpperCase().startsWith(id + '-')) : undefined;
if (!dir) { console.error(`scope-check: no folder src/features/${id}-*/`); process.exit(1); }
const specPath = `src/features/${dir}/SPEC.md`;
if (!existsSync(specPath)) { console.error(`scope-check: missing ${specPath}`); process.exit(1); }
const spec = readFileSync(specPath, 'utf8');
const sec = spec.split(/^## /m).find((s) => /^\d*\.?\s*Files it may touch/i.test(s)) || '';
const globs = [...sec.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const always = [`src/features/${dir}/**`, 'docs/features.md', 'docs/factory-log.md'];
const toRx = (g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*') + '$');
const allowed = [...always, ...globs].map(toRx);

const sh = (c) => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
let base = process.argv[3];
if (!base) for (const b of ['origin/main', 'main']) { try { sh(`git rev-parse --verify ${b}`); base = b; break; } catch {} }
const changed = [...new Set([
  ...sh(`git diff --name-only ${base}...HEAD`).split('\n'),
  ...sh('git diff --name-only HEAD').split('\n'),
  ...sh('git ls-files --others --exclude-standard').split('\n'),
].filter(Boolean))];
const out = changed.filter((f) => !allowed.some((rx) => rx.test(f)));
if (out.length) {
  console.error(`scope-check ${id}: ${out.length} file(s) outside the SPEC's list:\n` + out.map((f) => `  - ${f}`).join('\n'));
  console.error('Either undo them, or ask the architect to add them to the SPEC (Mahdi\'s OK if more than ~10 files).');
  process.exit(1);
}
const warn = changed.length > 10 ? ` (WARNING: ${changed.length} files, stop rule says ask Mahdi above ~10)` : '';
console.log(`scope-check ${id}: ok, ${changed.length} file(s) changed, all in scope${warn}`);
