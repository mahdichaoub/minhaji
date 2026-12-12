# Fxx · <feature name> — SPEC v1

Status: draft · Owner of the code: builder · Approved by Mahdi: (date, 5-line summary)

## 1. Goal
One line: what the user gets.

## 2. Must-keep items it carries
MK ids from `docs/features-must-keep.md` and their test names (they must stay green).

## 3. Screens
What the user sees and touches. Legacy line ranges it replaces (from `docs/legacy-map.md`), e.g. `legacy 2356–2374`.

## 4. Data it owns
Stored keys and their version, e.g. `manhaj.v1 → d[date].missed` (v1). Any change of shape = separate task + migration + Mahdi's OK.

## 5. Options and switches
Each option: flag name in `src/flags.ts`, default off. Step B moves add none.

## 6. Acceptance tests (written first)
- Unit: `tests/unit/<file>.test.ts` — …
- E2E: `tests/e2e/<file>.spec.ts` — …
Each at 360×645 and 360×560, RTL, offline.

## 7. Files it may touch
The builder opens and changes only these (globs in backticks). `node tools/scope-check.mjs Fxx` enforces it.
- `src/features/Fxx-name/**`
- `tests/unit/fxx-*.test.ts`
- `tests/e2e/fxx-*.spec.ts`
- `public/legacy/app.js` (delete lines A–B only)
- `index.html` (wire the module only)

## 8. Out of scope
What this feature does not do.

## Tasks (in order)
1. Tester writes failing tests. 2. Builder moves code. 3. Content checker (if religious text). 4. Tester runs checks. 5. Reviewer.

## 5-line summary for Mahdi
1. … 2. … 3. … 4. … 5. …
