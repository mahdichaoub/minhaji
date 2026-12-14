# S06 · Tasbih and hour dhikr (عدّاد التسبيح وذكر الساعة) — SPEC v1

Status: building · Group: 5 · Owner of the code: builder · Group go from Mahdi: 14 Dec 2026 ("keep building", then "Merge all and continue")

## 1. Goal
A tasbih counter that fits one phone screen, with a daily goal and a 7-day streak, and the hour dhikr: between the prayers, each hour has its own dhikr to say 100 times, counted in the tasbih or from «ورد اليوم».

## 2. Rules and behaviours it carries
- MK «Hour dhikr counter: 100 per hour slot, also a tasbih category» (v23): from Fajr to bedtime (22:30), outside the prayer blocks, the day is cut into 60-minute slots; each slot shows the next dhikr of the hour list (`adhkar.json` `hour_dhikr`), target 100 (`tasbih.test`, `tasbih-page.dom`).
- v23 gap closed: fast taps on the orb all count (`tasbih-page.dom`, e2e).
- v23 gap closed: «ما لم أنجزه اليوم» shows the hour dhikr while its slot is open and not done; a tap opens the tasbih on it (`today-page.dom`).
- Daily goal (100, 300, 500, 1000, 3000; default 1000) over all tasbih and hour dhikr of the day; the 7 days of the week with a ✓ where the goal was met; the streak of days in a row (`tasbih.test`).
- Sets: range 33, 100 or 1000 (default 100); «المجموعة» counts sets; reset starts the set from 0 without losing the day's count (as v23).
- Vibration on each tap (on by default, can be turned off); a longer one at the end of a set, and a message when a set, the hour's 100 or the day's goal is reached.
- R03 every tap saved at once; R04, R05, R06, R10 at the 3 sizes, light and night; R12 the page fits one screen (sizes by height, nothing scrolls at 360×560); R17 no motion with reduced motion; R18 no timer of under one minute (v23's seconds stopwatch is left out); R21 a name on every button, Latin digits.
- MK1.2 the page has the pull-out menu; back returns Home.

## 3. Screens
As v23 (`reference/v23/index.html` 1126–1146 tasbih view, 2497–2520 its logic, 2564 week, 1689–1699 hour slot and card, 1745 hour card in the list):
1. Tasbih page «عدّاد التسبيح» (menu, back): a line «المجموعة n · المدى r»; the phrase being counted as a button that opens a sheet to choose (the hour dhikr first while its slot is open, then the 8 phrases); the big orb with the count of the set and a ring; «هدف اليوم: x من g» with a ring; the 7 days and the streak line; «"phrase" اليوم: n · كل الأيام: N»; a bar: reset, range, goal, vibration, statistics (opens Progress, S11 placeholder).
2. Hour dhikr in the list of «ورد اليوم»: at the top while a slot is open: «ذكر هذه الساعة», the dhikr, its virtue and source, a small counter n of 100, and «المسبحة» which opens the tasbih on it.
3. «ما لم أنجزه اليوم»: one row «ذكر هذه الساعة · n من 100» in the current section while the slot is open and not done.

Home links: the «التسبيح» icon, the menu and the dua card's «عدّاد التسبيح» open the page.

## 4. Data it owns
- New record per worship day `tasbih.<YYYY-MM-DD>`: `{ tsb: { [phraseIndex]: count }, hz: count, hzs: { [slot]: count }, off: { [key]: count } }`, schemaVersion 1. Same parts as v23's day record (`tsb`, `hz`, `hzs`) so the v23 import (S15) maps one to one; `off` is v23's set reset point for the day.
- New record `opt.tasbih`: `{ phrase, range, vibrate, goal }`, schemaVersion 1. Missing = phrase 0, range 100, vibration on, goal 1000 (v23's defaults).
- Content: `adhkar.json` gains `tasbih` (the 8 phrases), copied by `tools/extract-content.mjs` from v23 line 2497.

## 5. Options
Range, daily goal, vibration and the chosen phrase, kept for next time.

## 6. Acceptance tests (written first)
- Unit `tests/unit/tasbih.test.ts`: hour slot (before Fajr, in a prayer block, between prayers, after bedtime, Friday's longer Dhuhr), hour dhikr of a slot, day total, set and range numbers, week ✓ and streak, the records and their defaults.
- Screen `tests/unit/tasbih-page.dom.test.tsx`: every tap counts and is saved, set and reset, range and goal cycle, vibration switch, phrase sheet, hour dhikr mode counts into the hour, the week row.
- Screen `tests/unit/today-page.dom.test.tsx`: the hour card shows in the list during a slot, its counter counts, «المسبحة» opens the tasbih; the row in «ما لم أنجزه».
- E2E `tests/e2e/tasbih.spec.ts`: the page at 3 sizes, light and night (R04, R05, R06, R10), fits one screen (R12), 50 fast taps = 50, a count survives a reload, the hour card in «ورد اليوم»; screen pictures.

## 7. Files it may touch
- `src/screens/tasbih/**`
- `src/screens/today/**`
- `src/core/tasbih.ts`
- `src/storage/tasbih.ts`
- `src/content/index.ts`
- `src/content/adhkar.json`
- `src/content/schedule.json`
- `src/content/library.json`
- `tools/extract-content.mjs`
- `src/App.tsx`
- `tests/unit/tasbih*`
- `tests/unit/today*`
- `tests/unit/app.dom*`
- `tests/e2e/tasbih*`
- `tests/e2e/today*`
- `docs/decisions.md`
- `docs/index.md`

## 8. Out of scope
Hour reminders and their sound with the app closed or open (S12, S14), the statistics page (S11: the button opens its placeholder), v23's seconds stopwatch (R18), beads sliding round the orb (a ring fills instead; motion stays calm).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. A tasbih counter on one screen: tap the big circle, every tap counts, even fast ones.
2. Choose what you count (8 dhikr, or this hour's dhikr), sets of 33, 100 or 1000.
3. A daily goal with the 7 days of the week and your streak of days in a row.
4. Each hour between the prayers has its dhikr ×100, shown at the top of «ورد اليوم» and in «ما لم أنجزه».
5. Checked at 3 phone sizes, day and night, with screen pictures.
