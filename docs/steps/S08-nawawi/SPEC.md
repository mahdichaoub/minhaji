# S08 · The 40 Nawawi (الأربعون النووية) — SPEC v1

Status: building · Group: 6 · Owner of the code: builder · Group go from Mahdi: 14 Dec 2026 ("Merge pr 10 and start group 6")

## 1. Goal
Read the 42 hadiths of Imam an-Nawawi one by one, with today's hadith first, a long hadith spread over cards (1/3, 2/3…), «قرأتُ هذا الحديث» on the last card, and your progress kept.

## 2. Rules and behaviours it carries
- MK9.2 the Forty opens with the first hadith: on a fresh start, «حديث اليوم» at the top of the index is hadith 1, and a hadith page opens on its first card (`nawawi-page.dom`, e2e).
- Today's hadith, as v23 `nwToday`: the hadith you read today if there is one, otherwise the first one not read yet, and once all 42 are read, one by the date (`nawawi.test`).
- «قرأتُ هذا الحديث» marks it read; pressing again («✓ قرأته، بارك الله فيك، اضغط للتراجع») takes it back. Reading the 42nd says «أتممت الأربعين النووية كاملة، بارك الله فيك» (`nawawi.test`, `nawawi-page.dom`).
- A hadith longer than one card is split over cards that each fit the screen, with «1/3» on each; the title and number are on the first card, «قرأتُ هذا الحديث» and the previous / index / next buttons on the last (e2e at 3 sizes).
- The last hadith opened is kept; Home's hadith card offers «تابع: الحديث n» when it is not today's (`home.dom`).
- Home's hadith card shows today's hadith and opens it; after it is read it says «قرأت حديث اليوم ✓» (`home.dom`).
- R03 saved at once; R04, R05, R06, R10 at the 3 sizes, light and night; R12 never a blank first view; R15 the index scrolls down, only a hadith's cards move sideways; R21 Latin digits; MK1.2 the page has the pull-out menu; back goes from a hadith to the index, then Home.

## 3. Screens
As v23 (`reference/v23/index.html` 2844–2860 index and hadith cards, 2932–2951 data, today's hadith and the read mark, 2865 Home card):
1. Index «الأربعون النووية»: progress card «تقدّمك في الأربعين» n / 42 with a bar and v23's one-line note; «حديث اليوم» (or «راجع» when all are read) with its number and title; the 42 rows (number, title, «✓ قرأته» or «لم تقرأه بعد»).
2. Hadith: cards that move sideways; the first holds the title and «الحديث n من 42 · الأربعون النووية»; the text is split by what fits; the last holds «قرأتُ هذا الحديث» and «السابق», «الفهرس», «التالي».

## 4. Data it owns
New records, all schemaVersion 1, named after v23's so the v23 import (S15) maps one to one:
- `nawawi.read` `{ r: number[] }`: the hadiths read (v23 `nw.r`).
- `nawawi.last` `{ n, t }`: the last hadith opened (v23 `nwl`, `su`).
- `nawawi.day.<YYYY-MM-DD>` `{ n }`: the hadith read as today's on that worship day (v23 `nw_day`, `nwn`).
- Content: `src/content/nawawi.json` as it is (42 hadiths, title and text). No text is typed by hand.

## 5. Options
None. v23's «حديث كل يوم» task in «ورد اليوم» and its setting come with «برنامجي» (S10).

## 6. Acceptance tests (written first)
- Unit `tests/unit/nawawi.test.ts`: today's hadith (unread first, today's read one kept, by date when all are read), mark and unmark, the 42nd, the split of words into cards with a measure, the records with broken values.
- Screen `tests/unit/nawawi-page.dom.test.tsx`: fresh index with hadith 1 as today's; opening a row; read and undo; previous, index, next; the last hadith kept; back to the index; the 42nd; names on buttons and Latin digits.
- Screen: `app.dom` (route `nawawi:<n>`), `home.dom` (card shows and opens today's hadith, «تابع», «قرأت حديث اليوم ✓»).
- E2E `tests/e2e/nawawi.spec.ts`: index and a long hadith over cards at 3 sizes, light and night (R04, R05, R06, R10), every card fits with no scrolling; read and reload; screen pictures.

## 7. Files it may touch
- `src/screens/nawawi/**`
- `src/core/nawawi.ts`
- `src/storage/nawawi.ts`
- `src/App.tsx`
- `src/screens/home/DayCards.tsx`
- `src/screens/home/Home.tsx`
- `src/screens/home/home.css` (two buttons on the hadith card)
- `tests/unit/nawawi*`
- `tests/unit/app.dom*`
- `tests/unit/home.dom*`
- `tests/e2e/nawawi*`
- `docs/steps/S08-nawawi/**`
- `docs/decisions.md`
- `docs/index.md`
- `docs/plan.md`
- `docs/factory-log.md`

## 8. Out of scope
The «حديث كل يوم» task in «ورد اليوم» and its on/off and time (S10 with «برنامجي»); «أحاديث قرأتها» on Progress (S11); explanations of the hadiths (not in the MVP); the v23 import (S15).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. The 42 hadiths of Imam an-Nawawi, with today's hadith at the top, starting with hadith 1.
2. A long hadith is spread over cards that each fit the screen (1/3, 2/3…).
3. «قرأتُ هذا الحديث» on the last card; your progress n / 42 is kept.
4. Home shows today's hadith and offers to continue the last one you opened.
5. Checked at 3 phone sizes, day and night, with screen pictures.
