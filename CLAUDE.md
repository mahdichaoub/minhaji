# منهاجي الإيماني (Manhaji) — rules for Claude Code · rules v2 (14 Dec 2026)

Arabic (RTL) daily Islamic companion: prayers, adhkar, Quran, 40 Nawawi, tasbih, progress, reminders.
**Fresh build** from the spec, as an Android app (Capacitor), fully offline. v23 is only a read-only model in `reference/v23`.
Owner: Mahdi (non-technical, Marrakech). He tests on an Android phone (3-button nav bar).

## Read first (every conversation), nothing more
1. This file. 2. `docs/index.md` (map and current step). 3. The current step's `docs/steps/Sxx-name/SPEC.md`. 4. Last entry of `docs/factory-log.md`.
Then say the plan in 5 lines before touching code.

## Sources of truth
- What to build: `docs/plan.md` (steps), `docs/spec/` summaries of the spec docs, `docs/audit-rules.md` (R01–R21), `docs/acceptance.md` (behaviours to pass).
- How it behaves, reads and looks: `reference/v23` (never edit; never read `index.html`, `quran.json` or `nawawi.json` whole — `grep -n` then `sed -n 'A,Bp'`).
- Where the spec and the v23 handoff disagree, the newer decision wins (`docs/decisions.md`).

## Layers (code lives here)
| Folder | Holds | Rule |
|---|---|---|
| `src/core/` | dates, hijri, prayer times, day rules (Friday, fasting, day from Fajr to Fajr), counts, time words | No UI, no storage, no phone APIs. Pure functions with tests. |
| `src/content/` | Quran, Nawawi, adhkar, schedule as JSON + loaders | Data only; every item has `source` and `grade`; copied from `reference/v23` exactly |
| `src/storage/` | saving, versions, backup, import of `manhaj.v1` | Every saved shape has `schemaVersion`; migrations never delete data |
| `src/ui/` | tokens (Nour), icons, fonts, shared parts (deck, pull-out menu, sheet, counter, button) | Built once, used by all screens |
| `src/screens/<name>/` | one folder per screen | Uses core, content, storage, ui; never another screen's insides |
| `src/native/` | Capacitor: notifications, back button, app lifecycle | The only layer that talks to the phone |

## Rules
1. One step per branch and PR (`step/Sxx-name`). No "while I'm here" changes.
2. Tests first. `npm run check` (types, unit, guard, reference, build, Playwright at 360×560, 360×690, 412×915) green before every commit. Never delete or weaken a test.
3. Every rule in `docs/audit-rules.md` holds from the first screen. Every behaviour in `docs/acceptance.md` gets its test in its step.
4. Content is data: never invent, reword or "improve" Quran, hadith or dhikr text. Unsure → `needs_review: true` and tell Mahdi.
5. Stored data has a version; a change of shape = migration + test with an old export.
6. No secret in the repo or the app. `.env` is git-ignored.
7. No new dependency (even dev or types-only) without a reason in `docs/decisions.md` and Mahdi's OK.
8. UI: RTL, 48 dp tap targets, text ≥ 13 px (adhkar notes ≥ 14 px), contrast ≥ 4.5, Nour tokens only (no raw colours outside `src/ui/tokens`), Reem Kufi for big titles only, Latin digits, a label on every button, works offline and with large fonts.
9. After 2 failed fixes on the same error, stop and hand it to the architect.
10. End of each step: entry in `docs/factory-log.md` (what, why, tests, rollback) and its row in `docs/plan.md`. End of a group: tag `group-N` after Mahdi merges.
11. **Stop and ask Mahdi** if a task touches more than ~15 files outside its SPEC, payments, sign-in, deleting user data, a new library, the shape of stored data, Play Console or paid services, or the spec is unclear.
12. main is Mahdi's: work on a branch, open a PR with screen pictures, never merge. He merges after looking (pick 3).

## The team and commands
Agents in `.claude/agents/` (architect, builder, tester, content-checker, reviewer); commands `/status`, `/step S04`, `/spec`, `/build`, `/test`, `/review`, `/check`, `/handoff` (see `docs/agents.md`). A guard hook blocks edits to `reference/`, secrets, rules and CI, pushes to main and new packages. `node tools/scope-check.mjs S04` keeps a branch inside its SPEC.

## Reply format to Mahdi
English, short, a table, no code unless he asks.

## Stack (decided)
React + TypeScript (strict) · Vite · Vitest + Testing Library (unit and screen tests) + Playwright (Chromium, 3 phone sizes) · GitHub Actions · Capacitor (app id `com.mahdicorp.manhaji`, minSdk 26) with local notifications. After the MVP: Supabase accounts and sync, AI coach with credits, Google Play.
