# S10 · Library and My programme (المكتبة · برنامجي) — SPEC v1

Status: building · Group: 7 · Owner of the code: builder · Group go from Mahdi: 14 Dec 2026 ("Yes, merge and go on")

## 1. Goal
Let Mahdi shape his own day: browse the library of adhkar and add one to a prayer time, add his own dhikr, switch off or recount the acts of the fixed programme, and set the city, the hijri correction, each prayer's minutes and the colours. Every page then reads the same personal programme.

## 2. Rules and behaviours it carries
- «مكتبة الأذكار» (v23 707–713, 2784–2800): 16 categories, four to a card, with their goal and «N أذكار وأعمال، n في برنامجك»; a category opens on its intro, then one dhikr per card (its text, how many times, its virtue with source); «أضف إلى برنامجي» asks «في أي وقت تريد هذا الذكر؟» and adds it to that prayer time once (times already chosen are greyed); «في X ✓» with a remove button; search by any word, without tashkeel or alif forms (v23 `norm`), «لا نتائج» when nothing matches.
- «برنامجي» › «أذكاري وبرنامجي» (v23 1918–1975, 2205–2226, 2882–2903): your own dhikr in two cards (1. a ready text from v23's list or your own words; 2. how many times and when: after chosen prayers, at an hour, morning, evening or before sleep), with v23's checks («اختر ذكراً أو اكتبه أولاً.», «اختر صلاة واحدة على الأقل.», «اختر الساعة.»), edit, delete and an on/off switch. Then each prayer time's acts: a switch for each (never for an obligatory prayer: «فرض»), the count for counted acts (1–1000), the library adhkar you added with «إزالة», and «أضف ذكراً لهذا الوقت من المكتبة».
- «برنامجي» › «الصلاة والتنبيهات» (v23 800–803): the city (v23's list), the hijri correction (−2 to +2 days), each prayer's minutes (−60 to +60, sunrise included) with the time it gives, and the colours (by the sun, always light, always night). The calendar's notes point here again, and its page head has a «الصلاة والتنبيهات» button (closes D-S09-4).
- One personal programme for every page: Home, «ورد اليوم», the calendar and the counter read `personalSchedule` and the saved settings, so the counts agree (R07).
- Nothing is lost when a part of a saved record is wrong: each part is checked and the rest kept (R03).
- R04, R05, R06, R10 at the 3 sizes, light and night; R15 only the deck moves sideways; R21 Latin digits; MK1.2 the pull-out menu; back closes the open view first, then goes to Home.

## 3. Screens
1. «مكتبة الأذكار»: search box (and «كل الفئات» inside a category), then a deck: category cards; or a category's intro and its adhkar; or search results.
2. «برنامجي»: two tabs, then a deck. Tab 1: your dhikr, the two form cards while adding, each prayer time (split into cards of five rows). Tab 2: city and hijri date; Fajr, sunrise, Dhuhr; Asr, Maghrib, Isha; colours.

## 4. Data it owns
Two new saved records, schemaVersion 1, named after v23's so the v23 import (S15) maps one to one:
- `prog.v1` `{ hidden, n, added, my }`: acts switched off (v23 `S.hidden`), your counts (v23 `cfg.n`), library adhkar added to a prayer time (v23 `S.custom`), your own dhikr (v23 `cfg.my`).
- `settings.v1` `{ city, hoff, off, look }`: v23 `cfg.city`, `cfg.hoff`, `cfg.off`, `cfg.look`.
Content: `src/content/programme.json` (v23's ready texts `MYPRE` and «متى؟» words `WHEN`, made by `tools/extract-content.mjs`).

## 5. Options
Those above. Defaults are v23's: Marrakech, the Morocco correction (D-S01-2), no extra minutes, colours by the sun.

## 6. Acceptance tests
- Unit `tests/unit/programme.test.ts`: hide (never a fard), counts, adding library adhkar, your own dhikr in its period, v23's checks, search letters, both records saved, loaded and cleaned.
- Screen `tests/unit/library-page.dom.test.tsx`, `tests/unit/programme-page.dom.test.tsx`; `app.dom` (routes).
- E2E `tests/e2e/library.spec.ts`, `tests/e2e/programme.spec.ts` at 3 sizes, light and night, with screen pictures; an added library dhikr shows in «برنامجي»; the hijri correction moves the calendar.

## 7. Files it may touch
- `src/screens/library/**`, `src/screens/programme/**`
- `src/core/programme.ts`, `src/storage/programme.ts`
- `src/content/programme.json`, `src/content/index.ts`, `tools/extract-content.mjs`
- `src/App.tsx`
- `src/screens/home/Home.tsx`, `src/screens/today/Today.tsx`, `src/screens/tasbih/Tasbih.tsx`, `src/screens/calendar/Calendar.tsx` (take the settings and the personal programme)
- `tests/unit/programme*`, `tests/unit/library-page*`, `tests/unit/app.dom*`, `tests/unit/calendar-page*`
- `tests/e2e/library*`, `tests/e2e/programme*`, `tests/e2e/home*` (the bar's «المكتبة» now opens the real page)
- `docs/steps/S10-library/**`, `docs/decisions.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

## 8. Out of scope
«وقتي» (sleep and work plan), «المساعد» (AI, after the MVP), the qada card, the daily Nawawi task (D-S08-4), the Quran bedtime page, alerts and adhan sounds (S12), backup and the v23 import (S15). See D-S10-3.

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. A library of 16 themes of adhkar; add any dhikr to the prayer time you choose.
2. Add your own dhikr: pick or write it, how many times, and when.
3. Switch off any act you don't want (never a fard prayer) and change how many times.
4. Set your city, the hijri day, each prayer's minutes and the colours.
5. Every page follows your programme. Two new saved records need your OK.
