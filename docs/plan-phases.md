# Plan: steps A–F

| Step | What | State |
|---|---|---|
| A | Design: Nour design and icons (v18 → v23) | done |
| B | Split `index.html` into TypeScript modules, one feature at a time, tests first, no change for the user | in progress |
| C | Capacitor Android shell, offline, local notifications | later |
| D | Optional account + cloud data (Supabase) | later |
| E | AI free quota + credits (Play Billing) | later |
| F | Closed test (12 testers, 14 days), store release | later |

## Step B milestones

| # | Milestone | Done when |
|---|---|---|
| B0 | Repo, Vite + TS + Vitest + Playwright, v23 in `legacy/`, legacy map, CLAUDE.md, baseline must-keep tests, CI | CI green on the PR, Mahdi merges |
| B1 | Main script moves from `index.html` to `public/legacy/app.js`; styles to `public/legacy/early.css` + `late.css` — same code, same order, same behaviour | move-check + baseline green |
| B2 | Shared core: storage (`manhaj.v1` read/write with tests on real exports), clock/date/hijri helpers, `$`/`esc` UI helpers | unit + baseline green |
| B3 | Pure rules first: F03 prayer times, fasting/Friday rules, alerts (F04 logic), Iman score (F10 logic) — easiest to unit-test | per feature |
| B4 | Screens one by one: F12, F09, F08, F07, F05, F06, F04, F10, F11, F14 reader, F01 last | per feature |
| B5 | `index.html` holds only markup; tag `step-B` | Mahdi tries the build on his phone |

Each feature: SPEC → Mahdi OKs 5-line summary → tests → move → content check → review → merge → tag `feature-Fxx`.
