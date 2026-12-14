import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check } from './guard-rules.mjs';

const edit = (file_path) => ({ tool_name: 'Edit', tool_input: { file_path } });
const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const read = (file_path, limit) => ({ tool_name: 'Read', tool_input: { file_path, limit } });
const ROOT = 'C:\\Users\\Asus\\minhaji';

test('blocks edits to frozen and protected files', () => {
  for (const p of ['reference/v23/index.html', `${ROOT}\\reference\\v23\\quran.json`, '.env', '.env.local', 'android/release.keystore', 'CLAUDE.md', 'docs/audit-rules.md', '.claude/hooks/guard-rules.mjs', '.github/workflows/check.yml', 'package-lock.json'])
    assert.ok(check(edit(p), ROOT), p);
});
test('allows normal edits', () => {
  for (const p of ['src/screens/home/Home.tsx', `${ROOT}\\tests\\e2e\\home.spec.ts`, '.env.example', 'docs/steps.md', 'src/core/prayer-times.ts'])
    assert.equal(check(edit(p), ROOT), null, p);
});
test('big files only in small ranges', () => {
  assert.ok(check(read('reference/v23/index.html')));
  assert.ok(check(read('reference/v23/index.html', 2000)));
  assert.equal(check(read('reference/v23/index.html', 120)), null);
  assert.ok(check(read('src/content/quran.json')));
  assert.equal(check(read('docs/plan.md')), null);
  assert.ok(check(read('.env')));
});
test('blocks dangerous commands', () => {
  for (const c of ['git push origin main', 'git push -u origin main', 'git push --force origin x', 'git push -f', 'git reset --hard HEAD~1', 'git tag -d feature-F01', 'rm -rf src', 'Remove-Item src -Recurse -Force', 'npm install lodash', 'npm i -D jsdom', 'yarn add x', 'cat reference/v23/index.html'])
    assert.ok(check(bash(c)), c);
});
test('allows normal commands', () => {
  for (const c of ['npm install', 'npm ci', 'npm run check', 'git push -u origin step/S04-home', 'git merge origin/main', 'git status', "sed -n '2356,2374p' reference/v23/index.html", 'rm src/old.ts'])
    assert.equal(check(bash(c)), null, c);
});
