# Factory log

## 2026-12-12 · B0 — repo and baseline
- **What:** Vite + TypeScript + Vitest + Playwright scaffold; live v23 (artifact version 1797106539-a773) copied to `legacy/` (sha256 checked) and as the running `index.html`; generated `docs/legacy-map.md`; CLAUDE.md v2 (stack line rewritten to plain TS, no framework, per Mahdi's 12 Dec brief); docs; agent files; 30 baseline Playwright tests (×2 phone sizes) for the 10 must-keep items; data-lint; GitHub Actions CI.
- **Why:** Step B must not change anything for the user, so the current behaviour is pinned by tests before any code moves.
- **Tests:** `npm run check`. Playwright runs in CI (the build workspace has no browser).
- **Rollback:** nothing to roll back; the live app is still the Claude artifact.
