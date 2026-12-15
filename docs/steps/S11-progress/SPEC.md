# S11 · Progress (تقدّمي) — SPEC v1

Status: building · Group: 7 · Owner of the code: builder · Group go from Mahdi: 14 Dec 2026 ("Yes, merge and go on")

## 1. Goal
Show Mahdi how steady he is: the faith score of the last 7 days and today, today's percent by prayer time, the week or the month, his numbers, what the score is made of, and his tasbih. The page only reads what the other pages saved.

## 2. Rules and behaviours it carries
- «مقياس الإيمان» (v23 1626–1641 `iman`, `ILV`, `IMNOTE`): parts and weights kept from v23: the obligatory prayers on time 35, in the mosque 10, sunnah and adhkar 20, Quran 10, qada 10, steadiness 15 (the streak, full at 14 days). Today counts only the prayers whose time has come. Past days stop at the first saved day. A part with nothing to count yet is left out. The level words and the note under the parts are v23's, pulled by the extractor.
- The streak (v23 `streak`): days in a row with all five prayers; today counts once it is full.
- «اليوم» (v23 `pctOf`): the day's percent and each prayer time's done/total, through the one counting function (R07).
- Week or month: a bar for each day, today in gold, the average, the tasbih total, and the trend against the week before once it has 3 days (v23 `stats`).
- «أرقامي» (v23 `stats`): the five prayers and the mosque over the past days, qada prayers, khatma pages /604, today's tasbih, hadiths read /42.
- «عدّاد التسبيح»: each phrase's count for the week or month, biggest first («ذكر الساعة» for the hour dhikr), «افتح العدّاد».
- R08 numbers count up from 0 each time their card shows; R04, R05, R06, R10 at the 3 sizes, light and night; R15 only the deck moves sideways; R21 Latin digits; MK1.2 the pull-out menu.

## 3. Screens
One deck of six cards: 1 the faith score; 2 today; 3 week/month; 4 «أرقامي»; 5 the score's parts; 6 the tasbih.

## 4. Data it owns
None. It reads `day.*`, `tasbih.*`, `quran.day.*`, `quran.khatma`, `nawawi.read` and the personal programme. Content: `src/content/progress.json` (v23 `IMNOTE` and `ILV`, made by `tools/extract-content.mjs`).

## 5. Options
Week or month (not saved, opens on the week).

## 6. Acceptance tests
- Unit `tests/unit/progress.test.ts`: full day, streak, day percent, score parts and weights, today's due prayers, Quran from the mushaf, levels, «أرقامي», trend, tasbih.
- Screen `tests/unit/progress-page.dom.test.tsx`; `app.dom` (route).
- E2E `tests/e2e/progress.spec.ts` at 3 sizes, light and night, with screen pictures; ten saved days and a new user.

## 7. Files it may touch
- `src/screens/progress/**`, `src/core/progress.ts`
- `src/content/progress.json`, `src/content/index.ts`, `tools/extract-content.mjs`
- `src/App.tsx`
- `tests/unit/progress*`, `tests/unit/app.dom*`, `tests/e2e/progress*`
- `docs/steps/S11-progress/**`, `docs/decisions.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

## 8. Out of scope
The alerts list (S12, with the alerts), the coach card (after the MVP). See D-S11-2.

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. A faith score out of 100 for the last 7 days and today, with v23's weights.
2. Your streak of days with all five prayers.
3. Today's percent by prayer time, and your week or month as bars.
4. Your numbers: prayers, mosque, qada, khatma pages, tasbih, hadiths.
5. Nothing new is saved: the page only reads your days.
