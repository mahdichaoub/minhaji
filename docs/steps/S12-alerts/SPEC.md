# S12 · Alerts inside the app, eve reminders — SPEC v1

Status: building · Group: 8 (Android and your data) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("Merge and go on", answering "merge PR 17, then start group 8")

v23 source (reference only): `alerts()` (line 1610), the alerts list `alHTML` (1621), the bell (2192), the day's messages `evToday` / `checkEvents` (2954–2959), the pop-up `alertNow` (2960) and the hour dhikr `checkSlot` (1702).

## 1. Goal
The app tells you what needs you: a bell on Home with a count and the full list, an alerts card in the Home and «تقدّمي» decks, and a short pop-up message at each adhan, 30 minutes before a prayer's time ends, at your own timed dhikr and at each hour's dhikr. Nothing saved changes shape.

## 2. Rules and behaviours it carries
- The alerts, in this order (danger, then warnings, then the good word), as in v23:
  - Prayers not marked yesterday (danger), with «إن الله يحب التوابين» (MK2.1).
  - The faith score under 40 (danger) or under 60 (warning), once two past days count.
  - The week down 15 points or more against the week before (warning).
  - The latest prayer whose adhan was more than an hour ago and is not marked (warning), with «سجّلها الآن» that opens «الورد» at that prayer.
  - The eve: tomorrow is Friday (MK2.2, MK2.3), or a fasting day — Monday, Thursday or a white day — never in Ramadan or a feast (MK2.4, MK2.5). They go right after the danger alerts.
  - Nothing needs you and the score is 60 or more: a good word.
- Every alert text comes from v23 through the extractor (`tools/extract-content.mjs` → `src/content/alerts.json`); none is typed by hand.
- The pop-up message (v23 `alertNow`): at each adhan (with your own dhikr units left in that period, or «الصلاة على وقتها»), at each timed dhikr of «برنامجي», 30 minutes before the end of Fajr, Dhuhr, Asr and Maghrib's time when the prayer is not marked, and at each new hour's dhikr (with «ذكرت الله», which counts it). It plays a short chime, vibrates, and hides after 20 seconds (15 for the hour). It shows only while the app is open; reminders with the app closed are S14.
- R04 taps 48, R05 text 13, R06 contrast 4.5, R10 nothing cut at 360 × 560, R15 only card decks move sideways, R17 no motion on the pop-up, rule 8 colours in tokens only, RTL.

## 3. Screens
Home (bell in the teal header, alerts card second in the deck), «تقدّمي» (alerts card second, after the faith score), the alerts sheet, the pop-up over every page.

## 4. Data it owns
None. It reads the day marks, the tasbih day and «برنامجي». The hour pop-up's «ذكرت الله» adds to the tasbih day as the counter already does.

## 5. Options
None new. v23's switches (adhan alerts on or off, one per prayer, the sound) need new saved fields, so they are held for Mahdi (D-S12-3).

## 6. Acceptance tests
- Unit `tests/unit/alerts.test.ts` (new): MK2.1–MK2.5, the not-marked prayer, the score levels, the trend, the order, the adhan message, the timed dhikr, the "time ends" message, which message is due.
- Unit `tests/unit/alerts.dom.test.tsx` (new): the bell and its sheet, «سجّلها الآن», the card second on Home and «تقدّمي», the pop-up and «حسناً», the 20-second hide.
- E2E `tests/e2e/alerts.spec.ts` (new), 3 sizes, light and night, with screen pictures: the bell, the Home card, the sheet, the «تقدّمي» card, the Asr pop-up.
- Existing specs keep passing; the ones that turned cards a fixed number of times now turn until the card they want is on show.

## 7. Files it may touch
- `tools/extract-content.mjs`, `src/content/**`
- `src/core/alerts.ts`, `src/screens/alerts/**`, `src/screens/home/**`, `src/screens/progress/**`, `src/App.tsx`
- `tests/unit/**`, `tests/e2e/**`
- `docs/steps/S12-alerts/**`, `docs/decisions.md`, `docs/acceptance.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

About 22 files, all listed here (rule 11).

## 8. Out of scope (held, for Mahdi to decide)
- On/off switches for the alerts and the sound: new saved fields (D-S12-3).
- Phone notifications with the app closed: S14, after the Android shell (S13).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Tester runs checks and takes screen pictures. 4. Reviewer.

## 5-line summary for Mahdi
1. A bell on Home shows how many things need you; tap it for the full list.
2. Missed prayers, a low score, a falling week, a prayer not marked: each says what to do.
3. The night before Friday or a fasting day, a reminder.
4. A short message pops up at each adhan, before a prayer's time ends, and at each hour's dhikr.
5. Nothing saved changes. On/off switches wait for your OK.
