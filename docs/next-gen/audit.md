# Manhaji — audit and proposal (23 Dec 2026)

Base: `main` at 1636906 (PRs 108 and 94 not included). No app code was changed.

## 1. In short
Underneath, the app holds up well: saving works, warnings show, damaged data does not crash it.
The work is mostly simplicity: too many numbers on Home, settings in two places, and counts that disagree.

## 2. What was tested
| Area | How | Result |
|---|---|---|
| Unit tests (1141) | this PC | 1118 pass, 23 fail. Likely this PC's old Morocco time data (GMT+1); the same errors are exactly 1 hour off. |
| Browser tests, 3 phone sizes (465) | this PC | 420 pass, 14 skipped, 31 fail. With GMT+0, 29 of the 31 pass. 2 real failures: Nawawi at 360x560. |
| Saving after reload | browser | OK |
| Damaged saved data, empty values | browser | App still opens, no errors |
| Phone storage full | browser | Clear warning shown |
| Back button | browser | OK on the 4 main pages |
| Outside requests on Home | browser | None |
| Backup and restore | unit and screen tests | Pass. Not tried with a real phone file picker. |
| Speed | PC browser | Home drawn in 0.3 s. Says nothing about a phone. |
| Package security | npm audit | App packages: 0. Build tools: 5 high (`plist`, not inside the app). |

**Not tested (needs your phone):** notifications and adhan with the app closed, after restart, real offline mode, smoothness, memory, screen reader, large letters, other Android versions.

## 3. Problems, most serious first
Effort: S = hours, M = 1-3 days.

| # | Severity | Problem | Evidence | Effort |
|---|---|---|---|---|
| 1 | Blocks release | No signed Play build; only test apps are built | .github/workflows/check.yml | M |
| 2 | Blocks release | Android may copy app data to the Google account (allowBackup="true"), but the privacy text says data stays on the phone | AndroidManifest.xml | S |
| 3 | Blocks release | Makkah adhan file has unknown rights | docs/play/sounds.md | S (your answer) |
| 4 | Blocks release (my advice) | Religious texts still marked needs_review (adhkar, library, schedule, tajwid) | src/content | your reviewer |
| 5 | High | Settings live in two places: الإعدادات and برنامجي > الصلاة والتنبيهات (city, times, adhan, sounds, alert kinds, look) | settings.png, programme-settings.png | M |
| 6 | High | Home feels heavy: "109" left, long lists, "فات وقته" on every past time | home.png | M |
| 7 | High | Counts disagree: Home says 13 for قبل النوم and 109 today; the tasks page says 16 and 122. Likely cause: the tasks page also counts time-plan blocks. Breaks rule R07. | home.png, today.png | S |
| 8 | Medium | If one screen crashes, the whole app may go blank (no error screen) | no error boundary found in src | S |
| 9 | Medium | The app does not build on Windows: surah.ts / Surah.tsx and art.ts / Art.tsx differ only by capitals | build fails on this PC | S |
| 10 | Medium | Nawawi: a hadith card needs scrolling on a small phone (360x560) | nawawi.spec.ts:123 | S |
| 11 | Low | Library and برنامجي cards have large empty space | seen in screenshots | S |
| 12 | Low | Recitation audio is most of the size (33.5 MB of 45 MB web files) | build output | M |

## 4. What exists, by your five pillars
| Pillar | Already there | Missing from your vision |
|---|---|---|
| Quran | Mushaf, 2 Arabic tafsirs, bookmark, last page, khatma, auto reading, tajwid course with short audio | Full recitation, translations, notes, reading history |
| Prayer | Times, adhan (2 voices), reminders, location, minute adjustments, Hijri calendar | Qibla, other calculation methods |
| Daily companion | Daily wird, guided mode, adhkar, tasbih, own dhikr, time plan | Duas as their own place |
| Knowledge | Forty Nawawi, tajwid lessons, adhkar library | Other hadith collections, learning paths |
| Personal | Progress, backup (file + daily automatic), day/night look | English and French, profile, Home customising |

Screens: Home, مهامي (with "what is left" and guided mode), المكتبة, تقدّمي, برنامجي (3 tabs), المصحف, tajwid, الأربعون, التسبيح, التقويم, الإعدادات, adhan page, alerts.

## 5. Proposal: Settings
One place only. برنامجي keeps **what I do**; الإعدادات keeps **how the app behaves**.

| Settings group | Holds |
|---|---|
| 1. Prayer and alerts | adhan per prayer, voice, reminder kinds, quiet night, phone checklist |
| 2. Place and times | location, city, minute adjustments, Hijri correction |
| 3. Look | day, night, automatic |
| 4. Quran | page colour, speed, tafsir |
| 5. Daily wird | list or cards, auto-advance |
| 6. Data | backup, restore, undo, last backup date |
| 7. About | version, help, contact, privacy |

The tab الصلاة والتنبيهات inside برنامجي becomes a link to Settings. Saved data does not change.

## 6. Proposal: Home
```
Greeting · city · date                      bell  gear
NOW          سورة الملك        [تمّ]  [المهام]
Next prayer  الفجر  in 2 h 57 m
Continue reading · page 12
This time    3 of 13 done   ▓▓░░░
المصحف   الأربعون   التسبيح   التقويم
(more: what is left, hadith, dua)
```
- Show the current time's number, not the whole day's total.
- Fold past times into one line, with gentle words.
- Later: let the user hide cards.

## 7. Where your plan meets earlier decisions
| Your plan says | Today's rule | My advice |
|---|---|---|
| 5 tabs: Home, Quran, Worship, Learn, Profile | You chose v23's tabs (D-S19-2) | Keep current tabs for the closed test; show the new ones as pictures first |
| Parallax and rich motion | R17: page turns and card flips only | Keep R17 |
| Measure retention and crashes | The app collects nothing | Keep it so; use Play Console figures and your testers' answers |
| English and French | Screen words are written in Arabic in the code; no translation layer | Large job. After the closed test |
| 24-week roadmap | Goal is the closed test | Test first; improve during the 14 days (updates do not restart the count) |

## 8. Backlog, in order
| Phase | Items | Rough time |
|---|---|---|
| 1. Ready for closed test | #2, #7, #8, #9, #10, #1; your answers for #3 and #4; merge 108 and 94 after your phone test | about 1 week |
| 2. Simpler | #5 Settings, #6 Home | 1-2 weeks |
| 3. Quran | history, notes, recitation (needs a licensed source) | weeks |
| 4. Global | translation layer, English, French, calculation methods, Qibla | weeks |
| 5. Journey and polish | goals, learning paths, performance, accessibility | weeks |

Times are rough and assume quick phone tests and OKs from you.
