# S09 · Calendar and prayer times (التقويم وأوقات الصلاة) — SPEC v1

Status: building · Group: 7 · Owner of the code: builder · Group go from Mahdi: 14 Dec 2026 ("Yes, merge and go on")

## 1. Goal
One page to see the hijri and Gregorian date, move through the week, see the special days (Ramadan, feasts, fasting days, Friday), count down to the next prayer and read the prayer times of today or of any other day.

## 2. Rules and behaviours it carries
- The top of the page: the hijri date in full and the Gregorian date of the chosen day, «الأسبوع السابق» and «الأسبوع التالي», and a strip of 7 days (weekday, day, hijri day) with today marked and a dot under days that have a special day other than a weekday one (v23 `renderPT`).
- Moving a week chooses the same place in the new week; tapping a day chooses it; «العودة إلى اليوم» comes back to today (`calendar.test`, `calendar-page.dom`).
- Special days, exactly as v23 `special()`: Ramadan; Eid al-Fitr; the ten days of Dhu al-Hijja; Arafah; Eid al-Adha; the days of Tashreeq; the hijri new year; Tasu'a; Ashura; the white days (13–15, never in Ramadan or on a feast day); Monday and Thursday (never in Ramadan or on a feast day); Friday. The lines come from `src/content/special-days.json`, copied from v23 by the extractor; none is typed by hand (R19).
- Today: «الصلاة القادمة» with the time left in words and the adhan time (R13: never «0 د»), the city, then Fajr, sunrise, Dhuhr, Asr, Maghrib, Isha and the night period, each with its time, whether the prayer was marked («صُلّيت», «لم تُسجَّل», «حان الآن») and what is left of its tasks; a row opens that period in «ورد اليوم». Counts come from `core/counts` (R07).
- Another day: its six times (Dhuhr is «الجمعة» on a Friday) and v23's note that the hijri date is computed and can differ by one day.
- The countdown changes once a minute and never while the app is hidden (R18).
- R04, R05, R06, R10 at the 3 sizes, light and night; R09 dots; R12 the first card shows the next prayer (today) or the day's special days and times; R15 only the deck moves sideways; R21 Latin digits; MK1.2 the pull-out menu; back goes to Home.

## 3. Screens
As v23 (`reference/v23/index.html` 1148–1152 view, 2407–2420 today, 2569–2594 calendar):
1. Top (not in a card, so 7 days of 48 dp fit on a 360 px phone): ‹ hijri date / Gregorian date ›, the 7-day strip.
2. Deck of cards: (a) today: next prayer and the special days; another day: its special days, «العودة إلى اليوم» and the note; (b) Fajr, sunrise, Dhuhr; (c) Asr, Maghrib, Isha (and the night period today) with the note on the times.
3. Home's prayers card gets v23's «التقويم ‹» button.

## 4. Data it owns
No new saved record. Content: `src/content/special-days.json` (13 lines, made by `tools/extract-content.mjs` from v23 lines 2572–2586).

## 5. Options
None. The city, the minutes per prayer and the hijri correction are set in «الصلاة والتنبيهات» (with برنامجي, S10); until then Marrakech, no extra minutes and the Morocco correction (D-S01-2).

## 6. Acceptance tests (written first)
- Unit `tests/unit/calendar.test.ts`: special days for each rule, never fasting lines in Ramadan or on feasts, the dot, the week strip and its moves, the next prayer after Isha, the rows' states.
- Screen `tests/unit/calendar-page.dom.test.tsx`: today's view (next prayer, rows, states, counts that match «ورد اليوم»), a row opens the period, the week moves, another day's times with «الجمعة», back to today, back to Home, names on buttons and Latin digits.
- Screen: `app.dom` (route «التقويم»), `home.dom` (the «التقويم ‹» button).
- E2E `tests/e2e/calendar.spec.ts`: today and another day at 3 sizes, light and night (R04, R05, R06, R10), every card fits with no scrolling; screen pictures.

## 7. Files it may touch
- `src/screens/calendar/**`
- `src/core/calendar.ts`
- `src/content/special-days.json`
- `src/content/index.ts`
- `tools/extract-content.mjs`
- `src/ui/clock.ts`, `src/ui/index.ts` (the minute clock, moved from Home so two screens share it)
- `src/App.tsx`
- `src/screens/home/Home.tsx`, `src/screens/home/DayCards.tsx`, `src/screens/home/home.css`
- `tests/unit/calendar*`
- `tests/unit/app.dom*`
- `tests/unit/home.dom*`
- `tests/e2e/calendar*`
- `docs/steps/S09-calendar/**`
- `docs/decisions.md`
- `docs/index.md`
- `docs/plan.md`
- `docs/factory-log.md`

## 8. Out of scope
The settings «الصلاة والتنبيهات» (city, minutes per prayer, hijri correction: S10); adhan bells and alerts (S12, S14); eve reminders (S12).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. One page with today's hijri and Gregorian date and a strip of 7 days you can move week by week.
2. Special days marked: Ramadan, the feasts, Arafah, Ashura, the white days, Monday and Thursday fasting, Friday.
3. Today: time left until the next prayer, then each prayer with its time and whether you marked it.
4. Any other day: its prayer times.
5. Checked at 3 phone sizes, day and night, with screen pictures.
