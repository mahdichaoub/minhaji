// Safety guard for every Claude Code session in this repo (rulebook: Version safety, Saving usage).
// Pure function so it can be tested with `node --test`. Used by guard.mjs (PreToolUse hook).
// Returns null to allow, or a short reason string to block.

const norm = (p = '') => String(p).replace(/\\/g, '/').replace(/^\.\//, '');
const rel = (p, root = '') => {
  const n = norm(p), r = norm(root).replace(/\/$/, '');
  return r && n.toLowerCase().startsWith(r.toLowerCase() + '/') ? n.slice(r.length + 1) : n;
};

const NO_EDIT = [
  [/^legacy\//, 'legacy/ is the frozen v23 reference. Never edit it.'],
  [/(^|\/)\.env($|\.)(?!example$)/, 'No secrets in the repo: .env files are off limits.'],
  [/\.(keystore|jks|pem|p12)$/i, 'Signing keys never go in the repo.'],
  [/^docs\/rulebook\.md$/, 'The rulebook changes only through a reviewed PR with Mahdi\'s OK. Ask him first.'],
  [/^\.claude\/hooks\//, 'The safety guard changes only through a reviewed PR with Mahdi\'s OK. Ask him first.'],
  [/^\.github\//, 'CI files change only through a reviewed PR with Mahdi\'s OK. Ask him first.'],
  [/^package-lock\.json$/, 'Lock file changes come from npm, after a new dependency is approved by Mahdi.'],
];

const BIG_FILES = [/^legacy\/index\.html$/, /^public\/legacy\/app\.js$/, /^(legacy|public)\/quran\.json$/, /^(legacy|public)\/nawawi\.json$/];

const BASH_BLOCK = [
  [/\bgit\s+push\b[^\n;&|]*\s(origin\s+)?(HEAD:)?(main|master)(\s|$)/, 'Never push to main. Push your feature branch and open a PR.'],
  [/\bgit\s+push\b[^\n;&|]*\s(-f|--force|--force-with-lease)\b/, 'No force push. History on shared branches is never rewritten.'],
  [/\bgit\s+reset\s+--hard\b/, 'git reset --hard can lose work. Ask Mahdi or the architect first.'],
  [/\bgit\s+(checkout|switch)\s+(main|master)\b[^\n;&|]*&&[^\n]*\bgit\s+(merge|commit)\b/, 'Never merge or commit on main. Use a PR.'],
  [/\bgit\s+tag\b[^\n;&|]*-d\b/, 'Tags are rollback points. Never delete one.'],
  [/\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r)\b/i, 'rm -rf is blocked. Delete single files by name.'],
  [/\b(Remove-Item)\b[^\n]*-Recurse/i, 'Recursive delete is blocked. Delete single files by name.'],
  [/\bnpm\s+(i|install|add)\b(\s+-\S+)*\s+[^\s-][^\n;&|]*/, 'No new dependency without a written reason in docs/decisions.md and Mahdi\'s OK. (Plain `npm install` or `npm ci` is fine.)'],
  [/\b(yarn|pnpm)\s+add\b/, 'No new dependency without Mahdi\'s OK.'],
  [/\bcat\s+[^\n|;&]*(legacy\/index\.html|public\/legacy\/app\.js|quran\.json|nawawi\.json)/, 'Too big to print whole. Use docs/legacy-map.md and sed -n \'A,Bp\' on a small range.'],
];

export function check(input, root = '') {
  const tool = input?.tool_name ?? '';
  const t = input?.tool_input ?? {};
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const p = rel(t.file_path ?? t.notebook_path, root);
    for (const [rx, why] of NO_EDIT) if (rx.test(p)) return why;
    return null;
  }
  if (tool === 'Read') {
    const p = rel(t.file_path, root);
    if (/(^|\/)\.env($|\.)(?!example$)/.test(p)) return 'No reading secrets.';
    if (BIG_FILES.some((rx) => rx.test(p)) && !(t.limit && t.limit <= 400))
      return `${p} is too big to read whole. Find the line range in docs/legacy-map.md, then read at most 400 lines (offset + limit).`;
    return null;
  }
  if (tool === 'Bash') {
    const c = String(t.command ?? '');
    for (const [rx, why] of BASH_BLOCK) if (why && rx.test(c)) return why;
    return null;
  }
  return null;
}
