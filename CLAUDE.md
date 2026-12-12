# منهاجي الإيماني (Manhaji) — rules for Claude Code · rules v1 (12 Dec 2026)

Arabic (RTL) daily Islamic companion: prayers, qada, adhkar, offline Quran, 40 Nawawi, tasbih, Iman score, guided mode, AI coach.
Goal: turn the working web app (`legacy/`, live v23) into an Android app (Google Play), offline-first; accounts + cloud sync later.
Owner: Mahdi (non-technical, Marrakech). He tests on an Android phone (3-button nav bar).

## Read first (every conversation), nothing more
1. This file. 2. `docs/index.md` (one-page map, current step). 3. The current feature's `SPEC.md`. 4. Last entry of `docs/factory-log.md`.
Then say the plan in 5 lines before touching code.

## Never read `legacy/index.html` or `public/legacy/app.js` whole
About 470 KB. Use `docs/legacy-map.md` (line ranges of every block, section and name), then open only that range (`sed -n 'A,Bp'`).
`legacy/` is the frozen v23 reference: never edit it (`npm run lint:data` fails if it changes). Quran/hadith JSON is read by scripts, never pasted into a conversation.

## How Step B works (strangler)
The running app is `index.html` (markup) + `public/legacy/app.js` (the old script) + `public/legacy/early.css` and `late.css` (the old styles), all moved unchanged from v23 and shrinking over time. A feature moves into `src/features/<id>-<name>/` as TypeScript with tests,
the old code for it is deleted from those files, and the baseline tests in `tests/e2e/` stay green. Nothing changes for the user.

## Rules
1. One feature per conversation. One feature or fix per branch. No "while I'm here" refactors.
2. Tests first. `npm run check` (typecheck + unit + data-lint + guard tests + build + Playwright at 360x645 and 360x560; `check:fast` skips Playwright) green before every commit. Never delete or weaken a test to make it pass.
3. **Never drop a feature listed in `docs/features-must-keep.md`.** Each item has a test in `tests/e2e/must-keep.spec.ts`.
4. Stored data: never rename or reshape `manhaj.v1` (or `manhaj.tv`, `manhaj.oh`) without a migration + a test using a real old export; bump its version. Migrations never delete data and back up first.
5. Content is data: adhkar/hadith/virtues in `src/data/*.json`, each with `source` and `grading`. Copy texts exactly from `legacy/`. Never invent or "improve" a hadith; unsure → `needs_review` and tell Mahdi.
6. No secret in the repo or the app. `.env` is git-ignored.
7. No new dependency (even dev or types-only) without a written reason in `docs/decisions.md` and Mahdi's OK.
8. New behaviour behind a flag (`src/flags.ts`), off by default, until tested on a real phone. Step B moves add no new behaviour.
9. UI: RTL first, 44 px touch targets, design tokens only (Nour, no raw colours in new code), works at 360x645 and 360x560, large fonts, offline.
10. Features talk only through `src/core/`, never through each other's insides.
11. Save tokens: clear between features. Architect (Opus) plans and reviews, builder (Sonnet) codes, tester (Haiku) tests and compares text. Agents read only failures from test output.
12. After 2 failed fixes on the same error, stop and hand it to the architect.
13. End of each feature: entry in `docs/factory-log.md` (what, why, tests, rollback), registry row in `docs/features.md`, tag `feature-Fxx`. End of a step: tag `step-B` etc.
14. **Stop and ask Mahdi** if a task touches more than ~10 files, payments, sign-in, deleting user data, a must-keep feature's behaviour, a new library, the shape of stored data, or the spec is unclear.
15. Main is protected: work on a branch, open a PR, merge only after review and Mahdi's OK.

## The team and commands
Agents in `.claude/agents/` (architect, builder, tester, content-checker, reviewer); commands `/status`, `/feature Fxx`, `/check`, `/handoff` (see `docs/agents.md`). A guard hook blocks edits to `legacy/`, secrets, rules and CI, pushes to main and new packages. `node tools/scope-check.mjs Fxx` keeps a branch inside its SPEC. Branches: `feature/Fxx-name`, `fix/…`, `agents/…`.

## Reply format to Mahdi
English, short, a table, no code unless he asks.

## Stack (decided 12 Dec 2026)
Plain HTML/CSS + TypeScript (strict), no framework · Vite · Vitest (unit) + Playwright (Chromium, phone viewports) · Git/GitHub with CI.
Step C: Capacitor (app id `com.mahdicorp.manhaji`, minSdk 26) with local notifications. Steps D–E: Supabase, AI credits. Details: `docs/decisions.md`. Full rules: `docs/rulebook.md` (read only the part you need).
