# Build plan to the first MVP (validated 14 Dec 2026)

Full plan for Mahdi: Claude Doc "Manhaji: fresh build plan to the first MVP". 17 steps in 9 groups. Each step = one PR. Mahdi OKs a group's 5-line summary before it starts, looks at screen pictures and merges at its end.

| Step | What gets built | Group | Phone try | State |
|---|---|---|---|---|
| S00 | Foundation: clean main, rules v2, tests on GitHub, v23 as read-only reference | 1. Foundation and rules | | Merged |
| S01 | Rules of the day: dates, hijri, prayer times, Friday and fasting, counts, time words | 1 | | Merged |
| S02 | Content: Quran, Nawawi, adhkar and schedule as checked data files | 1 | | Merged |
| S03 | Design file (Nour), icons, fonts, shared parts: deck, pull-out menu, sheets, counters | 2. Look and screen parts | | Merged |
| S04 | Home | 3. Home | | Merged |
| S05 | Today's wird, task list, guided mode, auto-advance, card flip, «ما لم أنجزه اليوم» | 4. Daily worship | Try 1 (browser) | Merged |
| S06 | Tasbih and hour dhikr | 5. Tasbih | | Merged |
| S07 | Quran reader, bookmarks, khatma | 6. Quran and Nawawi | | Merged |
| S08 | 40 Nawawi | 6 | | Merged |
| S09 | Calendar and prayer times | 7. Other screens | | Merged |
| S10 | Library and My programme | 7 | | Merged |
| S11 | Progress | 7 | Try 2 (browser) | Merged |
| S17 | New look: teal and amber, bottom tab bar, «المزيد», Home (D-S17-1, D-S17-2) | 7b. New look | | Merged |
| S18 | New look on the tasbih counter and progress; hero's second card; two-colour icons; motion (D-S17-3, D-S18-1) | 7b | | Merged, then taken out by S19 |
| S12 | Alerts inside the app, eve reminders | 8. Android and your data | | Merged |
| S13 | Android shell: offline fonts, back button | 8 | | Merged |
| S14 | Phone reminders with the app closed | 8 | | Merged |
| S15 | Backup file and import of v23 data | 8 | | Merged |
| S16 | Test APK built on GitHub; final check against R01–R21 | 9. Test app | Try 3 (installed) | Part 1 (APK build) merged; the test app is a file in the chat (D-S16-2); part 2 moves after S22 |
| S19 | v23 look part 1: colours, green headers, saffron «الآن» card, v23 bar and side menu, finger swipe (D-S19-1 to D-S19-5) | 7c. v23 look and gaps | | Merged (PR 24) |
| S20 | v23 look part 2: v23 pictures, beaded tasbih ring, cream mushaf page, green calendar (D-S20-1 to D-S20-3) | 7c | | Building |
| S21 | Gaps 1 to 4 (guided card picture and virtue, morning and evening dedupe, Home prayer card, open today list) and long-press reorder | 7c | | Planned |
| S22 | Gaps 5 to 9 (calendar 5 prayers, progress 3 numbers, Nawawi A−/A+, Quran night button, library category check), then the new test app and the phone check | 7c | Try 3 (installed) | Planned |
| S23 | Cinematic opening animation (D-SPLASH-1, D-SPLASH-2) | 7c | | Merged |
| S32 | Tajwid lessons part 1: Library card, list of 23 lessons (Hafs), lesson deck with rule placeholder and lit Quran examples (D-TAJWID-1) | 10. Learning | | Merged (PR 71) |
| S33 | Tajwid course as a stand-alone module: 34 lessons from «تعلَّم التجويد» (0BSD), 4 steps (rule, listen, your turn, quiz), audio by Aaqib Azeez (CC0), saved progress `tajwid.v1`, practice (D-TAJWID-2) | 10. Learning | | Built, waiting for review |
| S34 | «الإعدادات»: one home page for every setting and a page for each group, same saved values (D-SET-1) | 11. Settings | | Built, waiting for review |
| S35 | Easy settings: every common change in 3 taps or fewer from Home, 12 small stacked pull requests (D-EASY-1…) | 11. Settings | | Built, waiting for Mahdi |
| S36 | Stabilize: saved progress is safe at launch, the whole date on Home, inventory (D-SAFE-1, D-SAFE-2) | 12. Master plan 2027 | | Built, waiting for Mahdi |
| S37 | Simpler Home (acts of the time now, resume reading, earlier times folded) and one Settings place (D-HOME-3, D-SET-2) | 12. Master plan 2027 | | Built, waiting for Mahdi |
| S38 | Bring the data back after a reinstall, and a backup file as fresh as the last use (D-BRING-1) | 12. Master plan 2027 | | Built, waiting for Mahdi |

Not in the MVP: AI coach and its reader, accounts and sync, Google Play, Qibla, Quran audio.
Stops outside the repo (Play Console, paid services, new accounts, secrets) wait for Mahdi's yes.
