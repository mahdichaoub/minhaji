# Factory log

## S00 · Foundation (14 Dec 2026)
- **What:** fresh main for the new build: React + TypeScript + Vite placeholder app, tests at 3 phone sizes, GitHub check workflow, v23 copied to `reference/v23` (read-only, checked by hash), rules v2, team and guard carried over from closed PR 3 and pointed at the fresh build, audit rules R01–R21, acceptance list from the 30 old must-keep tests.
- **Why:** Mahdi chose a fresh build from the spec (14 Dec); old PRs 1–3 closed without merging (branches kept).
- **Tests:** unit (app shell), guard (5), reference hash, build, Playwright smoke (RTL, no errors, no outside request) at 360×560, 360×690, 412×915.
- **Rollback:** close the PR; main stays at its first commit.

## S01 · Rules of the day (14 Dec 2026)
- **What:** `src/core`: time helpers, hijri date with correction (Morocco starts at −1), prayer times (Moroccan method, user minutes per prayer), the worship day from Fajr to Fajr with its 6 periods, Friday, fasting, feast days and eves, the one counting function (R07), countdown words that never say 0 minutes (R13). `src/storage/store.ts`: small versioned records, failed save reported (R03).
- **Why:** every screen depends on these rules; built and tested first, with no screen.
- **Tests:** 40 unit tests: same results as v23 for time, prayer times (11 cities, a year) and hijri/fasting (800 days); the ministry's timetable for Marrakech, Casablanca and Rabat on 14 Dec 2026 (R20); MK3.2–MK3.7; counts; time words; storage.
- **Findings for Mahdi:** D-S01-1 (sunrise 3–5 min later than the ministry), D-S01-2 (hijri date one day ahead of the ministry without correction).
- **Rollback:** close the PR; nothing uses these files yet.

## S02 · Content as data files (14 Dec 2026)
- **What:** `tools/extract-content.mjs` runs v23's own data lines (reference 1197–1449) and writes `src/content/schedule.json`, `library.json`, `adhkar.json`; Quran and Nawawi copied unchanged; loaders and types in `src/content/index.ts`; `tools/data-lint.mjs`; `npm run content:check` added to `check:fast`.
- **Why:** content is data (rule 4); screens read it, never type it.
- **Tests:** 8 content tests; exact-copy check; lint (ids, sources, day rules, Quran and Nawawi hashes).
- **Findings for Mahdi:** D-S02-1 (no grades in v23; 263 entries marked needs_review).
- **Rollback:** close the PR; nothing uses these files yet.

## S03 · Design file Nour and shared parts (14 Dec 2026)
- **What:** `src/ui`: colours for day and night, sizes, 5 packed fonts (OFL), 20 icons, night look rule, card deck, left pull-out menu with edge swipe, sheet, full view, counter, count-up animation, back-button order; a design-file page at `#gallery`.
- **Why:** every screen from S04 reuses these parts; the audit's look rules are checked once here.
- **Tests:** 89 unit tests (contrast in both looks, sizes, fonts, no raw colours, Reem Kufi only for big titles, deck dots and counter, menu, back order, counter taps, count-up); e2e `ui-gallery` at 3 phone sizes in light and night (taps 48, text 13, contrast, nothing cut off, fonts local, menu stays open, back order, reduced motion) with screen pictures.
- **Mahdi's picks applied:** sunrise 5 minutes earlier (S01), hijri −1 kept (S01), hadith source only (S02).
- **Rollback:** close the PR; the app shell still shows its placeholder.

## S04 · Home (14 Dec 2026)
- **What:** `src/core/today.ts` (today's acts from the schedule and day rules, units of a list, done marks, what to do now), `src/storage/day-marks.ts` (one saved record per day), `src/screens/home` (greeting with city and both dates, «الآن» card with ring and next prayer, 4 round icons, deck of 5 day cards, bottom bar). Pages not built yet open a frame with the menu that says so.
- **Why:** the first screen; every later screen reuses the day's acts and marks.
- **Tests:** 9 unit tests for today's acts and saving, 10 Home screen tests, 2 App tests; e2e `home` at 3 phone sizes in light and night (taps 48, text 13, contrast, nothing cut off, every day card), marks survive a reload, bar and menu rule, with screen pictures.
- **Findings for Mahdi:** D-S04-1 (4 round icons as v23, spec v7 said 8).
- **Rollback:** close the PR; main keeps the placeholder page.

## S05 · «ورد اليوم» (14 Dec 2026)
- **What:** `src/screens/today` (6 time tabs, list view, cards view with overview chips, card flip, «تخطَّ», guided mode «▶ ابدأ», «ما لم أنجزه اليوم», settings sheet with the auto-advance switch, missing-prayer note), `src/core/today.ts` (next open act, next time with work, what is left today, count up and down), `src/storage/today-options.ts`. Home's «افتح العدّاد» opens the act's card and «ما لم أنجزه اليوم» opens the list.
- **Why:** the daily worship flow that Mahdi uses most; must-keep MK3, MK5 and MK8.
- **Tests:** 6 more unit tests for the pure parts, 18 screen tests (tabs, list, Friday acts, saving, lists of adhkar, sheet, view choice, flip with timing, reduced motion, skip, auto-advance off, guided mode across times, «ما لم أنجزه», links from Home, missing-prayer note, names, one timer); e2e `today` at 3 phone sizes in light and night with screen pictures.
- **Built on:** the S04 branch (PR 8), so it shows S04's changes until PR 8 is merged.
- **Rollback:** close the PR; «ورد اليوم» goes back to the «قيد الإنشاء» page.

## S06 · «عدّاد التسبيح» and the hour dhikr (14 Dec 2026)
- **What:** `src/screens/tasbih` (counter that fits one screen, sets of 33/100/1000, daily goal with ring, last 7 days and streak, phrase sheet, vibration switch, reset), `src/core/tasbih.ts` (hours from Fajr outside prayers, hour dhikr in turn, sets, week), `src/storage/tasbih.ts`; the hour card first in «ورد اليوم» and its row in «ما لم أنجزه اليوم»; the 8 phrases taken from v23 by `tools/extract-content.mjs` into `adhkar.json`.
- **Why:** must-keep tasbih and hour dhikr; Home's tasbih icon and card now open a real page.
- **Tests:** 16 unit tests (hours, counting, sets, week, saving), 11 counter screen tests, 3 more «ورد اليوم» tests, 1 App test; e2e `tasbih` at 3 phone sizes in light and night (fits one screen, taps 48, text 13, contrast, nothing cut), 50 fast taps and a reload, the hour dhikr across «ورد اليوم», «ما لم أنجزه» and the counter, with screen pictures.
- **Findings for Mahdi:** D-S06-1 (two new saved records, needs his OK), D-S06-3 (no stopwatch).
- **Rollback:** close the PR; the tasbih page goes back to «قيد الإنشاء».

## S07 · «المصحف»: reader, bookmark and khatma (14 Dec 2026)
- **What:** `src/screens/quran` (index with khatma card, duration chips, new-khatma confirm, page look and red «الله», last reading and bookmark, surah and juz lists, search, go to page; the mushaf page that fits its text, swipes and the bottom bar with read and bookmark), `src/core/quran.ts` (pages, juz, page blocks, search, red words, links, khatma target), `src/storage/quran.ts` (5 records), the `JLW` word list extracted from v23, links from «ورد اليوم» and the Quran card on Home.
- **Why:** must-keep MK9 (Quran with the 2-second hold, the exact last place, the khatma); Home's Quran icon and card now open the real reader.
- **Tests:** 22 unit tests for the pure parts, 15 reader screen tests (open where you left, hold, swipe, read and undo, 25 s dwell, bar, looks and size, khatma), 1 App, 1 Home and 1 «ورد اليوم» test; e2e `quran` at 3 phone sizes (index and pages in light and night, night page look, hold and reload, khatma count, Home card).
- **Findings for Mahdi:** D-S07-1 (five new saved records, needs his OK), D-S07-2 (mushaf digits only on the page).
- **Rollback:** close the PR; the Quran page goes back to «قيد الإنشاء».

## S08 · «الأربعون النووية» (14 Dec 2026)
- **What:** `src/screens/nawawi` (index with progress n / 42, today's hadith and the 42 rows; a hadith over cards that each fit, «قرأتُ هذا الحديث», previous / index / next), `src/core/nawawi.ts` (today's hadith, read marks, splitting words over cards), `src/storage/nawawi.ts` (3 records), route `nawawi:<n>`, Home's hadith card opens today's hadith and offers the last one opened.
- **Why:** must-keep MK9.2; Home's «الأربعون» icon and hadith card now open the real page.
- **Tests:** 13 unit tests, 9 screen tests, 1 App and 1 Home test; e2e `nawawi` at 3 phone sizes in light and night (index, the longest hadith over cards with every card whole, read kept after a reload and on Home).
- **Built on:** the S07 branch (PR 11), so it shows S07's changes until PR 11 is merged.
- **Findings for Mahdi:** D-S08-1 (three new saved records, needs his OK), D-S08-4 (the daily hadith task waits for S10).
- **Rollback:** close the PR; the Forty go back to «قيد الإنشاء».

## S09 · «التقويم وأوقات الصلاة» (14 Dec 2026)
- **What:** `src/screens/calendar` (hijri and Gregorian dates, ‹ › weeks, the 7-day strip with dots on special days; today: the next prayer, time left and adhan, special days, each prayer's mark and tasks left, opening «ورد اليوم» at that prayer; another day: its special days, times with «الجمعة» on Fridays, «العودة إلى اليوم»), `src/core/calendar.ts` (special days, the strip, next prayer, row state), `src/content/special-days.json` (extracted), `useMinuteClock` moved to `src/ui/clock.ts`, route `calendar`, Home's prayers card has «التقويم ‹».
- **Why:** must-keep calendar from v23; Home and the menu now open the real page.
- **Tests:** 14 unit tests (special days on real dates, strip, next prayer, row state), 7 screen tests, 1 App and 1 Home test; e2e `calendar` at 3 phone sizes in light and night (today's three cards, another day, rows open «ورد اليوم»).
- **Findings for Mahdi:** none needing his OK (no new saved record, no new library).
- **Rollback:** close the PR; the calendar goes back to «قيد الإنشاء».

## S10 · «المكتبة» and «برنامجي» (14 Dec 2026)
- **What:** `src/screens/library` (16 categories, a category's adhkar one per card, «أضف إلى برنامجي» to a prayer time, search), `src/screens/programme` (your own dhikr in two cards; each prayer time's acts with switches and counts; «الصلاة والتنبيهات»: city, hijri correction, minutes per prayer, colours), `src/core/programme.ts` (the personal programme), `src/storage/programme.ts` (2 records), `src/content/programme.json` (extracted).
- **Why:** must-keep programme and library from v23; Home, «ورد اليوم», the calendar and the counter now follow the saved programme and settings.
- **Tests:** 10 unit tests, 9 screen tests, 1 App test; e2e `library` and `programme` at 3 phone sizes in light and night.
- **Built on:** the S09 branch (PR 13), so it shows S09's changes until PR 13 is merged.
- **Findings for Mahdi:** D-S10-1 (two new saved records, needs his OK), D-S10-3 (what waits for later).
- **Rollback:** close the PR; the library and programme go back to «قيد الإنشاء».

## S11 · «تقدّمي» (14 Dec 2026)
- **What:** `src/screens/progress` (six cards: the faith score with the streak, today by prayer time, week or month, «أرقامي», the score's parts, the tasbih), `src/core/progress.ts` (v23's score, streak, numbers, trend), `src/content/progress.json` (extracted).
- **Why:** must-keep progress page from v23; every percent goes through the one counting function.
- **Tests:** 11 unit tests, 6 screen tests, 1 App test; e2e `progress` at 3 phone sizes in light and night, with ten saved days and a new user.
- **Built on:** the S10 branch (PR 14), so it shows S09's and S10's changes until those are merged.
- **Findings for Mahdi:** none needing his OK (no new saved record, no new library). D-S11-2 lists what waits.
- **Rollback:** close the PR; «تقدّمي» goes back to «قيد الإنشاء».

## Group 7 merged (15 Dec 2026)
- PRs 13, 14 and 15 merged in order on Mahdi's "Merge all", each green first. D-S10-1 (`prog.v1`, `settings.v1`) OK'd.

## S17 · New look: teal and amber, bottom tab bar (15 Dec 2026)
- **What:** `src/ui/tokens.ts` (teal and amber palettes, day and night), `src/ui/Shell.tsx` and `src/ui/pages.ts` (tab bar on every page, «الأقسام» sheet in full views, page rows), the pull-out menu removed, `src/screens/more` («المزيد»), Home's new layout (teal header, amber «الآن» card, six tiles, the deck), amber primary buttons, active chips and done marks.
- **Why:** Mahdi picked the teal and amber look and the bottom tab bar on 14 Dec (D-S17-1, D-S17-2).
- **Tests:** tokens (every text pair ≥ 4.5 in both looks), tab bar and «الأقسام» screen tests, App tabs and «المزيد»; new e2e `look` at 3 phone sizes in light and night; older e2e specs now open pages through the tabs, tiles and «المزيد».
- **Findings for Mahdi:** MK1.1–MK1.3 rewritten for the tab bar by his choice. No new saved record, no new library, no new font.
- **Rollback:** close the PR; the Nour colours and the pull-out menu stay.

## S17 merged (15 Dec 2026)
- PR 16 merged on Mahdi's "Merge and go on", green first.

## S18 · New look, part 2 (15 Dec 2026)
- **What:** the tasbih counter as a teal panel with a big amber number, a knob track that moves right to left and a dock for the tools; the progress week / month card in teal with an amber chip, round-top bars and amber totals; six two-colour section icons on Home (`src/ui/TileIcon.tsx`); a 280 ms page turn; three colour values (`track`, `trackFill`, `glow`).
- **Why:** the second half of the teal and amber handoff (D-S17-3, D-S18-1).
- **Tests:** new unit `tile-icons` (one amber detail per icon); new e2e `look2` at 3 phone sizes in light and night (knob moves, set fills at 33, dock taps 48, chips and arch bars, icons), with screen pictures.
- **Findings for Mahdi:** the handoff's other motion moments are held by R17 (page turns and card flips only); the hero's second card and «اليوم» / «السنة» chips are held (D-S18-1). No new saved record, no new library.
- **Rollback:** close the PR; S17's look stays.

## S18 merged (15 Dec 2026)
- PR 17 merged on Mahdi's "Merge and go on", green first.

## S12 · Alerts inside the app (15 Dec 2026)
- **What:** `src/core/alerts.ts` (the alerts, the day's messages, which one is due), `src/content/alerts.json` (texts from v23 by the extractor), `src/screens/alerts/**` (bell, list, card, pop-up), the bell and card on Home, the card on «تقدّمي» (its reading moved to `src/screens/progress/data.ts` so the alerts reuse it), the pop-up in `App.tsx`.
- **Why:** must-keep alerts and eve reminders from v23 (MK2.1–MK2.5); the hour dhikr from D-S10-3.
- **Tests:** 12 unit tests, 7 screen tests; new e2e `alerts` at 3 phone sizes in light and night, with screen pictures. The e2e specs that turned cards a fixed number of times now turn until their card shows.
- **Findings for Mahdi:** on/off switches need new saved fields (D-S12-3); held. No new library.
- **Rollback:** close the PR; no alerts, nothing saved changes.


## S12 merged (15 Dec 2026)
- PR 18 merged on Mahdi's "Merge and add", green first.

## S13 · Android shell (15 Dec 2026)
- **What:** the 4 Capacitor packages (8.7.1 and 8.3.1), `capacitor.config.ts`, the Android project in `android/` (made by `cap add android`), minSdk 26, our own star icon and opening screen, the back button in `MainActivity.java`.
- **Why:** plan row S13; Android notes; R01, R14.
- **Tests:** new `android-shell` unit tests (11). The web app is unchanged, so the e2e tests are the same.
- **Findings for Mahdi:** the APK itself can only be built on GitHub (no Android SDK here); adding that build to the checks changes `.github/`, so it waits for his OK (S16). Capacitor 9 needs Node 24, so 8.7 (D-S13-1).
- **Rollback:** close the PR; the web app is untouched.

## S13 merged (15 Dec 2026)
- PR 19 merged on Mahdi's "Merge and add", green first.

## S16 part 1 · Test app built on GitHub (15 Dec 2026)
- **What:** a second job, `android`, in `.github/workflows/check.yml`: build the web app, copy it into the Android project, `gradlew assembleDebug`, keep `app-debug.apk` 30 days.
- **Why:** Mahdi's "Merge and add"; the first compile of the S13 Android code.
- **Rollback:** close the PR; the checks stay as they were.

## S16 part 1 merged (15 Dec 2026)
- PR 20 merged on Mahdi's "Merge 20", green first. Every check now builds the test app.

## S14 · Phone reminders (15 Dec 2026)
- **What:** `src/core/reminders.ts` (the plan), `src/native/reminders.ts` (the phone link, loaded only in the app), `usePhoneReminders` in `App.tsx`, the «التنبيهات على الهاتف» card, the top-bar star icon, `eveTexts` shared from `core/alerts`.
- **Why:** plan row S14; R02; Android notes.
- **Tests:** 14 new unit tests (plan, phone link, card) and 2 more Android checks. The web app is unchanged except the card, which shows only in the app.
- **Findings for Mahdi:** the hour dhikr stays in the app (D-S14-1); exact minutes need a phone setting on Android 14 and up (D-S14-4).
- **Rollback:** close the PR; no reminders on the phone, nothing saved changes.

## S14 merged (15 Dec 2026)
- PR 21 merged on Mahdi's "Merge 21 and go on", green first.

## S15 · Backup file and v23 import (15 Dec 2026)
- **What:** `src/storage/backup.ts` (the file, restore with one undo, the v23 import), `src/native/backup-file.ts` (share menu in the app, download in a browser), the «نسختك الاحتياطية» card, the 2 packages Mahdi OK'd.
- **Why:** plan row S15; pick 8; Mahdi's "Build it" on the plan of 15 Dec.
- **Tests:** 18 new unit tests (file, restore, undo, full phone, v23 import into every loader, card, share menu) and 2 more Android checks; the e2e settings walk now has 5 cards, plus a download and v23 restore test.
- **Rollback:** close the PR; nothing saved changes.

## S15 merged (15 Dec 2026)
- PR 22 merged on Mahdi's "Merge 22", green first. A test app from main was built on GitHub.

## S16 part 2 · The test app as a file in the chat (15 Dec 2026)
- **What:** one step in the `android` job prints the test app as text in its log (D-S16-2).
- **Why:** the artifact link showed Mahdi a 404 on his phone; Mahdi's "File in the chat".
- **Rollback:** close the PR; the checks stay as they were.

## S16 part 2 merged (15 Dec 2026)
- PR 23 merged on Mahdi's "Build it" (step 0 of the v23 plan). The test app went to the chat as a file.

## S19 · v23 look part 1 (15 Dec 2026)
- **What:** S17 and S18 taken out; v23's green patterned headers, saffron «الآن» card, floating 5-tab bar on Home, side rail menu that slides in from the left; finger swipe fixed (cards no longer keep a sideways swipe); icon colours follow the tokens; R17 line for the menu slide.
- **Why:** Mahdi, 15 Dec: "All 9 gaps", "Bring back the v23 look too", the v23 touches, then "Build it".
- **Tests:** new `v23-look.spec.ts` (headers, bar, rail, slide and reduced motion, edge swipe, a real touch swipe on a Home card); contrast pairs for the new colours; the S12 and S15 specs reach pages from the bar again.
- **Rollback:** close the PR; nothing saved changes.

## S19 merged (15 Dec 2026)
- PR 24 merged on Mahdi's "Merge and go on".

## S20 · v23 look part 2 (15 Dec 2026)
- **What:** v23's book and lamp pictures on Home, a sky picture per prayer on the calendar, green calendar and tasbih pages, v23's 33-bead tasbih ring with its big press button, v23's framed cream mushaf paper with medallion numbers and band headers.
- **Why:** Mahdi, 15 Dec: "Bring back the v23 look too", "Build it", then "Merge and go on".
- **Tests:** new `v23-pictures.spec.ts` and `art.test.ts`; new contrast pairs for the paper and green pages.
- **Rollback:** close the PR; nothing saved changes.
## S23 · Cinematic opening animation (15 Dec 2026)
- **What:** `src/ui/Splash.tsx` and `splash.css` (emblem, name with light sweep, tagline, gold dust, pattern, halo, fade into Home), `SPLASH` and `SPLASH_TIME` tokens, `App` `splash` prop turned on in `main.tsx`, emerald first colour in `index.html`, Android opening screen and web view ground in the same emerald.
- **Why:** Mahdi's request of 15 Dec; D-SPLASH-1, D-SPLASH-2.
- **Tests:** `splash.dom.test.tsx` (11: order, tokens, contrast, timing, tap, back, reduced motion, launch only, index.html colour), Android opening test updated, `splash.spec.ts` at 3 sizes (12). Measured 59 FPS in Chromium, 55 FPS with the CPU slowed 4×.
- **Rollback:** close the PR; the app opens straight on Home as before.


## S23 merged (15 Dec 2026)
- PR 25 merged on Mahdi's "Merge it", green first.

## D-TAFSIR-1 · Tafsir from an ayah (19 Dec 2026)
- **What:** a tap on an ayah opens a sheet with Al-Muyassar or Al-Mukhtasar (copied as they are from QuranEnc.com, source and version shown), Previous / Next ayah, and a default tafsir on the Quran main page; `opt.quran` gains `tafsir` and `tafsirSeen`. Fix after Mahdi's phone test: the sheet opens on the click that follows the touch.
- **Why:** Mahdi asked for tafsir (18 Dec), OK'd the plan ("Ok do it tafssir first", 19 Dec), then found the tap did nothing on his phone (19 Dec, 04:43).
- **Tests:** tests/unit/tafsir.test.ts, tests/unit/tafsir.dom.test.tsx, tests/e2e/quran.spec.ts (real touch tap, 3 sizes, day and night); tester and reviewer agents ran the full checks and a Pixel 5 touch check (tap, hold, swipe).
- **Rollback:** revert PR 68; the saved `tafsir` fields are ignored by the old app.

## D-TAFSIR-1 fix 2 · Tafsir opens on a real finger press (19 Dec 2026)
- **What:** the tafsir opens when the finger lifts (click cancelled), for still presses up to 1 s; a finger stopping a scroll opens nothing.
- **Why:** Mahdi, 19 Dec 10:22: tapping still did nothing on his phone (presses over 0.4 s were ignored; Android sends no click after a long press).
- **Tests:** tests/unit/tafsir.dom.test.tsx (touch path, press lengths, scroll stop, cancel); tests/e2e/quran.spec.ts real-touch presses with the real clock; tester and reviewer agents.
- **Rollback:** revert the PR; the tap goes back to the click path.

## S32 · Tajwid lessons part 1 (19 Dec 2026)
- **What:** `src/content/tajwid.json` (6 units, 23 lessons, examples as surah/ayah/word range only; rule and source null), loader and types in `content/index.ts`, `core/tajwid.ts`, page `screens/tajwid` (list, lesson deck, rule placeholder, lit examples on the mushaf paper), Library entry «دروس التجويد», route `tajwid` in `App.tsx`. SPEC line «الدرس 7» fixed to 8 (iqlab is lesson 8).
- **Why:** Mahdi, 19 Dec: tajwid lessons with audio as teacher and text explanation; "Build it with the team as specified"; D-TAJWID-1.
- **Tests:** tests/unit/tajwid.test.ts, tests/unit/tajwid.dom.test.tsx, tests/e2e/tajwid.spec.ts. The DOM test «افتح في المصحف» was fixed by moving the deck to example 1 before clicking (strength kept). The entry «دروس التجويد» is now a full-width compact gold-accent tile, first in the first `lib-cats` card of the Library (first view only), after the reviewer saw the slim row above the deck cut tile text at 360×560; new R10 e2e test checks every tile of that card. Existing `nawawi.spec.ts:123` fails at 360×560 with or without S32.
- **Rollback:** close the PR; nothing saved changes.

## S33 · Tajwid course «دروس التجويد» as a stand-alone module (19 Dec 2026)
- **What:** the whole feature in `src/tajwid/` (D-TAJWID-2): the 34 lesson files of «تعلَّم التجويد» (0BSD, commit 426b71f) vendored verbatim in `source/` with `SOURCE.md` (sha256 per file), `tools/import-tajwid.mjs` (`--check`, `--refs`, part of `content:check`) that builds `data/course.json` and `summary.json` (381 phrases mapped to our mushaf, 0 unmatched; 139 ayahs need a clip), `logic.ts`, `progress.ts` (`tajwid.v1`), `audio.ts` with an empty manifest (zero clips works), the page (list of 11 units and 34 lessons, 4 steps per lesson, done card, practice, about), the Library tile, `README.md`. S32's `content/tajwid.json`, `core/tajwid.ts` and `screens/tajwid/` are deleted; App and Library each have one import and one line.
- **Why:** Mahdi, 19 Dec: a free, verified tajwid course with audio, as a stand-alone feature that is easy to delete or swap.
- **Tests:** tests/unit/tajwid-import, -logic, -progress, -module, tajwid.test.ts and tajwid.dom.test.tsx (85 tests); tests/e2e/tajwid.spec.ts at 3 sizes, day and night. Two test slips were fixed in 62d9412 without changing what they check: «الصلاة» compares in canonical order (our quran.json writes shadda before fatha), and the e2e «longest rule page…» test goes back to the Library before opening the list again. Review found the lesson list ran off the screen sideways (one auto grid column grew to the one-line descriptions); the e2e audit now flags any box that overflows sideways and any row outside the screen (a4a2595), and the list has one `minmax(0, 1fr)` column with descriptions that wrap instead of being cut. Known local failure: nawawi.spec.ts:123 at 360×560.
- **Rollback:** revert the PR, or delete `src/tajwid/` as `src/tajwid/README.md` says; the saved `tajwid.v1` is left unused.

## S33b · Tajwid by surah with a recitation check (D-TAJWID-3) · 20 Dec 2026
- What: «التجويد بالسور» on the course list. Al-Fatiha ayah by ayah: listen (reciter + lit words), the rule (key line of the lesson that owns each rule on the ayah, with a link to the full lesson), up to 2 quiz questions, «دورك» (record; Tilawa checks words offline after a one-time download; words marked right / wrong / missing / hint; play mine next to the reciter; honest line on what the check cannot judge). Voice for all 139 example ayahs (8.4 MB, Opus 20 kb/s).
- Why: Mahdi 19 Dec 22:29 / 22:32, Tilawa OK on the decision card 22:34.
- New: @tilawa/core 2.5.1, onnxruntime-web 1.30.0 (MIT); RECORD_AUDIO + MODIFY_AUDIO_SETTINGS; privacy page line in 3 languages; the 28 MB ONNX WebGPU file is not shipped (vite plugin), the checker fetches its runtime with the model.
- Tests: tests/unit/tajwid-surah.test.ts (plan, reading the check), tests/unit/tajwid-surah.dom.test.tsx (the 4 steps, checker loads only on tap, marked result), e2e «التجويد بالسور» at 3 sizes (inside the screen, offline before the tap). Tilawa itself tried in node on Al-Fatiha: clean → 0 mistakes, a skipped ayah → skipped_passage, the wrong ayah → seen as the other ayah.
- Rollback: tajwid.on = false hides the whole course; or revert the S33b commits.

## D-BARS-1 · No white bars at the top and bottom (19 Dec 2026)
- **What:** `BarsPlugin.java` (registered in `MainActivity`) paints the window ground, the status bar, the 3-button bar and their icons; `src/native/bars.ts` sends the header green and the page's bottom colour, again on every page or look change; `styles.xml` starts the window and bars in emerald instead of white.
- **Why:** Mahdi, 19 Dec 15:56: the top and bottom were white when he opened the app.
- **Tests:** tests/unit/bars.test.ts (colour reading, icon choice, Android files); colours read in Chromium on the opening, Home by day and at night.
- **Rollback:** revert the PR; the bars go back to Android's defaults.

## D-QADA-1 · Qada count box and line (19 Dec 2026)
- **What:** `CountBox` in `screens/programme/Programme.tsx` (empty while typing, saves a whole number from 1, back to the saved count on leave); `qadaWord` in `core/time-words.ts`; `personalSchedule` rewrites a qada act's line from its count; `qd` added to `ScheduleItem`.
- **Why:** Mahdi, 19 Dec 22:43: clearing the qada count showed 1, so typing 5 gave 15; the line kept saying «3 صلوات».
- **Tests:** tests/unit/programme.test.ts (qada line words), tests/unit/programme-page.dom.test.tsx (empty, 5, empty then leave).
- **Rollback:** revert the PR; nothing saved changes shape.

## D-HOME-DUE-1 · Home lists only the times that have come (19 Dec 2026)
- **What:** `RemainingCard` in `src/screens/home/DayCards.tsx` lists and counts only the current time and the ones before it; a new calm line when all of those are done but later times are open.
- **Why:** Mahdi, 19 Dec 23:11: at Dhuhr, do not show the Asr, Maghrib and Isha tasks.
- **Tests:** tests/unit/home-due.dom.test.tsx (9; 6 failed on the old code). check:fast green (832 tests); Playwright 353 passed, 2 failed: the known `nawawi.spec.ts:123` at 360×560, same on main.
- **Rollback:** revert the PR; nothing saved changes.

## D-KEEP-1 · Progress kept safe on the phone (19 Dec 2026)
- **What:** `src/storage/keep.ts` (copy, read, restore only into empty storage, watched storage), `src/native/keep.ts` (copy written 0.7 s after changes and on hide, restore before the first draw in `main.tsx`, daily backup file), `KeepPlugin.java` (app files copy, Documents/Manhaji via MediaStore, keeps 7), registered in `MainActivity`; a line on the backup card; the check runs on main twice a week to keep the test key.
- **Why:** Mahdi, 19 Dec: "find a solution about saving the progress"; "Yes all" to the plan.
- **Tests:** tests/unit/keep.test.ts (12), tests/unit/backup.dom.test.tsx (+1). The Java side is only checked on Mahdi's phone (no Android emulator here).
- **Rollback:** revert the PR; saving goes back to the web view only. The copy file and the backup files stay on the phone and harm nothing.

## S33c · Al-Baqara in tajwid by surah (D-TAJWID-4) · 20 Dec 2026
- What: «سورة البقرة» under «التجويد بالسور»: 48 mushaf pages, each ayah with listen, rule (the rules found on its words, under their lessons), quiz, your turn (Tilawa check as for Al-Fatiha).
- Why: Mahdi 20 Dec 12:27 asked for Al-Baqara, not only Al-Fatiha.
- New: src/tajwid/data/baqara.json (cpfair/quran-tajweed, CC BY 4.0) from tools/tajwid-rules/build.py; one-time voice job (Mahdi's OK 12:35).
- Tests: tajwid-baqara.test.ts (data, pages, plan, word question), Al-Baqara DOM tests, e2e Al-Baqara pages and 2:255 at 3 sizes.
- Rollback: SURAHS without Al-Baqara hides it; or revert the commits.

## S33d · Learn tajwid by rule with short ayahs (D-TAJWID-5) · 20 Dec 2026
- What: «تعلّم القواعد بالأمثلة» on the tajwid list: rules map, each rule with its rule card, 3 Juz Amma examples with voice, a 3-question quiz on other ayahs, your turn, done.
- Why: Mahdi 20 Dec 20:37 and 20:53 (approved the mock-ups).
- New: src/tajwid/ByRule.tsx, data/by-rule.json (tools/tajwid-rules/by-rule.py), data/rules.json replaces baqara.json (adds Juz Amma), audio-juz clips from a one-time job.
- Tests: tajwid-by-rule.test.ts (data), tajwid-by-rule.dom.test.tsx (steps and saving), e2e by rule at 3 sizes day and night.
- Rollback: remove RuleEntry from the list (Course.tsx), or revert the commits; saved «rule:*» entries are harmless.
## D-ALERTS-4 · Reminders crashed before being set · 20 Dec 2026
- What: `src/native/reminders.ts` no longer resolves a promise to the Capacitor plugin (a proxy whose «then» throws on Android); the plugin comes back inside `{ ln }`.
- Why: Mahdi: only the adhan comes, no other alert, «جرّب التنبيه» shows nothing. Cause found by running the app in an Android 14 emulator (GitHub runner): `"LocalNotifications.then()" is not implemented on android`.
- Tests: tests/unit/reminders-proxy.test.ts (3, all fail on the old code); full unit suite green.
- Rollback: revert the PR (alerts stop again).

## D-ALERTS-5 · Full-screen ringing alerts · 20 Dec 2026
- What: AlertNotice opens the alert page over other apps when allowed and keeps the banner silent when the page shows; AdhanActivity rings alerts (alarm sound, looping, vibration, 30 s max); plugin state `overlay` and `openOverlaySetting`; card row «التنبيه بملء الشاشة»; privacy page line in 3 languages.
- Why: Mahdi 20 Dec 20:07 "the sound and the way it should be intrusive take in charge all the screen"; "Build it" 20:14.
- Tests: tests/unit/alert-overlay.dom.test.tsx (3); android-shell and play-pack permission lists updated with the two new permissions. Java side checked on the phone (and the emulator workflow when needed).
- Rollback: revert the commit; alerts come as banners with their channel sound again.

## D-PAGER-1 · Al-Mulk link opened Al-Baqara · 20 Dec 2026
- What: `src/screens/quran/QuranPager.tsx` jumps by setting the track's scroll position from the page width (no scrollIntoView), and ignores the observer unless the scroll position shows that page.
- Why: Mahdi 20 Dec 22:35: tapping Surah Al-Mulk in the tasks goes to Al-Baqara. Reproduced with the opening animation on (page 2, then 1).
- Tests: e2e quran.spec.ts D-PAGER-1 at 3 sizes with motion on (fails on the old code); quran.spec all green.
- Rollback: revert the commit.
## D-HOME-CLEAN-1 · No notification sheet over Home · 20 Dec 2026
- What: `src/App.tsx` no longer renders `PhoneSetupAsk`.
- Why: Mahdi 20 Dec 22:32: notification setting must not be on Home.
- Tests: tests/unit/home-clean.test.ts (2); full unit suite green.
- Rollback: put the `PhoneSetupAsk` line back in App.tsx.

## D-ADHKAR-ONCE-1 · No dhikr twice at Fajr and Maghrib · 21 Dec 2026
- What: `src/core/today.ts`: `unitsOn` leaves out of ba_fajr / ba_maghrib the entries adhk_m / adhk_e already have (Ayat al-Kursi, the 3 Quls); `unitsOf` takes the titles to skip, keeps ids, renumbers «n من N».
- Why: Mahdi 21 Dec 04:50, answering the card: no overlap, Ayat al-Kursi not twice.
- Tests: tests/unit/today.test.ts (4 new; 3 fail on the old code). Full e2e green but the known nawawi 360×560.
- Rollback: revert the commit (both lists show all their entries again).

## D-ALERTS-6 · Alert page with the app open · 21 Dec 2026
- What: `MainActivity` sets `AlertNotice.inFront` in onResume/onPause; `AlertNotice` opens the alert page (and silences the banner) when the app is on screen; the see-through overlay window is only tried with the overlay permission.
- Why: alarm audit 21 Dec (emulators, Android 12 and 15): with the app open and overlay off, an alert was only a banner.
- Tests: tests/unit/alert-in-front.test.ts (3, fail on the old code); emulator alarm audit (temporary workflow, removed before merge).
- Rollback: revert the commit; alerts with the app open come as banners again.

## D-ADHKAR-START-1 · "Time for adhkar" alert · 21 Dec 2026
- What: `core/alerts.ts` `START_ACTS` + kind `start` in `messagesOn` (Fajr+20, Asr+30, Isha+120; skip if read or removed; `open` page), `joinSameMinute` (sleep + Isha not logged = one); `settings.v1.alerts.start` (default on); switch row in Programme; pop-up buttons «اقرأ الأذكار» / «لاحقاً»; Android: alert carries `open`/`openLabel`, AdhanActivity button, banner tap, `launchedOpen` + `alertOpen` event, App opens the page.
- Why: Mahdi 21 Dec 12:22 "Build it" on the plan (3 mock-ups).
- Tests: tests/unit/adhkar-start.test.ts (11), tests/unit/adhkar-start.dom.test.tsx (4); two older tests updated for the new default and the shared minute.
- Rollback: revert the commit; a saved `start` is ignored by the old code.

## D-ALERT-GO-1, D-ALERT-TONE-1, D-TAJWID-MUSHAF-1 · Alerts open their task, new tones, tajwid in the Mushaf · 21 Dec 2026
- What: `core/alerts.ts` gives every task alert an `open` page and `openLabelOf(kind)`; `reminders.ts` hour dhikr opens `tasbih:hour`; `native/adhan.ts` lets it through. Three tones `res/raw/alert_{nada,nasim,ishraq}.ogg`, chosen on the phone card (`setTone`, `playTone`, channels `rem_tone_*`). Tajwid tile in `Quran.tsx` index; `quran:index` route; Library tile gone.
- Why: Mahdi 21 Dec 14:01 (three asks in one message). Stacked on PR 92 (D-ADHKAR-START-1), which added the button mechanism.
- Tests: tests/unit/alert-go.test.ts (7), phone-setup.dom (2 new), tajwid.dom (3 moved to the Mushaf), tajwid-module, e2e tajwid.spec at 3 sizes; full unit suite green.
- Rollback: revert the commit (alerts keep «حسناً» only except the adhkar start; the chime comes back; tajwid back in the Library).

## D-ICON-2, D-WEATHER-1 · New icons, and Home's picture by time and weather · 21 Dec 2026
- What: launcher layers, `ic_stat_manhaji`, `ic_note_large`, themed icon, store icon 512; `core/weather.ts` (forecast, picture), `native/weather.ts` (MET Norway, app only), `storage/weather.ts`, `screens/home/useWeather.ts`, `ui/skies/` (10 webp, about 0.3 MB); the «الآن» card in `Home.tsx` and `home.css`; token `picShade`; privacy page, store answers, credit line in «برنامجي».
- Why: Mahdi 21 Dec 22:07 and his pick "Build it, with real weather" 22:38.
- Tests: tests/unit/weather.test.ts, tests/unit/home-weather.dom.test.tsx, tests/e2e/home-weather.spec.ts (10 pictures at 3 sizes, contrast measured on the picture); android-shell, play-pack and reminders-native updated for the new icon and the weather request.
- Rollback: revert the commit; the saved `weather.v1` is ignored by the old code.

## D-TILES-1 · 3D pictures on Home's four shortcuts · 22 Dec 2026
- What: `ui/tiles/` (4 webp of 232 px, about 46 KB in all, and `index.ts`), the shortcut squares in `Home.tsx` and `home.css`.
- Why: Mahdi 21 Dec 23:02, and "Good do it" on the second design, 22 Dec 05:58.
- Tests: home.dom (own picture per square, label kept), e2e home-tiles.spec (loaded, square, light and night, 3 sizes).
- Rollback: revert the commit; no saved data is involved.

## S34 · «الإعدادات» in one place (D-SET-1) · 22 Dec 2026
- What: `src/screens/settings/` (home page, 7 groups), page ids `settings` and `settings:<group>`; gears on «برنامجي» and the mushaf's index; the calendar's «ضبط الأوقات» and the first-run «اختيار المدينة» open «الموقع وأوقات الصلاة»; Adhan plugin `state.location`.
- Why: Mahdi 22 Dec, "Complete settings UX/UI redesign".
- Tests: 1098 unit and screen tests green; e2e green but the known nawawi 360×560 (2, fail on main too). New: settings-page.dom, settings-phone.dom, settings.spec.
- Rollback: revert the commit; saved data is the same.

## S35 step 1 · The gear on Home (D-EASY-1) · 22 Dec 2026
- What: gear in Home's header, `SIDE_MENU` (five pages + gear), cog icon, smaller pin.
- Why: Mahdi's easy settings plan, pick 5A.
- Tests: settings-gear.dom (3 new); two older tests now expect six items in the side menu.
- Rollback: revert the commit.

## S35 step 2 · The adhan banner (D-EASY-2) · 22 Dec 2026
- What: `AdhanBanner` on Home, `adhanTrouble` / `troubleAt` / `showBanner` in core, `storage/ask.ts`.
- Why: Mahdi's easy settings plan, step 2, pick 6A.
- Tests: adhan-banner.dom (8 new), e2e adhan-banner.spec day and night at 3 sizes; the played phone moved to tests/e2e/as-phone.ts.
- Rollback: revert the commit.

## S35 step 3 · The sheet before the notification question (D-EASY-3) · 22 Dec 2026
- What: `NotifyAsk` + `useNotifyAsk` in App; `notificationsAllowed`; the background plan asks nothing.
- Why: Mahdi's easy settings plan, step 3.
- Tests: notify-ask.dom (4 new), e2e notify-ask.spec; reminders-native: "asks the first time" became "asks nothing by itself".
- Rollback: revert the commit.

## S35 step 4 · Polish (D-EASY-4) · 22 Dec 2026
- What: a subtitle per tab, tabs 48 px.
- Why: Mahdi's easy settings plan, step 4.
- Tests: programme-subtitle.dom (new); programme.spec now holds the tabs to 48 px.
- Rollback: revert the commit.

## S35 step 5 · one settings page · 22 Dec 2026
- What: The 7 settings pages became sections of one page with chips that jump and stay on top; mushaf and wird keep a page each
- Why: Mahdi's picks 1A and 2A: fewer steps, one place (D-EASY-5)
- Tests: 1122 unit; e2e settings, banner, sheet, home, quran, programme at 3 sizes
- Rollback: revert the commit.

## S35 step 6 · adhan voices with play · 22 Dec 2026
- What: Play and stop buttons for each adhan voice (Java playVoice, stopSound, soundEnded); every mix of bells tested
- Why: Hear before choosing; a bell changes only its own prayer (D-EASY-6)
- Tests: 1126 unit; e2e settings at 3 sizes; Java built by CI
- Rollback: revert the commit.

## S35 step 7 · one sound list · 22 Dec 2026
- What: Vibrate, Nada, Nasim, Ishraq and the phone's sound in one list with play; same saved values
- Why: Mahdi's pick 4A (D-EASY-7)
- Tests: 1132 unit; e2e settings at 3 sizes; Java built by CI
- Rollback: revert the commit.

## S35 step 8 · kinds of reminder, calm start · 22 Dec 2026
- What: Six kinds open with short lines; the quiet night in its own row; hour dhikr off for new people only (openStore)
- Why: Mahdi's pick 3A (D-EASY-8)
- Tests: 1136 unit; e2e settings and programme at 3 sizes
- Rollback: revert the commit.

## S35 step 9 · your phone · 22 Dec 2026
- What: A checklist with fix buttons and a count of what is left; two tries
- Why: Mahdi's plan: short and clear (D-EASY-9)
- Tests: 1138 unit; e2e settings, banner, sheet at 3 sizes
- Rollback: revert the commit.

## S35 step 10 · place and times · 22 Dec 2026
- What: One card for place, times, hijri and minutes; holding - or + repeats
- Why: Mahdi's plan: one block, fewer taps (D-EASY-10)
- Tests: 1140 unit; e2e settings at 3 sizes
- Rollback: revert the commit.

## S35 step 11 · reading speed · 22 Dec 2026
- What: A speed button in the mushaf's header while the automatic reading runs; letter size on pause
- Why: Change the speed without leaving the page (D-EASY-11)
- Tests: 1141 unit; e2e quran at 3 sizes
- Rollback: revert the commit.

## S35 step 12 · final check · 22 Dec 2026
- What: Tap counts as a test; the page looked at day and night, 3 sizes, and with letters 30% larger
- Why: Keep the goal of 3 taps true from now on (D-EASY-12)
- Tests: 1141 unit; e2e settings-taps 30 at 3 sizes; the whole suite in CI
- Rollback: revert the commit.

## Phase 1 of the next-generation audit (branch feature/manhaji-next-generation) · 23 Dec 2026
- What: builds on Windows (surah-logic.ts, art-drawings.ts); Android's cloud copy off (D-BACKUP-CLOUD-1); a message instead of a blank app (D-CRASH-1); Nawawi cards fit at 360×560.
- Why: `docs/next-gen/audit.md` problems 2, 8, 9, 10; Mahdi's "go".
- Tests: file-names (new), android-shell (1 new), error-screen.dom (new), nawawi e2e 9/9.
- Rollback: revert each commit.

## Fix · ayat in order when pages turn · 23 Dec 2026
- What: Quick turns no longer fall back a page; a page starts at its first ayah; «بقية الصفحة ↓» when more ayat are below
- Why: Mahdi: the ayat look in the wrong order (D-PAGE-ORDER-1)
- Tests: 3 new e2e at 3 sizes, motion on; unit and quran e2e
- Rollback: revert the commit.

## S36 · stabilize · 23 Dec 2026
- What: a full phone storage no longer hides saved progress or loses ticks in silence; the phone's safe copy is never replaced before it was read; Home's date whole at 360 px; one button at 48 px; inventory in `docs/next-gen/inventory.md`
- Why: Master Product Plan 2027, first cycle (D-SAFE-1, D-SAFE-2)
- Tests: 11 new unit, 3 new e2e at 3 sizes, each seen failing first; whole suite
- Rollback: revert the commits.

## S37 · simpler Home, one Settings place · 23 Dec 2026
- What: Home shows the acts of the time now (3 at a time, ticked in place), «تابع القراءة» in one tap, earlier times in one folded line; «الصلاة والتنبيهات» on «برنامجي» is a row to «الإعدادات»
- Why: Mahdi's pick of 23 Dec (D-HOME-3, D-SET-2)
- Tests: Home and settings tests rewritten for the new screens, one-settings.dom new, home e2e new cases; whole suite
- Rollback: revert the commits; no saved data to undo.

## S38 · bring the data back · 23 Dec 2026
- What: first question on an empty phone brings the data back from a backup file; the day's file is written again when the app is left after a change; an older file of the day is never written over by a new install
- Why: Mahdi lost his ticks and Quran place on an install (D-BRING-1)
- Tests: 11 new unit, each seen failing first; 2 new e2e at 3 sizes; whole suite. Not tried on a real phone or emulator
- Rollback: revert the commit; no saved data to undo.

## Fix · the page on a dark phone, and the hour dhikr · 28 Dec 2026
- What: The adhan and alert page opens on a dark or locked phone; the hour dhikr's alert opens its own dhikr, and a new hour no longer changes the dhikr being counted
- Why: Mahdi: the adhan sounds but the screen stays off; the hour dhikr pushes to another dhikr (D-WAKE-2, D-HOUR-HOLD-1)
- Tests: 13 new unit, each new behaviour seen failing first; whole suite. The Java side is checked by its source and the build, not yet on a real phone
- Rollback: revert the commit; no saved data to undo.
