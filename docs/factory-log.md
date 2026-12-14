# Factory log

## S00 · Foundation (14 Dec 2026)
- **What:** fresh main for the new build: React + TypeScript + Vite placeholder app, tests at 3 phone sizes, GitHub check workflow, v23 copied to `reference/v23` (read-only, checked by hash), rules v2, team and guard carried over from closed PR 3 and pointed at the fresh build, audit rules R01–R21, acceptance list from the 30 old must-keep tests.
- **Why:** Mahdi chose a fresh build from the spec (14 Dec); old PRs 1–3 closed without merging (branches kept).
- **Tests:** unit (app shell), guard (5), reference hash, build, Playwright smoke (RTL, no errors, no outside request) at 360×560, 360×690, 412×915.
- **Rollback:** close the PR; main stays at its first commit.
