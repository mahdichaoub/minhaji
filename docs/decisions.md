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
| D-S06-1 | Two new saved records: `tasbih.<YYYY-MM-DD>` per worship day (`{ tsb, hz, hzs, off }`: count per phrase, hour dhikr total, hour dhikr per hour, where each set was reset) and `opt.tasbih` (`{ phrase, range, vibrate, goal }`), both schemaVersion 1. The day's marks (`day.<date>`) do not change. | New shape of stored data (stop rule 11). Mahdi OK'd saving them (14 Dec 2026). |
| D-S06-2 | The phrase is picked from a sheet «اختر الذكر» (hour dhikr first, then the 8 phrases), not a row of chips, so the page fits one screen at 360×560 (R12). Range and goal are text buttons that go round their values. | v23 had a chip row that scrolled sideways (R15). |
| D-S06-3 | v23's seconds stopwatch on the counter is left out. | R18: no timer under one minute. |
| D-S06-4 | The hour dhikr shows first in the «ورد اليوم» list (not in the cards view) and as its own row after the time now in «ما لم أنجزه اليوم», while that hour's count is under 100. It is not counted in the acts' «باقي» numbers. | Keeps the daily counts as S05; v23 showed it the same way in the list. |
| D-S06-5 | Hours run from Fajr to 22:30, one hour each, with no hour dhikr during a prayer (Fajr 40 min, Dhuhr 30 or 60 on Friday, Asr 20, Maghrib 25, Isha 30), as v23. The 10 hour adhkar are taken in turn. | Bedtime 22:30 stays fixed until settings (S14). |

## Step S07 notes
| Id | Decision | Note |
|---|---|---|
| D-S07-1 | Five new saved records, schemaVersion 1, in v23's shapes: `quran.mark` (`{ s, a, pg, t }`, the bookmark), `quran.last` (`{ pg, s, a, n, t }`, the last place read), `quran.khatma` (`{ b, n, st }`: 604 read marks, khatmas done, start day), `quran.day.<YYYY-MM-DD>` (`{ pg, pk }`: pages read that day, pages counted for the khatma) and `opt.quran` (`{ theme, red, size, days }`, default cream, red on, 26 px, 30 days). | Shape of stored data: needs Mahdi's OK (rule 11). The v23 import (S15) maps `qpos`, `qlast`/`qlt`/`qln`, `qk`, `qpg`/`qpk` one to one. |
| D-S07-2 | Arabic-Indic digits only inside the mushaf page (ayah medallions, page number, juz in the page head), as in a printed mushaf; Latin digits everywhere else. | R21 exception, limited to the page itself. |
| D-S07-3 | The page keeps its own look (cream or night) by setting the light or night palette on the reading area only; the rest of the app follows the app look. | |
| D-S07-4 | A page counts as read after 25 seconds on it (v23), so this is the only timer on the page, and it runs only while an unread page is open and visible. | R18 note. |
| D-S07-5 | An ayah is not a button: the 2-second hold sets the bookmark by touch, and the bookmark button in the bottom bar does the same for keyboards and screen readers. | MK9.1 kept. |
| D-S07-6 | Quran links on a card open the surah and ayah they name (closes D-S05-5). Opening a surah from the index goes to its first ayah, even when the page starts with the surah before it. | |
| D-S07-7 | The `JLW` list of the 14 word forms shown in red (v23 line 2537) is extracted by `tools/extract-content.mjs` into `src/content/quran-words.json`, not retyped. | |
| D-S07-8 | v23's hadith and dua tabs inside the Quran page are left out here; the 40 Nawawi come in S08 and the duas in S10. | |

## Step S08 notes
| Id | Decision | Note |
|---|---|---|
| D-S08-1 | Three new saved records, schemaVersion 1, in v23's shapes: `nawawi.read` (`{ r }`, the hadiths read), `nawawi.last` (`{ n, t }`, the last hadith opened) and `nawawi.day.<YYYY-MM-DD>` (`{ n }`, the hadith read as today's). | Shape of stored data: needs Mahdi's OK (rule 11). The v23 import (S15) maps `nw.r`, `nwl` and `nw_day`/`nwn` one to one. |
| D-S08-2 | A hadith is split over cards by measuring what fits each card on the phone (v23 `nwShow`), again when the screen size changes; no card scrolls. The ‹ › row of the deck is counted in. | R10, R15. |
| D-S08-3 | The hadith read as today's stays today's hadith for the rest of the worship day, as v23 does when «حديث كل يوم» is on (its default). | |
| D-S08-4 | v23's «حديث كل يوم» task in «ورد اليوم» (on by default, at Isha) and its on/off and time wait for «برنامجي» (S10), where v23 keeps them. | Must-keep check: not on the must-keep list. |
| D-S08-5 | Hadith numbers use Latin digits (v23 used Arabic-Indic in the hadith head). | R21. |
| D-S09-1 | No new saved record. The special-day lines (Ramadan, the feasts, Arafah, Ashura, the white days, Monday, Thursday, Friday…) are pulled from v23's `special()` by the extractor into `src/content/special-days.json`; the rules for which day gets which line are in `src/core/calendar.ts` and tested against v23's dates. | Content from data only. |
| D-S09-2 | The dates and the 7-day strip sit above the cards, at full width, so each day button is at least 48 dp wide at 360 px (inside a card only 292 px is free). The day's details and the prayer times are three cards in the deck. | R04, R06. |
| D-S09-3 | "Today" in the calendar is the worship day (it turns at the night period after Isha, like «ورد اليوم»), not the clock date as in v23. | R07: the rows and «ورد اليوم» count the same day. |
| D-S09-4 | The calendar's settings button (city, minute offsets, hijri correction) waits for «الصلاة والتنبيهات» in S10; the notes no longer point to a button that is not there yet. | Must-keep check: v23 kept these in that page too. Done in S10 (D-S10-4). |
| D-S10-1 | Two new saved records, schemaVersion 1, in v23's shapes: `prog.v1` (`{ hidden, n, added, my }`: acts switched off, your counts, library adhkar added to a prayer time, your own dhikr) and `settings.v1` (`{ city, hoff, off, look }`). Each part is checked on reading, so one bad entry never loses the rest. | Shape of stored data: OK'd by Mahdi on 15 Dec 2026 ("Merge all"). |
| D-S10-2 | Every page reads one personal programme (`personalSchedule`) and the saved settings, passed down by the app; the app reads the programme again on each page change. | R07: Home, «ورد اليوم» and the calendar count the same acts. |
| D-S10-3 | Left for later, as planned: «وقتي» (sleep and work plan), «المساعد» (AI, after the MVP), the qada card (qada acts are listed like the others for now), the daily Nawawi task (D-S08-4), the Quran bedtime page, alerts for a dhikr at an hour (S12), backup and the v23 import (S15). | Must-keep check: none is on the must-keep list for the first MVP. |
| D-S10-4 | The calendar's notes point to «الصلاة والتنبيهات» again (v23's words) and the page head has a «الصلاة والتنبيهات» button. | Closes D-S09-4. |
| D-S10-5 | «برنامجي» uses two tabs (v23 had a wider settings page); your own dhikr is added in two cards so each fits a 360×560 phone; each prayer time's acts are split over cards of five rows. | R10, R15. |
| D-S10-6 | The ready dhikr texts and the «متى؟» words are pulled from v23 (`MYPRE`, `WHEN`) by the extractor into `src/content/programme.json`, not retyped. | Content from data only. |
| D-S11-1 | «تقدّمي» saves nothing: it reads the saved days. The first day counted is the earliest saved day (v23's `S.start`), so a new user's score is not pulled down by days before they started. | No new saved record. |
| D-S11-2 | Left for later: the alerts list (its texts quote hadith, so it comes with the alerts in S12) and the coach card (after the MVP). | Must-keep check: the score, the streak, the week and «أرقامي» are in. |
| D-S11-3 | The score's level words and its note are pulled from v23 (`ILV`, `IMNOTE`) by the extractor into `src/content/progress.json`, not retyped. | Content from data only. |
| D-S11-4 | The month's chart shows its first date and «اليوم» under the bars, not 30 day numbers, so no label is squeezed at 360 px. | R05, R10. |
| D-S17-1 | The bottom tab bar (الرئيسية، الورد، المسبحة، المزيد) replaces the left pull-out menu on every page; «المزيد» lists the other pages. Full-screen views keep ✕ and back and get a «الأقسام» button with the same list in a sheet. MK1.1–MK1.3 are rewritten for the bar. | Mahdi, 14 Dec 2026: "Yes, bottom tab bar". Replaces the must-keep "left pull-out menu" (v16, v19) by his choice. |
| D-S17-2 | Teal and amber colours from the handoff (`teal-amber-handoff.md`), tuned so every text pair reaches 4.5 : 1: day text #10302d on #f6f7f4 and white, amber as text only as #a35f0a by day; night ground #0e3533, cards #134542. Active chips, tabs and done marks turn amber (gold rule). | R06. No new font: Oswald is in the app since S03 (D-S03-1). |
| D-S17-3 | The step is split: S17 colours, tab bar, «المزيد», buttons and Home; S18 the tasbih counter's knob track and dock, the progress chips and arch bars, the hero's second card, two-colour section icons and the motion moments. | Keeps each PR small enough to check by screen pictures. |
| D-S18-1 | S18 does the tasbih counter (knob track, dock), the progress week / month card (chips, arch bars, amber totals), two-colour section icons and a 280 ms page turn. Held: the handoff's other motion moments (count rise, bars growing, sliding pills, star draw, prayer glow), because R17 allows page turns and card flips only; the hero's second card (Home already has a deck, R15); «اليوم» and «السنة» chips (new data behaviour). | R17 and R15 are in `docs/audit-rules.md`; only Mahdi can change them. |
| D-S18-2 | Three new colour values in `tokens.ts`: `track` (the counter's track), `trackFill` (the lit part, amber at 30 %) and `glow` (the knob's amber glow). | Rule 8: colours only in tokens. |
| D-S12-1 | Every alert and pop-up text is copied from v23 by the extractor into `src/content/alerts.json`; the code fills in names, times and numbers only. | Never retype religious text (CLAUDE.md). |
| D-S12-2 | Home and «تقدّمي» show one alerts card (the most urgent, with a button for the rest) second in the deck, after the page's own first card; the bell on Home shows the count and the full list. v23 listed 2 on Home and 4 on progress. | R10 at 360 × 560, and the page's own first card stays first. |
| D-S12-3 | No on/off switches yet: every alert is on and the chime plays. v23's switches (adhan alerts, one per prayer, the sound) need new fields in `settings.v1`. | Rule 11: a change to the shape of saved data needs Mahdi's OK. |
| D-S12-4 | The hour's dhikr pop-up is in S12 (from D-S10-3), with «ذكرت الله» counting it as the counter does. | Planned in D-S10-3. |
| D-S12-5 | The pop-up appears and hides without sliding. | R17: page turns and card flips only. |
| D-S13-1 | Capacitor 8.7 (local notifications 8.3), not 9: Capacitor 9's build tool needs Node 24 and the checks run on Node 22. | Same packages Mahdi approved; no change to the GitHub checks. |
| D-S13-2 | Android 8.0 and up (minSdk 26, as decided 12 Dec); target API 36, Capacitor 8's default. | Play asks for a recent target level. |
| D-S13-3 | Our own icon and opening screen: the amber star with a teal centre on the teal header colour (tokens `gold`, `head`), as vector drawings, with a one-colour version for themed icons. Capacitor's sample pictures are removed. | No logo of anyone else; colours from tokens. |
| D-S13-4 | The phone back button goes back inside the app first (native code in `MainActivity.java`), and leaves only from Home with nothing open. No extra package. | R14; no new library. |
| D-S13-5 | The internet permission stays: the Android web view loads the app's own files through it. No outside address is called (R01, checked by the e2e smoke test). | R01. |
| D-S13-6 | The app draws edge to edge; Capacitor's SystemBars setting passes the phone bars' sizes to the page, which already pads with the safe-area values. | Android 15 and up draws edge to edge by default. |
| D-S13-7 | Android's own backup of app data is left as Capacitor sets it (on). The app's own backup and the v23 import are S15. | Shape of saved data is S15, with Mahdi. |

| D-S16-1 | Every GitHub check also builds a debug APK (job `android`, Java 21) and keeps it 30 days as `manhaji-test-app`. Debug key only; no secret. | Mahdi, 15 Dec 2026: "Merge and add". |
| D-S16-2 | The `android` job also prints the test app as text in its log (base64, between APK-BEGIN and APK-END), so Claude can put the file itself in the chat. Read-only, uploads nothing; the fingerprint line above checks it. | Mahdi, 15 Dec 2026: "File in the chat" (the GitHub link shows a 404 when not signed in; the workspace cannot download artifacts). |

| D-S14-1 | The phone reminders are the S12 messages (adhan, your own dhikr at its hour, 30 minutes before a prayer ends when not logged) plus the eve reminders. The hour dhikr stays in the app only, as in v23 (`checkSlot` ran only with the app on screen). | About 15 hour reminders a day would be too many without on/off switches (D-S12-3). |
| D-S14-2 | The current worship day and the 7 after it are planned, again at each open, return to the front and page change. If the app is not opened for 8 days, reminders stop until it is. | Android keeps at most 500 alarms per app; about 80 are used. |
| D-S14-3 | The eve reminder comes 30 minutes after Isha's adhan. v23 had it only in the alerts list. | After the last prayer, with time left to prepare the fast. |
| D-S14-4 | Exact minutes need Android's exact-alarm permission, which Android 14 and up leave off: a card on «الصلاة والتنبيهات» (app only) says so and opens the setting. Without it the reminders still come, maybe a few minutes late. | R02. Play allows this permission for apps whose main use is timed reminders. |
| D-S14-5 | The in-app pop-up still shows when the app is open, as v23 did with its browser notification. Nothing new is saved. | No change to saved data (rule 11). |
| D-S15-1 | The backup file holds every saved record by its key, as saved: `{ app: 'manhaji', format: 1, schemaVersion: 1, at, records }`, named `manhaji-backup-<day>.json`. A file of a newer format is refused. | Mahdi, 15 Dec 2026: "Build it" (shape of saved data, rule 11). |
| D-S15-2 | In the Android app the file goes out by the phone's share menu, written first to the app's cache: two official Capacitor packages, `@capacitor/filesystem` 8.1.6 and `@capacitor/share` 8.0.3 (version 8 line; 9 needs Capacitor 9). Neither asks for a permission. The filesystem package brings one small helper package, `@capacitor/synapse`. | Mahdi, 15 Dec 2026: "Build it" (new library, rule 11). A web download does nothing inside the app. |
| D-S15-3 | A restore replaces everything, as v23 did, after the card shows the file's date and days. The data in place is kept first as one undo (`backup.undo`, never in a file); a full phone half way puts it back. | Mahdi's plan, 15 Dec: "with one undo". |
| D-S15-4 | A v23 file is read into the new records (SPEC §2). v23's «داكن» colours are the night look; «Claude» colours become automatic. v23 parts with no screen yet are kept unchanged in `v23.rest`. | Pick 8; nothing of v23 is lost. |
| D-S15-5 | The backup card is the last card of «الصلاة والتنبيهات», where v23 kept it; after a restore or an undo the app starts again on the new data. | Same place as v23. |
| D-S19-1 | S17 and S18 are taken out (two revert commits squashed into S19): Mahdi chose v23's look back. D-S17-1, D-S17-2, D-S18-1 and D-S18-2 no longer hold. The back-button fix from S17 (one history sync per render) is kept. | Mahdi, 15 Dec 2026: "Bring back the v23 look too", then "Build it". |
| D-S19-2 | v23 navigation: Home keeps the 5-tab bar (v23's floating pill, saffron current item); the other pages and full views keep the left pull-out menu, drawn as v23's side rail with all 9 pages (short words under 3 icons: النووية، التقويم، التسبيح). Its handle is v23's saffron round button in the header (R11), and an edge swipe also opens it. | Mahdi, 15 Dec: "the left menu ... with the drop down effect". |
| D-S19-3 | R17 gets one line: the pull-out menu may slide in from the left (about 0.4 s). Reduced motion stops it. | Mahdi's OK with the plan, 15 Dec ("Build it"). |
| D-S19-4 | The green header grey is #c4dbd5, not v23's #b9d2cc, to reach 4.5 : 1 on the header's light corner (R06). The rail's words are 13 px, not v23's 12 px (R05). | Audit rules hold in the v23 look. |
| D-S19-5 | Finger swipe fix: a card keeps its own up-down scroll contained but lets a sideways swipe reach the deck (`overscroll-behavior-y` only). | Mahdi, 15 Dec: "the card don't switch or slide just by my fingers". |
| D-S20-1 | v23's pictures (book, lamp, the prayer skies, and the mosque, rug, drop and moon for S21) are kept as v23's own drawings with their colours moved to the tokens (`ART_COLOURS`); each copy gets its own ids. They decorate only and are hidden from screen readers. | Mahdi, 15 Dec: "Bring back the v23 look too"; rule 8. |
| D-S20-2 | The calendar and tasbih pages take v23's dark green by turning the page's colour names to the header's green ones; sheets opened from them stay in their own colours. | Plan PDF «Manhaji plan v23 look and 9 gaps», "Build it". |
| D-S20-3 | The tasbih counts with v23's big round press button under a ring of 33 beads (one bead turns per press); the ring itself is a picture, not a button. The mushaf page is v23's framed paper in both page looks. | Same plan; R04 and R12 hold. |
| D-S21-1 | The pull-out menu, page changes and screen openings copy v23 exactly: the rail holds v23's 5 main pages and closes by itself after 6 s; pages change with v23's 0.6 s wheel; screens grow from the tapped box; every button gets v23's tap bounce. This goes past the wording of R11 ("stays open until closed") and R17 ("page turns and card flips only"). The rule text in `docs/audit-rules.md` is not changed here: it waits for Mahdi's OK on the new wording. | Mahdi, 15 Dec 2026, 13:18: "Keep the 2 rules" (copy v23, keep R06 and R18); 14:31: "The drop down menu the swipe and other effect do everything". |
| D-S21-2 | The calendar, Nawawi and tasbih leave the rail (v23's rail has the 5 main pages); they open from their icons on Home, as in v23. D-S19-2's 9-page rail and header handle no longer hold. | Same. |
| D-S21-3 | The rail's words stay 13 px, not v23's 12 px (R05). No sun button is added to the page tops: v23 has none (the look is automatic or set in «برنامجي»). | R05 holds; v23 copied. |
| D-S22-1 | Hold a task 0.6 s and drag it to reorder, as v23 (hold engine, edge autoscroll 56 px); the page scrolls by itself only once the lifted task has moved. | Mahdi, 15 Dec: "0.6 s"; "Merge and build it". |
| D-S22-2 | Card decks copy v23: no arrows; v23's dots (a window of 7, the current one a wide gold pill) on one 48 px tap strip, so R04 holds; side cards shrink and fade; the task deck turns in 3D on a finger swipe; «القائمة» returns to the task list past the first card. The R09 card counter («2 من 5») is replaced by the dots. | Same; v23 copied, R04 holds. |
| D-S22-3 | A done task card turns away in 0.38 s and the next turns in over 0.76 s with v23's gold glow and button pop. | Same. |
| D-S22-4 | v23 is the source of truth for behaviour; R17 (no extra motion), R18 (no stopwatch) and the bottom-tab-bar-only decision are cancelled where v23 differs. The tab bar stays, with v23's sideways swipe added. Colours and fonts do not change. Ten v23 behaviours come back in Mahdi's order, one per PR. | Mahdi, 15 Dec 16:29 brief. |
| D-S24-1 | Adhan alerts copy v23 `adhOn` and `toggleAdh` exactly: a bell per prayer on Home; tapping it flips that prayer; with all adhan alerts off, a tap turns on that prayer only; turning off the last bell turns adhan alerts off and resets the bells to on. v23's message shows after each tap. | Mahdi's brief of 15 Dec 16:29, item 1, 15 Dec 2026 ("Merge and go on", 20:10) |
| D-S24-2 | The bells and the sound are saved with the settings (`settings.v1`, field `rem`, v23 defaults all on) and come in from a v23 backup. Closed-app phone reminders skip a prayer whose bell is off, the same as the pop-up in the app. | New saved setting OK'd with "Add closed-app alerts" (16:40), 15 Dec 2026 |
| D-S24-3 | «صوت التنبيه» turns off the app's own two-note chime, as in v23. The vibration stays. The phone's own notification sound with the app closed follows the phone's settings. | v23 `chime()` returns early when sound is off, 15 Dec 2026 |
| D-S24-4 | v23's 38 px ✓ and bell circles sit inside 48 px touch boxes (R04), and v23's 11.5 px labels are 13 px (R05, its wording not changed). | R04, R05, 15 Dec 2026 |
| D-S31-1 | v23's edge stretch (`pullable`) does not start on the menu's edge strip, an open sheet or menu, a slider or a row being held to move, so those drags keep working; everything else is v23's numbers. | Mahdi 16 Dec 2026 ("copy v23 as it is"), S31 |
| D-S30-1 | «وقتي» copies v23's plan exactly: its settings (bedtime, work hours and days, minutes and names of the 6 parts, and the pieces once moved) are saved as `plan.v1` and read from a v23 backup. Its blocks show on today's page under each time as «برنامج الوقت», counted in the day's numbers on that day only, as v23. | Mahdi, 15 Dec 2026 16:00 "Merge and build it" (step 4: the Waqti tab exactly as v23), the 16:29 brief item 9, 22:59 "Just copy v23 as it is". New saved data OK'd by those. |
| D-S27-1 | Home's alerts sit at the top of the first card («المتبقي اليوم»), with «افتحها», as in v23; the separate alerts card leaves Home (5 cards). «تقدّمي» keeps its alerts card. | Mahdi, 15 Dec 2026, 21:16, and his review report (H1–H5, H7, M2). |
| D-S27-2 | The sun or moon beside the bell is a picture of the time of day, as in v23 (it is not a switch). The header turns to v23's starry night sky after maghrib. | v23 `lsky`, copied. |
| D-SPLASH-1 | A cinematic opening animation at each launch (S23): emerald ground with a faint eight-pointed-star pattern, a golden light, gold dust in three depths, the mihrab emblem rising into place above the name, «منهاجي الإيماني» revealed right to left with a light sweep, the tagline «تعلم • قرب • اطمئن», a last halo, then a fade into Home (about 4.5 s). Plain CSS (transform and opacity), no library. Tap or back skips it. The Android opening screen and the page's first colour become the same emerald (`SPLASH.bg`), with no icon, so nothing jumps. | Mahdi, 15 Dec 2026, asked for it with depth and 3D-style motion. This is the one exception to R17's "page turns and card flips only", for the opening only; R17's reduced-motion part holds (a still last frame for 1.2 s). |
| D-SPLASH-2 | The emblem is our own vector drawing (arch, inner arch, eight-pointed star, crescent) until Mahdi's logo file is in the repo; then the logo replaces `Emblem` in `src/ui/Splash.tsx`, kept at its own proportions. Automated browsers skip the opening unless the address has `?splash`, so other screen tests are unchanged. | The logo image did not arrive with the request. |
| D-S25-1 | The Quran bookmark copies v23: the pressed bookmark button turns saffron, and the marked page hangs v23's saffron ribbon at its top (a drawn shape, no icon font). | Mahdi, 15 Dec 20:41: the mark icon showed font text; v23 is the source of truth (D-S22-4). |
| D-S25-2 | The Quran wird task (morning and evening) copies v23: its row, card and sheet show today's pages against the khatma target and «أكمل من صفحة N ‹», which opens the mushaf at the last page read, not the index. Other Quran links keep v23's own label with ‹. | Mahdi, 15 Dec 20:41: the button took him to the Quran page, not where he reads next. |
| D-S25-3 | A task opened from the list copies v23's sheet: its text, virtue and «تمّ بحمد الله» button (tap again to undo), or v23's counter for counted dhikr. Marking it done closes the sheet. | Mahdi, 15 Dec 20:41: the tapped task had no completion button. |
| D-S28-1 | The launcher icon is Mahdi's picture, cut into two adaptive layers (his green ground, his art inside the 66 dp safe zone), at the 5 phone densities; nothing is redrawn. The S13 star stays only as the one-colour icon for themed icons. A 512 × 512 store icon is kept in `docs/store/`. Two versions were shown; he chose the launcher icon without the words, art 66 dp wide. The store icon keeps the full design. | Mahdi, 15 Dec 2026, 20:53 (his picture), 21:38, and 22:16 ("Without the words"). |
| D-S28-2 | The in-app opening shows his picture without its words in place of our drawn emblem, at its own proportions (480 × 350), as D-SPLASH-2 planned. | D-SPLASH-2. |

## Libraries (each needs a reason and Mahdi's OK)
| Library | Why | Approved |
|---|---|---|
| react, react-dom | Screen toolkit (pick 2) | 14 Dec, with pick 2 |
| @vitejs/plugin-react | Lets Vite build React | 14 Dec, with pick 2 |
| @testing-library/react, jsdom | React's test tools: screen tests without a phone | 14 Dec, with pick 2 |
| typescript, vite, vitest, @playwright/test | Language, build, unit tests, phone-size browser tests | 12 Dec (kept) |
| @capacitor/* (core, cli, android, local-notifications) | Android app and phone reminders (core, android, local-notifications MIT; cli MIT, build only); versions 8.7.1 and 8.3.1 (D-S13-1) | Settled 12 Dec; packages OK'd 15 Dec ("Merge and add") |
| @capacitor/filesystem, @capacitor/share (and the helper @capacitor/synapse) | Backup file out of the phone by the share menu (MIT); versions 8.1.6 and 8.0.3 (D-S15-2) | 15 Dec ("Build it") |

## D-S29-1 · Tasbih press button colours as v23 (15 Dec 2026)
Mahdi said at 22:43 that the tasbih button is not as v23. The button and its track now use v23's own colours (lines 1114–1118), kept as nine new tokens in tokens.ts (orb*, track*) so rule 8 holds. The word «اضغط» is checked for contrast against the orb's light spot and body, where it sits; the orb's darker edge (4.46 : 1) is never behind it.

## D-GOLD-1 · Premium "gold line" icons on Home and prayer times (16 Dec 2026)
Mahdi asked at 06:50 for premium icons on Home and in prayer times, saw three styles drawn on the real Home (A gold line, B star tiles, C soft 3D, night and light) and picked "A Gold line" at 08:16. This is his own change on top of "copy v23 as it is": the 4 shortcut tiles become deep green with a thin gold frame and gold icons, and the prayer times card gets gold rings on its pictures, done circles and bells, a gold title and a faint gold frame; a prayer marked done fills with gold. The colours are eight new tokens (gl*) in tokens.ts, the same in both looks except the title and rings, which are a deeper gold by day so the title stays readable (4.5 : 1 on the card).

## D-TSB-1 · One press, one pulse on the tasbih button (16 Dec 2026)
Mahdi said at 10:23 that one press on the tasbih button sparkles twice. The app's general tap bounce left out a class the button no longer has (.tb-orb), so the button got the bounce as well as its own pulse, and the bounce ending cut the pulse short. As in v23 (line 2622 leaves .tsorb out), the button now gets only its pulse, and only the pulse's own end removes it.
## D-FLIP-1 · Card flip everywhere (16 Dec 2026)
Mahdi asked at 10:23 for every transition to be smooth with the card flip, and at 10:26 picked "Card flip everywhere" over keeping v23's mix. This is his own change on top of "copy v23 as it is". Every page change now turns like the Home cards (v23's done turn, `deckFlip`, lines 2659–2662, 0.76 s): the old page swells a little and turns edge-on on top, the new one turns in a little past flat and settles behind it. Going on (a later tab, or opening tasbih, Quran, the calendar, the Forty…) turns one way; going back turns the other way. Views that cover the screen (what is left today, a full-screen gallery view) turn in and turn out the same way. The turn lives in one place (`src/ui/flip.ts`), used by the Home cards and the pages alike. v23 does: the main pages roll on a 3D wheel (goView, line 2111, 0.6 s), full-screen pages grow from the tapped box (ovIn 0.44 s, ovOut 0.32 s), and the calendar opens as a widening window (openPT, 0.5 s); those three moves are replaced. Reduced motion still turns nothing off: the next page simply shows.

## D-DONE-1 · The done «الآن» card reads clearly day and night (16 Dec 2026)
Mahdi sent a picture of Home at 12:04 with every task of the morning done: the «الآن» card's text stayed dark brown, made for the saffron card, while the done card's ground turned dark in the night look, so the title and lines could not be read. The done card now takes the page's own colours inside the card (text in the page's ink, the main pill in ink with the card's colour as text, the tick in emerald), like v23's quiet done card (.ps.alt). A phone check seeds a morning with every task done and checks each line of the card at contrast 4.5 or more, in both looks, with pictures.

## D-LOOK-1 · Night from Maghrib until Fajr, and the open app changes look by itself (16 Dec 2026)
Mahdi asked at 11:13 whether the colours change between day and night. They did, with two faults: the night look and Home's moon ended at sunrise instead of Fajr, and an app left open only changed look after a tap. Now night runs from Maghrib until Fajr (as v23's isNightNow), and the app keeps one timer to the next of the two moments, plus a redraw when the phone wakes, so the look turns at Maghrib and at Fajr with no tap. The phone's own dark mode no longer gives the night look: see D-LOOK-2. Tests: unit tests for the hours and the switch; a phone check with pictures of every main screen in both looks and the switch at both moments.

## D-LOOK-2 · «تلقائي» follows the clock alone, not the phone's dark mode (16 Dec 2026)
Mahdi's phone picture at 12:04 showed the night look at noon with the sun in the sky. The app turned dark whenever the phone itself was in dark mode, even by day. v23's wantTheme makes «تلقائي» follow the time alone (night from Maghrib until Fajr), and Mahdi wants the day look by day, so the phone's dark mode is no longer read. Whoever wants the app dark all day picks «ليلي دائماً» in «برنامجي» › «المظهر». R16 still holds as one night palette, the same wherever it shows. Tests: a unit test that a phone in dark mode still shows the day look at 12:04, and the phone checks now ask for the night look through «ليلي دائماً» (tests/e2e/look.ts) instead of the phone's dark mode, which touches one line in 13 test files.
Added the same day, after Mahdi's 13:44 test (the location test app, built before this fix, still went dark by day): the Android shell now uses the light Android theme with the phone's forced dark turned off, instead of the theme that follows the phone's dark mode. So the phone can neither darken the page itself nor tell it "dark". Test: tests/unit/android-shell.test.ts checks the theme and that the app never reads the phone's dark mode.

## D-SKY-1 · The glowing sun and moon beside the bell (16 Dec 2026)
Mahdi asked at 12:10 for a good-looking sun at noon and moon at night, and picked «Glowing sun and moon» from 3 drawn designs at 12:37. The sun and moon beside the bell grow from 30 to 40 px. By day: a gold sun with a light shine and 12 rays that turn slowly, in a soft gold glow. At night: a cream crescent with two stars that twinkle and a small dot, in a soft silver glow. The glow sits behind and takes no room, so the header keeps its layout. Nothing moves with reduced motion. Nour tokens only. Which one shows still follows the look's clock. Tests: a unit test for the parts, and a phone check on the 3 sizes that the mark is bigger, clear of the bell and the city, with pictures.

## D-SPLASH-3 · New words on the opening page (16 Dec 2026)
Mahdi asked at 13:47 for the opening page's words to be «تعلم تقرب إطمئنان», and chose "Change them". The tagline under «منهاجي الإيماني» was «تعلم • قرب • اطمئن»; it is now «تعلم • تقرب • اطمئنان», with the same dots between the words. «اطمئنان» is written with a plain alif, the usual spelling of this word; if Mahdi wants it as he typed it («إطمئنان»), it is one word to change. Tests: the splash unit and phone tests check the new words, and the phone test still checks they are not cut off at any screen size.

## D-VER-1 · The version line in «برنامجي» (16 Dec 2026)
After the 13:37 test it was not clear which test app was on Mahdi's phone. The look card in «برنامجي» › «الصلاة والتنبيهات» now ends with one small line, «الإصدار 0.1.0 · بُني 16/12 13:52» («الإصدار», not «نسخة», which the backup card uses for a saved copy): the version from package.json and the moment the app was built, in Morocco time, set by vite.config.ts when the app is built. Each test app note names the moment to look for. No new library. Test: tests/unit/version.dom.test.tsx.

## D-LOC-1 · Prayer times follow where you are (16 Dec 2026)
Mahdi asked at 12:42 whether the app adapts to the user's town by itself, asked at 12:44 to add it to the plan, and at 13:02 said «Start building it», which is his OK for the one-time location permission and the new saved setting. Until now the times were for one of 11 Moroccan cities picked by hand. Now:
- On the phone app's first opening (or the first opening after this update), a sheet asks once: «استعمل موقعي» or «اختيار المدينة». In the browser nobody is asked; the switch is there for whoever wants it.
- «استعمل موقعي» asks the phone for its rough position (the WebView's own location, no new library), keeps it rounded to about 100 m as `geo:lat,lng` in `settings.city`, and sets `settings.where` to `auto`. A no, or no answer within 15 s, keeps the city list (`where: city`) and says so for 5 s.
- With «حسب موقعي تلقائياً» on (in «برنامجي» › «الصلاة والتنبيهات»), the app looks again when it opens or comes back to the front, at most every 10 minutes; a move of more than 25 km moves the times and the phone's reminders to the new place and says «حُدّثت أوقات الصلاة لـ …» for 5 s. While it is on, the city list is locked; off goes back to the list.
- The place shows by the nearest town's name within 15 km (the 11 cities plus 31 more Moroccan towns, for the name only), «قرب …» within 60 km, and «موقعي» farther away. The times are computed for the exact place with the same Moroccan method, so a town between two cities gets its own times.
- While the times follow the phone, Home says so: the pin turns gold and the city reads «… · حسب موقعك».
- Real phone, 16 Dec 13:37: Mahdi, in Mohammedia, saw the times stay on Marrakech. The location test app had no way to show why. Now the phone is asked first for a quick rough answer (15 s) and, when none comes (location off, or «improve accuracy» off), again with the GPS (30 s); a no is not asked twice. A failure says why in words he can act on (not allowed / location off / too long), in the message and under the switch.
- The place never leaves the phone and nothing is sent anywhere. For the Play data safety form: location is used on the phone only and not collected.
- Android: ACCESS_COARSE_LOCATION and ACCESS_FINE_LOCATION are declared because Capacitor's WebView asks for both together; on Android 12 and later the approximate one alone is enough.
v23 does: a city picked by hand from a list only. Tests: unit tests for the saved place, its name and distance, the phone's three answers and the settings; DOM tests for the question, a no, the city list, the browser, a move and a short move, and the switch; phone pictures on the 3 sizes.

## D-PREM-1 · The premium look: colours, light and depth (16 Dec 2026)
Mahdi sent the premium UX brief at 14:24 and answered «Build it» at 14:29 to the plan (Manhaji premium look plan.pdf) with its four picks: the premium palette replaces the green and saffron of 15 Dec; the opening page is about 2 seconds; the card flip stays on every screen; about 25 files change (his OK under rule 11). The work is on the branch feature/manhaji-premium-immersive-ux and is not merged until he approves the finished result.
Step 1, colours: deep emerald #063F35 (headers, opening page), forest green #0B5948 (buttons and links by day), dark ground #101C19 (night background), champagne gold #C6A66A (rings, icons, lines; buttons and links at night) and warm ivory #F7F4EC (day background, light text). Champagne gold on ivory reads at 2.1 : 1, too faint for words, so gold words by day use a deeper gold #7A5E2A (5.5 : 1); the 4.5 : 1 check on every text pair still runs (tests/unit/ui-tokens.test.ts). Depth: a thin light on each card's top edge, a soft gold light at the top of the emerald headers and of the page, and the headers' star lattice drawn in gold. The tasbih orb, the hold ring, the sparks and the saved-ayah glow follow the champagne gold. The reminders' icon colour and the one-colour app star follow the new gold and emerald; the app icon picture itself is unchanged. Nour tokens only; no new library.
v23 does: green and saffron. Tests: the contrast check for every text pair in both looks; a unit test for the five colours and the day gold rule; the phone checks with pictures in both looks.

## D-PREM-2 · One motion system (16 Dec 2026)
Step 2 of the premium look (D-PREM-1, Mahdi's «Build it»). Every length the app moves with now comes from MOTION in src/ui/tokens.ts, inside the brief's ranges: a press or tick 160 ms (120–180), a card 340 ms (250–380), a page change 460 ms (350–500), sheets, the side menu and toasts 360 ms (300–400), the first entrance of Home's cards 760 ms (650–850). The CSS reads them as --t-micro, --t-card, --t-page, --t-panel and --t-enter. The card flip stays on every page change (Mahdi's choice of 16 Dec), now 0.46 s in all instead of v23's 0.76 s; the done card's flip keeps its two halves of 380 ms. Only movement and fading are animated; long decorative loops (the sun's rays, the stars) are unchanged; with reduced motion nothing moves, as before (R17). No new library.
v23 does: lengths set one by one in each place, the page flip in 0.76 s. Tests: tests/unit/motion-system.test.ts checks each range, that the page turn, decks, sheets and menu use the system, and that reduced motion still stops everything.

## D-PREM-3 · The opening page in about 2 seconds (16 Dec 2026)
Step 3 of the premium look (Mahdi's pick 2 of the plan: about 2 seconds instead of 4.5). The same opening, in the new champagne gold: emerald ground, gold pattern and light, gold dust, Mahdi's emblem rising with a light sweep, «منهاجي الإيماني», the rule and «تعلم • تقرب • اطمئنان». Every part is now in place by 1.5 s, the fade into Home starts at 1.65 s and the opening is gone at 2 s (SPLASH_TIME). A tap or back still skips it; with reduced motion the still last frame shows for 0.9 s. Home is drawn underneath from the start, so the fade goes straight into it.
v23 does: no opening animation. Tests: unit tests for the new times and that every part of the opening ends before the fade; the phone check takes its picture once the tagline is in place.

## D-PREM-4 · Home and Today, premium motion (16 Dec 2026)
Step 4 of the premium look. Home: its first entrance plays once each time the app opens (not on every return to Home): the greeting, the «الآن» card, the 4 shortcuts and the cards rise and fade in one after another (0.76 s, 70 ms apart). While the opening page plays over Home, the entrance and the «الآن» ring wait, and start as the opening fades into Home (src/ui/opening.ts), so they are seen. As Home scrolls, the gold lattice and the sun or moon move slower than the page, for depth; this uses the phone's own scroll timeline, with no script and no re-render, and phones without it keep them still. Today: ticking a task makes the star spring into place and the row's edge turn gold; transitions only, so rows already done stay still when the page opens. The done card keeps its button, glow and flip. Nothing moves with reduced motion. No new library; content, order and hold-to-reorder unchanged.
v23 does: no entrance, no depth on scroll, a plain tick. Tests: tests/unit/premium-home.dom.test.tsx (entrance once, ring waits for the opening, CSS rules); phone checks with pictures.
