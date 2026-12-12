# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-12 | Stack: plain HTML/CSS + TypeScript (strict), no framework; Vite; Vitest; Playwright; GitHub CI. Step C adds Capacitor | Mahdi approved Vite and a new private repo "manhaji" on 12 Dec. The kit draft said React, but the v23 app is plain JS with inline handlers; a framework would mean a rewrite, not a split, and risks dropping must-keep features |
| 2026-12-12 | Strangler approach: `index.html` (copy of v23) keeps running; features move to `src/features/` one at a time and their old code is deleted | The user sees no change at any point; each step is small and testable |
| 2026-12-12 | Legacy main script stays a classic script while it shrinks | It relies on global functions and inline `onclick`; module scripts would break them |
| 2026-12-12 | No jsdom and no @types/node for now | Rule: no new dependency without Mahdi's OK. Config files are left out of `tsc`; file checks live in `tools/*.mjs` |
| 2026-12-12 | Playwright tests run in GitHub Actions | The build workspace cannot download a browser. Tests use fixed clock, Africa/Casablanca time zone, ar-MA locale, phone sizes 360×645 and 360×560, fonts blocked (offline) |
| 2026-12-12 | Node 22 in CI | Matches the build workspace; Mahdi's PC can run Node 22 or newer |
| 2026-12-12 | Agent team: architect (opus), builder (sonnet), tester (haiku), content checker (sonnet) | Rulebook; B0 itself was done by one Opus session |
| 2026-12-12 | B1 keeps the old script as a classic script file in `public/legacy/`, loaded at its old place; styles split into two files (before and after the script) so their order and timing stay the same | Pure move with zero behaviour change; Vite leaves `public/` files untouched. TypeScript entry `src/main.ts` arrives with the first moved feature |
| 2026-12-12 | Agent setup before more feature moves: 5 agents, 8 commands, a guard hook, a scope check, `.gitattributes` (LF everywhere so hash checks pass on Windows) | Mahdi's priority on 12 Dec: environment and agentic engineering first. Guards make the rulebook's "never" rules automatic instead of trusting each agent |
| 2026-12-12 | Content checker runs on Haiku (rulebook), reviewer is a separate Opus agent file | Matches the rulebook's team table |
