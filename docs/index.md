# Manhaji — one-page map

**Current step: B (split into TypeScript modules).** B0 = repo, legacy reference, baseline tests. B1 = old script and styles moved out of `index.html` unchanged. Next: B2 (shared core).

| Path | What |
|---|---|
| `CLAUDE.md` | Rules for every conversation |
| `index.html` | The running app's markup (v23, unchanged) |
| `public/legacy/` | The old script `app.js` and styles `early.css`, `late.css`, moved unchanged from v23; they shrink as features move to `src/`. Use the legacy map; `app.js` line = legacy line − 1195 |
| `legacy/` | Frozen v23 reference: `index.html`, `quran.json`, `nawawi.json`. Read-only |
| `public/` | Files the app fetches: `quran.json`, `nawawi.json` |
| `src/core/` | Shared core (storage, clock, dates, UI helpers) — features use only this |
| `src/features/<id>-<name>/` | One folder per feature: `SPEC.md`, code, tests |
| `tests/e2e/must-keep.spec.ts` | Baseline tests, one per must-keep item |
| `tests/unit/` | Vitest unit tests |
| `tools/legacy-map.mjs` | Builds `docs/legacy-map.md` |
| `tools/move-check.mjs` | Proves B1 only moved code (drop in B2) |
| `tools/data-lint.mjs` | Legacy untouched, map current, Quran/Nawawi whole |
| `docs/features.md` | Feature registry and board |
| `docs/features-must-keep.md` | What can never be dropped |
| `docs/plan-phases.md` | Steps A–F and the Step B order |
| `docs/decisions.md` | Stack and design decisions |
| `docs/factory-log.md` | One entry per finished feature/step |
| `docs/legacy-map.md` | Line ranges inside `legacy/index.html` (generated) |
| `docs/rulebook.md` | Full build rulebook (read only your part) |
| `.claude/agents/` | Architect, builder, tester, content checker, reviewer |
| `.claude/commands/` | `/status`, `/feature Fxx`, `/spec`, `/build`, `/test`, `/review`, `/check`, `/handoff` |
| `.claude/hooks/` + `.claude/settings.json` | Guard that blocks unsafe edits and commands (tested by `npm run guard:test`) |
| `tools/scope-check.mjs` | Keeps a feature branch inside its SPEC's file list |
| `docs/agents.md` | The team, the loop, guards, branch and tag rules |
| `docs/guide-windows.md` | How Mahdi runs it on his PC |
| `docs/templates/SPEC.md` | The 8-part SPEC template |

Commands: `npm run dev` · `npm run check` (all checks) · `npm run check:fast` (no browser) · `npm run e2e` · `npm run map` · `npm run lint:data`.
