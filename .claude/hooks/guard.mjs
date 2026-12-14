// PreToolUse hook: reads the tool call as JSON on stdin; exit 2 blocks it and tells Claude why.
import { check } from './guard-rules.mjs';
let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  let input;
  try { input = JSON.parse(raw || '{}'); } catch { process.exit(0); }
  const why = check(input, process.env.CLAUDE_PROJECT_DIR || input.cwd || '');
  if (why) { process.stderr.write(`Blocked by the Manhaji guard: ${why}\n`); process.exit(2); }
  process.exit(0);
});
