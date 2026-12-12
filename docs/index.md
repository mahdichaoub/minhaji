# Manhaji — one-page map

**Current step: B (split into TypeScript modules).** Milestone B0 = repo, legacy reference, baseline tests. Next: B1 (move the main script out of `index.html`).

| Path | What |
|---|---|
| `CLAUDE.md` | Rules for every conversation |
| `index.html` | The running app (copy of v23 that shrinks as features move to `src/`) |
| `legacy/` | Frozen v23 reference: `index.html`, `quran.json`, `nawawi.json`. Read-only |
| `public/` | Files the app fetches: `quran.json`, `nawawi.json` |
| `src/core/` | Shared core (storage, clock, dates, UI helpers) — features use only this |
| `src/features/<id>-<name>/` | One folder per feature: `SPEC.md`, code, tests |
| `tests/e2e/must-keep.spec.ts` | Baseline tests, one per must-keep item |
| `tests/unit/` | Vitest unit tests |
| `tools/legacy-map.mjs` | Builds `docs/legacy-map.md` |
| `tools/data-lint.mjs` | Legacy untouched, map current, Quran/Nawawi whole |
| `docs/features.md` | Feature registry and board |
| `docs/features-must-keep.md` | What can never be dropped |
| `docs/plan-phases.md` | Steps A–F and the Step B order |
| `docs/decisions.md` | Stack and design decisions |
| `docs/factory-log.md` | One entry per finished feature/step |
| `docs/legacy-map.md` | Line ranges inside `legacy/index.html` (generated) |
| `docs/rulebook.md` | Full build rulebook (read only your part) |
| `.claude/agents/` | Architect, builder, tester, content checker |

Commands: `npm run dev` · `npm run check` (all checks) · `npm run e2e` · `npm run map` · `npm run lint:data`.
