# S02 · Content as data files — SPEC v1

Status: built · Group: 1 · Owner of the code: builder · Group OK from Mahdi: 14 Dec 2026 (plan validated)

## 1. Goal
All worship texts live in checked data files, copied exactly from v23, so no screen ever types a dhikr, hadith or ayah.

## 2. Rules and behaviours it carries
- CLAUDE.md rule 4 (never invent or reword): `tools/extract-content.mjs --check` fails if a file differs from v23.
- Every entry with a virtue has `source` and `grade`: `tools/data-lint.mjs`, `tests/unit/content.test.ts`.
- MK3.2–MK3.7 and the day-specific table (`docs/spec/must-keep.md`): `tests/unit/content.test.ts`.

## 3. Screens
None. Source: `reference/v23/index.html` lines 1197–1449 (adhkar, schedule, library, Friday and fasting items, hour dhikr); `quran.json`, `nawawi.json`.

## 4. Data it owns
`src/content/schedule.json` (6 periods, 55 items), `library.json` (16 categories, 83 items), `adhkar.json` (morning 14, evening 12, sleep 8, after prayer 8, hour dhikr 10 × 100), `quran.json`, `nawawi.json` (exact copies). Read-only in the app.

## 5. Options
None.

## 6. Acceptance tests (written first)
- `tests/unit/content.test.ts`: periods, the 5 prayers, the 8 day-specific items and their rules, Friday and fasting display, sources and grade fields, library, hour dhikr, Nawawi loads.
- `npm run content:check`: exact copy of v23 and the data lint.

## 7. Files it may touch
- `src/content/**`
- `tools/extract-content.mjs`
- `tools/data-lint.mjs`
- `tests/unit/content*`
- `package.json`
- `docs/decisions.md`
- `docs/index.md`

## 8. Out of scope
Showing the texts (screens from S04), setting grades (a qualified person; see D-S02-1).

## 5-line summary for Mahdi
1. Every dhikr, hadith and verse of v23 is now in data files, copied by a tool, never retyped.
2. A check fails if any text differs from v23 by a single letter.
3. Friday, Thursday-night and fasting items carry their day rule and show only on their days.
4. All 263 virtue texts have their source; none has a grade yet, because v23 had none.
5. Your choice: who fills in the grades (you, a teacher you trust, or leave "source only" for the MVP).
