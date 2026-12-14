# S04 · Home — SPEC v1

Status: built · Group: 3 · Owner of the code: builder · Group OK from Mahdi: 14 Dec 2026 ("Merge all and start group 3")

## 1. Goal
The first screen: in one look the user sees where the day stands, what to do now, and reaches every part of the app.

## 2. Rules and behaviours it carries
- R04 taps at least 48 dp, R05 text at least 13 px, R06 contrast at least 4.5, R10 nothing cut off: e2e `home` at 360×560, 360×690 and 412×915, light and night, every Home card.
- R07 one count: the «الآن» card and «المتبقي اليوم» both count through `core/counts` (`tests/unit/today.test.ts`, `home.dom`).
- R12 useful first view: the «الآن» card and the first day card show real content on open (`home.dom`, e2e).
- R13 time words: the next-prayer line uses `nextPrayerWords`, never «0 د» (`home.dom`).
- R15 the Home column scrolls down; only the card deck moves sideways (e2e).
- «ذكر اليوم» text gets smaller (22 down to 16 px) until the card needs no scrolling, as v23's `fitCard`.
- R18 one timer only, to the next minute, stopped when the app is hidden or Home closes (`home.dom`).
- R21 right-to-left, Latin digits, a name on every button (`home.dom`).
- MK1.1 Home keeps its bottom bar and has no pull-out menu (`home.dom`, e2e).
- R03 a tap on «تمّ» or a prayer circle is saved at once, with a version number (`today.test`).

## 3. Screens
Top to bottom, as in v23 (`reference/v23/index.html` 482–558, 2395–2412, 2545–2556, 2861–2868, 1750–1765):
1. Greeting: «السلام عليكم ورحمة الله», the city, the hijri date and the day's date (ar-MA, Latin digits).
2. «الآن» card: «الآن · وقت <period>», the first act not done yet in this period (obligatory prayer first), «باقي x من y في هذا الوقت», the next prayer in words, a progress ring, and two buttons: «تمّ ✓» (or «افتح العدّاد» for a counted act, «عدّاد التسبيح» when all is done) and «المهام».
3. Round icons: المصحف, الأربعون, التسبيح, التقويم.
4. Deck «بطاقات اليوم», 5 cards:
   - «المتبقي اليوم»: what is left, period by period from now, and the button «ما لم أنجزه اليوم» (the full list comes in S05).
   - «صلواتي اليوم»: 5 circles (done, now, passed, coming), tap to mark; «x/5 · في المسجد y/5».
   - Quran: «افتح المصحف» (the last-reading line comes with the reader, S07).
   - Hadith of the day from the Forty (title and number «الحديث n من 42»), «اقرأ الحديث». As v23: the first hadith not read yet (reading marks come with S08, so it shows hadith 1 until then).
   - «ذكر اليوم»: one dhikr from the library chosen by the date, its virtue and source, buttons «عدّاد التسبيح» and «أذكار <الباب>».
5. Bottom bar: الرئيسية, ورد اليوم, المكتبة, تقدّمي, برنامجي. Pages not built yet open a simple page with the menu and «قيد الإنشاء».

Finding D-S04-1: spec v7 (10 Dec) says «8 أيقونات دائرية»; v23 shows 4 round icons plus the 5-tab bar, which together reach all 8 other pages. Built as v23; Mahdi can ask for 8.

## 4. Data it owns
- `day.<YYYY-MM-DD>`: the day's marks `{ [actId]: true | count }`, schemaVersion 1 (same shape as v23's day record, so the v23 import in S15 maps one to one).

## 5. Options
None new. City (Marrakech by default) and hijri offset (−1) are read from their defaults; a later step adds the setting.

## 6. Acceptance tests (written first)
- Unit: `tests/unit/today.test.ts`: today's acts from the schedule and day rules, units of a list, done marks, `nowTask` order (obligatory first), counts through `core/counts`, marks saved and read back.
- Screen: `tests/unit/home.dom.test.tsx`: greeting, «الآن» card, «تمّ» marks and moves to the next act, prayer circles, 5 deck cards, bar with no menu, next-prayer words, one timer cleaned up.
- E2E: `tests/e2e/home.spec.ts`: Home at the 3 sizes, light and night, each deck card checked (R04, R05, R06, R10), screen pictures; a tap on a prayer circle survives a reload.

## 7. Files it may touch
- `src/screens/home/**`
- `src/core/today.ts`
- `src/storage/day-marks.ts`
- `src/App.tsx`
- `tests/unit/today*`
- `tests/unit/home*`
- `tests/unit/app.dom*`
- `tests/e2e/home*`
- `docs/decisions.md`
- `docs/index.md`
- `src/ui/Deck.tsx` (the deck moves only its own track, so opening Home never scrolls the page down)
- `.gitignore` (the screen-pictures folder is only the top `screens/`, so `src/screens/` is kept)

## 8. Out of scope
Alerts and the bell (S12), the full «ما لم أنجزه اليوم» list, guided mode and auto-advance (S05), last Quran reading (S07), hadith reading marks (S08), settings, v23 data import (S15).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: Home shows only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. Home opens on «الآن»: the next act of this prayer time, what is left, and the next prayer in words.
2. «تمّ» marks the act and shows the next one; every tap is saved at once.
3. Five day cards you swipe: what is left today, today's 5 prayers, the Quran, the hadith of the day, the dhikr of the day.
4. Four round icons and the bottom bar reach every page; pages not built yet say so.
5. Checked at 3 phone sizes, day and night, with screen pictures before you merge.
