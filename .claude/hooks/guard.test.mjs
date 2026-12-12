import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check } from './guard-rules.mjs';

const edit = (file_path) => ({ tool_name: 'Edit', tool_input: { file_path } });
const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const read = (file_path, limit) => ({ tool_name: 'Read', tool_input: { file_path, limit } });
const ROOT = 'C:\\Users\\Asus\\minhaji';

test('blocks edits to frozen and protected files', () => {
  for (const p of ['legacy/index.html', `${ROOT}\\legacy\\quran.json`, '.env', '.env.local', 'android/release.keystore', 'docs/rulebook.md', '.claude/hooks/guard-rules.mjs', '.github/workflows/check.yml', 'package-lock.json'])
    assert.ok(check(edit(p), ROOT), p);
});
test('allows normal edits', () => {
  for (const p of ['src/features/F12-missed/index.ts', `${ROOT}\\tests\\e2e\\must-keep.spec.ts`, '.env.example', 'docs/features.md', 'public/legacy/app.js'])
    assert.equal(check(edit(p), ROOT), null, p);
});
test('big files only in small ranges', () => {
  assert.ok(check(read('legacy/index.html')));
  assert.ok(check(read('public/legacy/app.js', 2000)));
  assert.equal(check(read('public/legacy/app.js', 120)), null);
  assert.equal(check(read('docs/legacy-map.md')), null);
  assert.ok(check(read('.env')));
});
test('blocks dangerous commands', () => {
  for (const c of ['git push origin main', 'git push -u origin main', 'git push --force origin x', 'git push -f', 'git reset --hard HEAD~1', 'git tag -d feature-F01', 'rm -rf src', 'Remove-Item src -Recurse -Force', 'npm install lodash', 'npm i -D jsdom', 'yarn add x', 'cat legacy/index.html'])
    assert.ok(check(bash(c)), c);
});
test('allows normal commands', () => {
  for (const c of ['npm install', 'npm ci', 'npm run check', 'git push -u origin feature/F12-missed', 'git merge origin/main', 'git status', "sed -n '2356,2374p' legacy/index.html", 'rm src/old.ts'])
    assert.equal(check(bash(c)), null, c);
});
