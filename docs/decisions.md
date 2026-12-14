# Decisions

| Date | Decision | Who |
|---|---|---|
| 11 Dec 2026 | Design Nour; account optional (after the MVP); AI = free quota + credits (after the MVP) | Mahdi |
| 12 Dec 2026 | Capacitor for Android; app id `com.mahdicorp.manhaji`; minSdk 26 | Mahdi |
| 14 Dec 2026 | **Fresh build from the spec.** v23 is only a reference for behaviour, content and look (`reference/v23`). | Mahdi |
| 14 Dec 2026 | Plan "Manhaji: fresh build plan to the first MVP" validated with all 8 picks (below). Coach reader after the MVP; phone-browser tries along the way, installed app at the end. | Mahdi |

## Findings Mahdi decided (steps S01, S02)
| Id | Finding | What the app does now | Mahdi's choice |
|---|---|---|---|
| D-S01-1 | Sunrise (end of Fajr time) comes out 3–5 minutes **later** than the Ministry of Habous timetable (Marrakech 07:23 vs 07:18, Casablanca 07:27 vs 07:23, Rabat 07:25 vs 07:22 on 14 Dec 2026). The 5 prayers match within 1 minute. | v23 method, then sunrise moved 5 minutes earlier. Matters for the "Fajr time ends soon" alert. | **Decided 14 Dec 2026: sunrise 5 minutes earlier** (now 0–2 min before the ministry; test holds 0–3 min earlier) |
| D-S01-2 | Hijri date: the phone's calendar said 5 Rajab 1448 on 14 Dec 2026; the ministry said **4 Rajab**. v23 started with no correction, so its white days (13–15) could fall a day early. | New default correction −1 day for Morocco; still adjustable in settings. | **Decided 14 Dec 2026: keep −1 by default** |
| D-S02-1 | Gradings: all 263 virtue texts have a source (for example «مسلم», «الترمذي، وصححه الألباني»), but none has a separate grade, because v23 had none. The team never decides a grading. | Every entry has `grade: null` and `needs_review: true`; screens show the source only. | **Decided 14 Dec 2026: source only for the MVP; grades added later from a checked list** |

## The 8 picks (14 Dec 2026)
| # | Decision | Chosen |
|---|---|---|
| 1 | Old PRs 1 to 3 | Closed without merging; branches kept. main starts fresh with the foundation PR (S00). |
| 2 | Screen toolkit | React (with its test tools) |
| 3 | Who puts changes on main | Mahdi, after looking at screen pictures. The team never merges. |
| 4 | Approvals | Once per group, from its 5-line summary; screen pictures at the end of the group |
| 5 | Where tests run and the APK is built | GitHub Actions |
| 6 | Smallest tap size | 48 dp |
| 7 | Title font | Reem Kufi for big titles only; IBM Plex Sans Arabic for small titles |
| 8 | v23 data | Imported from a backup file saved in v23 (S15) |

## Step S03 notes (14 Dec 2026)
| Id | What | Choice |
|---|---|---|
| D-S03-1 | Fonts: Amiri, Amiri Quran, IBM Plex Sans Arabic, Reem Kufi, Oswald, downloaded once as woff2 from Google Fonts (Arabic and Latin parts only, 608 KB) with their OFL licence texts, kept in `src/ui/fonts/files`. Not an npm library, so nothing added to package.json. | Packed in the app (R01). Amiri Quran's Google file is small; checked again in S07 with the Quran text. |
| D-S03-2 | GitHub check file (`.github/workflows/check.yml`) now always uploads the screen pictures (`screens/`) as "screen-pictures", kept 30 days, and prints the same pictures as text in the log (the step "Screen pictures as text"), because Claude's workspace cannot download artifacts. | Needs Mahdi's look in this pull request (protected file). |

## Step S04 notes
| Id | Decision | Note |
|---|---|---|
| D-S04-1 | Home has 4 round icons (المصحف, الأربعون, التسبيح, التقويم) plus the 5-tab bottom bar, as in v23. Spec v7 (10 Dec) says 8 round icons; the 4 + 5 reach the same 8 pages. | Mahdi chose 4 icons (14 Dec 2026). |
| D-S04-2 | The day's marks are saved as one record per day, `day.<YYYY-MM-DD>`, in v23's shape (`{ actId: true or count }`), schemaVersion 1. | The v23 import (S15) maps one to one. |
| D-S04-3 | «المتبقي اليوم» on Home shows one line per prayer time (what is left there), not every act; the full list stays in «ما لم أنجزه اليوم» (S05). | Fixes the audit finding that Home listed about 100 acts. |
| D-S04-4 | The bell and the alerts on Home wait for S12 (alerts), so Home shows no bell that does nothing. | |

## Step S05 notes
| Id | Decision | Note |
|---|---|---|
| D-S05-1 | «ورد اليوم» keeps two views, the list (MK3.1) and one card per act; the choice is saved in `opt.today` (`{ autoAdvance, view }`, schemaVersion 1). Guided mode «▶ ابدأ» always uses the cards. | New small record; nothing else changes shape. Mahdi OK'd saving it (14 Dec 2026). |
| D-S05-2 | Two v23 gaps closed: a «تخطَّ» button on each open card (moves on without marking), and a «الانتقال التلقائي» switch in the page's settings sheet (on by default). | |
| D-S05-3 | The hour dhikr is not in «ما لم أنجزه اليوم» yet; it comes with the hour dhikr itself in S06. | Done in S06 (D-S06-4). |
| D-S05-4 | The view switch buttons are named «عرض القائمة» and «عرض البطاقات» for screen readers, so they never share the name «القائمة» with the menu button. | |
| D-S05-5 | Quran links on a card open the Quran page (still «قيد الإنشاء» until S07). | |

## Step S06 notes
| Id | Decision | Note |
|---|---|---|
| D-S06-1 | Two new saved records: `tasbih.<YYYY-MM-DD>` per worship day (`{ tsb, hz, hzs, off }`: count per phrase, hour dhikr total, hour dhikr per hour, where each set was reset) and `opt.tasbih` (`{ phrase, range, vibrate, goal }`), both schemaVersion 1. The day's marks (`day.<date>`) do not change. | New shape of stored data (stop rule 11): **waits for Mahdi's OK before merge.** |
| D-S06-2 | The phrase is picked from a sheet «اختر الذكر» (hour dhikr first, then the 8 phrases), not a row of chips, so the page fits one screen at 360×560 (R12). Range and goal are text buttons that go round their values. | v23 had a chip row that scrolled sideways (R15). |
| D-S06-3 | v23's seconds stopwatch on the counter is left out. | R18: no timer under one minute. |
| D-S06-4 | The hour dhikr shows first in the «ورد اليوم» list (not in the cards view) and as its own row after the time now in «ما لم أنجزه اليوم», while that hour's count is under 100. It is not counted in the acts' «باقي» numbers. | Keeps the daily counts as S05; v23 showed it the same way in the list. |
| D-S06-5 | Hours run from Fajr to 22:30, one hour each, with no hour dhikr during a prayer (Fajr 40 min, Dhuhr 30 or 60 on Friday, Asr 20, Maghrib 25, Isha 30), as v23. The 10 hour adhkar are taken in turn. | Bedtime 22:30 stays fixed until settings (S14). |

## Libraries (each needs a reason and Mahdi's OK)
| Library | Why | Approved |
|---|---|---|
| react, react-dom | Screen toolkit (pick 2) | 14 Dec, with pick 2 |
| @vitejs/plugin-react | Lets Vite build React | 14 Dec, with pick 2 |
| @testing-library/react, jsdom | React's test tools: screen tests without a phone | 14 Dec, with pick 2 |
| typescript, vite, vitest, @playwright/test | Language, build, unit tests, phone-size browser tests | 12 Dec (kept) |
| @capacitor/* (core, cli, android, local-notifications) | Android app and phone reminders | Settled 12 Dec; packages shown to Mahdi before S13 |
