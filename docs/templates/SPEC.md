# Sxx · <step name> — SPEC v1

Status: draft · Group: N · Owner of the code: builder · Group OK from Mahdi: (date)

## 1. Goal
One line: what the user gets.

## 2. Rules and behaviours it carries
Audit rules (R ids from `docs/audit-rules.md`) and behaviours (MK ids from `docs/acceptance.md`) this step must pass, with the test that proves each.

## 3. Screens
What the user sees and touches, card by card. The `reference/v23` line ranges that show how it behaves and looks (found with `grep -n`), e.g. `reference 2356–2374`.

## 4. Data it owns
Stored keys and their `schemaVersion`. Any change of shape = migration + old-export test + Mahdi's OK.

## 5. Options
Each setting the user can change, its default, and where it is stored.

## 6. Acceptance tests (written first)
- Unit: `tests/unit/<file>.test.ts` — …
- Screen: `tests/unit/<file>.dom.test.tsx` — …
- E2E: `tests/e2e/<file>.spec.ts` — …
E2E at 360×560, 360×690 and 412×915, RTL, offline.

## 7. Files it may touch
The builder opens and changes only these (globs in backticks). `node tools/scope-check.mjs Sxx` enforces it.
- `src/screens/<name>/**`
- `tests/unit/<name>*`
- `tests/e2e/<name>*`

## 8. Out of scope
What this step does not do.

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker (if religious text). 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. … 2. … 3. … 4. … 5. …
