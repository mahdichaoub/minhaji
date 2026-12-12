# Factory log

## 2026-12-12 · B0 — repo and baseline
- **What:** Vite + TypeScript + Vitest + Playwright scaffold; live v23 (artifact version 1797106539-a773) copied to `legacy/` (sha256 checked) and as the running `index.html`; generated `docs/legacy-map.md`; CLAUDE.md v2 (stack line rewritten to plain TS, no framework, per Mahdi's 12 Dec brief); docs; agent files; 30 baseline Playwright tests (×2 phone sizes) for the 10 must-keep items; data-lint; GitHub Actions CI.
- **Why:** Step B must not change anything for the user, so the current behaviour is pinned by tests before any code moves.
- **Tests:** `npm run check`. Playwright runs in CI (the build workspace has no browser).
- **Rollback:** nothing to roll back; the live app is still the Claude artifact.

## 2026-12-12 · B1 — old code out of the page file
- **What:** the main v23 script (1,970 lines) moved to `public/legacy/app.js`; the 31 style blocks moved, in order, to `public/legacy/early.css` (21 blocks, before the script) and `late.css` (10 blocks, after). `index.html` is now 158 lines of markup.
- **Why:** later steps delete feature code from small files instead of one 3,565-line page.
- **Tests:** `tools/move-check.mjs` proves nothing changed but the place (script byte-identical, CSS identical and in order, markup identical but blank lines); baseline e2e in CI.
- **Rollback:** revert the B1 commit.

## 2026-12-12 · Agent setup (rules v1)
- **What:** agents architect, builder, tester, content-checker, reviewer with models and write limits; commands /feature, /spec, /build, /test, /review, /check, /status, /handoff; guard hook (`.claude/hooks/`) with 5 tests; `tools/scope-check.mjs`; SPEC template; `docs/agents.md`; `docs/guide-windows.md`; `check:fast`; `.gitattributes`.
- **Why:** Mahdi asked to put the environment and agentic engineering first. Feature moves pause after B1.
- **Tests:** `npm run check:fast` (includes `guard:test`); scope check tried on a throwaway feature.
- **Rollback:** revert the PR.
