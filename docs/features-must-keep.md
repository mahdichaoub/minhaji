# Features that must never be dropped

From the handoff (v5 → v23) and Mahdi's messages. Each item has a baseline test in `tests/e2e/must-keep.spec.ts` (test name starts with the id). A change that breaks one of these tests is not merged.

| Id | Must keep | Test |
|---|---|---|
| MK1 | Left pull-out menu on every page except Home, and over full-screen screens; Home keeps its horizontal bar | MK1 (6 tests) |
| MK2 | Home alerts; eve reminders before Friday and fasting days | MK2 (5 tests) |
| MK3 | Vertical task list; Friday items only on Friday; fasting only Monday, Thursday and 13th–15th hijri, never in Ramadan or on feast days | MK3 (7 tests) |
| MK4 | Adhkar never duplicated | MK4 |
| MK5 | Guided mode «ابدأ»; auto-advance; card flip | MK5 (3 tests) |
| MK6 | Coach reader, full screen | MK6 |
| MK7 | Hour dhikr: counter of 100 per hour, also a tasbih category | MK7 (2 tests) |
| MK8 | «ما لم أنجزه اليوم» list | MK8 |
| MK9 | Whole Quran offline with bookmarks; 40 Nawawi | MK9 (2 tests) + data-lint |
| MK10 | Nour design, right-to-left | MK10 |

Not yet covered by a test (add before the feature that owns them moves): feast-day fasting exclusion (Eid dates), Moroccan prayer-time offsets, tasbih goal, khatma target, backup/import of `manhaj.v1`.
