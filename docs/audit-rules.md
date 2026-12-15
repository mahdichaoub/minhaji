# Audit rules — the new app meets all of them (rules v2)

From the v23 audit of 13 Dec 2026 (`manhaji-v23-audit.pdf`). Each rule has a test; a step that touches the area adds or extends that test. Changing this file needs Mahdi's OK.

| Id | Area | Rule | Test | From audit |
|---|---|---|---|---|
| R01 | Offline | All 5 fonts (Amiri, Amiri Quran, IBM Plex Sans Arabic, Reem Kufi, Oswald; OFL) are packed in the app. No request leaves the phone. Works in flight mode. | e2e `smoke` (no outside request), fonts check in S03 | U1, A9 |
| R02 | Phone reminders | Reminders reach the phone with the app closed, at the exact minute, and are set again after a restart. | S14 | A5, A12 |
| R03 | Saving | Each change is saved at once in small records with a version number. A failed save shows a warning. Backup file can be saved and restored. | S01 storage tests, S15 | A7, X1 |
| R04 | Tap size | Every button and tappable thing is at least 48 × 48 dp (header buttons, chips, page dots, menu handle included). | S03 size test on every screen | U8 |
| R05 | Text size | Text at least 13 px; adhkar notes at least 14 px. Works with the phone's large-text setting (up to 130 %). | S03 size test | U4 |
| R06 | Contrast | Text contrast at least 4.5 : 1 in light and night looks. | S03 contrast test on every screen | U2, F8 |
| R07 | One count | Home, calendar, tasks and Progress use one counting function (`core/counts`). Their numbers always agree. | S01 + each screen | F10 |
| R08 | Number animations | Counting animations go from 0 up to the value, never below 0. | S03 | F1 |
| R09 | Card decks | Dots match the number of cards. Above 7 cards a counter «3 / 12» replaces the dots. | S03 | F5, F9 |
| R10 | Nothing cut off | No button or text hidden or cut at 360×560, 360×690 and 412×915. | e2e at the 3 sizes, every screen | F11 |
| R11 | Menu | The pull-out menu stays open until closed. Its handle never covers text. | S03 | F3, F4 |
| R12 | Useful first view | The first card of each page shows its main content, never an empty space. | each screen | F6 |
| R13 | Time words | Never «0 min»: under one minute the text says the prayer time has come. | S01 | F12 |
| R14 | Back button | Android back closes the top view first and never quits by surprise. | S03, S13 | U3 |
| R15 | Layout | Lists scroll down; only card decks move sideways. | each screen | U5, U6 |
| R16 | Night look | One night look, the same for the phone's dark mode and after Maghrib. | S03 | U7 |
| R17 | Motion | Page turns and card flips only; no tilt, no parallax. The pull-out menu may also slide in from the left edge (about 0.4 s), as in v23 (Mahdi's OK, 15 Dec 2026). Reduced-motion setting stops all motion. | S03 | U10 |
| R18 | Battery | No timer runs while nothing changes on screen. | S03 | A4 |
| R19 | Content | Every hadith and dhikr has its own `source` and `grade` field. Nothing invented or reworded. | S02 data-lint | A10 |
| R20 | Prayer times | Checked against the official Ministry of Habous timetable for Marrakech and 2 other cities. | S01 | A11 |
| R21 | Kept from v23 | Right-to-left layout, Latin digits, an accessible label on every button. | each screen | U11, U12 |
