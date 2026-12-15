# Acceptance list — behaviours the new app must pass

The 30 must-keep tests written for v23 (closed PR 1) clicked v23's own buttons, so they cannot run on the new app. What each one checked is kept here. The step that builds the behaviour writes the new test (same id) for the new app.

| Id | Behaviour | Step |
|---|---|---|
| MK1.1 | Home has the bottom tab bar (الرئيسية lit), no pull-out menu (D-S17-1) | S03, S04, S17 |
| MK1.2 | Every page has the same tab bar: الرئيسية، الورد، المسبحة، المزيد; «المزيد» lists the other pages (D-S17-1; was the left pull-out menu) | S03, S17 |
| MK1.3 | Full-screen views reach every page through «الأقسام», even when opened from Home (D-S17-1) | S03, S17 |
| MK2.1 | Missed prayers yesterday raise an alert on Home | S12 |
| MK2.2 | Eve of Friday: reminder on Thursday | S12 |
| MK2.3 | No Friday reminder on Tuesday | S12 |
| MK2.4 | Eve of a fasting day: reminder on Sunday before Monday | S12 |
| MK2.5 | No fasting reminder in Ramadan | S12 |
| MK3.1 | Tasks show as one vertical list | S05 |
| MK3.2 | Friday: Surat al-Kahf task on Friday | S01, S05 |
| MK3.3 | Friday items hidden on other days | S01, S05 |
| MK3.4 | Fasting task on Monday | S01, S05 |
| MK3.5 | No fasting task on Tuesday | S01, S05 |
| MK3.6 | Fasting task on a white day (15th hijri) | S01, S05 |
| MK3.7 | No fasting task in Ramadan, even on Monday | S01, S05 |
| MK4 | Adhkar never duplicated inside a period | S02 |
| MK5.1 | «ابدأ» starts and ends guided mode | S05 |
| MK5.2 | Auto-advance: after a task is done the next one is highlighted | S05 |
| MK5.3 | Card flip: finishing the current card turns to the next card | S05 |
| MK6 | Coach reader, full screen, word by word | after the MVP (AI step) |
| MK7.1 | Hour dhikr: counter of 100 per hour counts each tap | S06 |
| MK7.2 | Hour dhikr is a category in the tasbih screen | S06 |
| MK8 | «ما لم أنجزه اليوم» lists open tasks; a tap opens the task | S05 |
| MK9.1 | Quran opens offline; a hold saves the place | S07 |
| MK9.2 | 40 Nawawi opens with the first hadith | S08 |
| MK10 | Design tokens (Nour, then teal and amber in S17), right-to-left page | S00 (RTL), S03, S17 (tokens) |
| MK11 | App starts with no script errors, offline fonts | S00 (no errors, no outside request), S03 (fonts) |

Also to add before their step (were not covered in v23): feast-day fasting exclusion (S01), Moroccan prayer-time offsets (S01), tasbih goal (S06), khatma target (S07), backup and import of `manhaj.v1` (S15).
