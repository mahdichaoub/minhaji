# S01 · Rules of the day — SPEC v1

Status: built · Group: 1 · Owner of the code: builder · Group OK from Mahdi: 14 Dec 2026 (plan validated)

## 1. Goal
Every screen gets the same, tested answer to: what day and period is it, when is each prayer, is today Friday or a fasting day, how many tasks are done, and how to say "in 25 minutes".

## 2. Rules and behaviours it carries
- R03 saving: `tests/unit/storage.test.ts`.
- R07 one count: `tests/unit/core-counts.test.ts`.
- R13 time words: `tests/unit/core-time-words.test.ts`.
- R20 prayer times vs the Ministry of Habous: `tests/unit/core-prayer-times.test.ts` (fixture `tests/unit/fixtures/habous-2026-12-14.json`).
- MK3.2–MK3.7 Friday and fasting days, feast-day exclusion, Moroccan offsets: `tests/unit/core-day.test.ts`, `core-prayer-times.test.ts`.

## 3. Screens
None. Behaviour from `reference/v23` lines 1427 (fasting), 1455 (cities), 1500–1516 (prayer times), 1518–1521 (time), 1657–1658 (hijri), 1665 and 2977 (countdown wording).

## 4. Data it owns
`src/storage/store.ts`: records under `manhaji.<key>`, each `{ schemaVersion: 1, savedAt, value }`. Keys are chosen by later steps.

## 5. Options
City (11 cities), minutes per prayer (−30…+30), hijri correction (default −1 for Morocco, see D-S01-2). Stored by the settings screen in a later step.

## 6. Acceptance tests (written first)
- Unit: `core-time`, `core-prayer-times`, `core-day`, `core-counts`, `core-time-words`, `storage`.
- Same results as v23 where v23 was right; new tests where the audit found gaps (feast days, 0-minute wording, failed saves, ministry check).

## 7. Files it may touch
- `src/core/**`
- `src/storage/**`
- `tests/unit/core-*`
- `tests/unit/storage*`
- `tests/unit/reference.ts`
- `tests/unit/fixtures/**`
- `docs/decisions.md`
- `docs/index.md`

## 8. Out of scope
Screens, alerts, phone reminders, backup file and v23 import (S15).

## 5-line summary for Mahdi
1. The app now knows the day: prayer times for 11 cities, the hijri date, Friday, fasting days and feast days.
2. The day runs from Fajr to Fajr, in 6 parts (the 5 prayers and the night).
3. Prayer times match the Ministry of Habous within 1 minute for Marrakech, Casablanca and Rabat.
4. One counting rule for every screen, and countdowns never say "0 minutes".
5. Two small findings need your choice: sunrise is 3–5 minutes late, and the hijri date needed a −1 day correction.
