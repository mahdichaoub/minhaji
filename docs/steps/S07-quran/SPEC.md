# S07 · Quran reader, bookmarks and khatma (المصحف والعلامة والختمة) — SPEC v1

Status: building · Group: 6 · Owner of the code: builder · Group go from Mahdi: 14 Dec 2026 ("Merge pr 10 and start group 6")

## 1. Goal
Read the Quran page by page (604 Madani pages, offline), in a cream or night look, with «الله» in red, a bookmark you set with a 2-second hold on an ayah, a return to the exact place you left, and a khatma with a daily target of pages.

## 2. Rules and behaviours it carries
- MK9.1 the Quran opens offline (the text is in the app, loaded only when the page opens); a 2-second hold on an ayah saves the place (`quran-page.dom`, e2e).
- v23 gap closed (must-keep): the Quran resumes at the exact place, the ayah of the bookmark or the first ayah you were reading on the last page, not the first ayah of the page (`quran.test`, `quran-page.dom`).
- New (acceptance): khatma target. Pick 15, 30, 60, 90, 180 or 365 days (default 30); the page shows «قرأت اليوم n صفحة من t» where t = pages left ÷ days left, as v23 (`quran.test`).
- A page counts as read with «قرأتُ هذه الصفحة», or after 25 seconds on it with the screen on (v23). Pressing again takes it back. At 604 the khatma is complete, its count goes up and a new one starts (`quran.test`).
- Quran links on «ورد اليوم» cards open the Quran at that surah and ayah (closes D-S05-5) (`today-page.dom`).
- Home's Quran card shows the last reading and today's pages (`home.dom`).
- R03 every change saved at once; R04, R05, R06, R10 at the 3 sizes, light and night, cream and night page; R12 the first view shows the page or the index, never a blank; R15 the index scrolls down, only the pages move sideways; R17 no slide with reduced motion; R18 the only timer is the 25-second page timer, stopped when you leave the page or the screen goes off; R21 a name on every button, Latin digits outside the mushaf page.
- MK1.2 the page has the pull-out menu; back goes from a page to the index, then Home.

## 3. Screens
As v23 (`reference/v23/index.html` 2442–2495 reader and index, 2537–2541 «الله» in red and page fit, 2084–2095 the 2-second hold, 2913–2931 khatma, 2232–2250 actions, 1155 header):
1. Index «المصحف»: khatma card (ختمتي, n / 604 with a bar, «قرأت اليوم n صفحة من t · لتختم في d يوماً», the 6 durations, «ابدأ ختمة جديدة» with a second tap to confirm); the page look (كريمي / ليلي) and «لفظ الجلالة بالأحمر»; two cards «آخر قراءة» (or «ابدأ القراءة») and «العلامة»; tabs السور / الأجزاء; «اذهب إلى صفحة (1 – 604)» and surah search on the surahs tab; each surah or juz is a card row with its page.
2. Page: header with the surah and juz; surah banner (order and number of ayat) and the basmala (except surahs 1 and 9, taken from the data file); ayat with their number in a medallion (Arabic-Indic digits, as a printed mushaf); «الله» and its forms in red when on; the page number at the foot. The text size fits the page (A− and A+ from 18 to 40); when it cannot fit, the page scrolls down. Swipe or ‹ › for the next page.
3. Bar under the page: previous, «صفحة n · الجزء j · ختمة p%» (opens the index), «قرأتُ هذه الصفحة», bookmark this page, cream/night, next.

## 4. Data it owns
New records, all schemaVersion 1, named after v23's so the v23 import (S15) maps one to one:
- `quran.mark` `{ s, a, pg, t }`: the bookmark (v23 `qpos`).
- `quran.last` `{ pg, s, a, n, t }`: the last page, the first ayah you were reading on it, the surah name for Home (v23 `qlast`, `qlt`, `qln`).
- `quran.khatma` `{ b, n, st }`: 604 characters of 0/1 (page read in this khatma), khatmas completed, start day (v23 `qk`).
- `quran.day.<YYYY-MM-DD>` per worship day `{ pg: number[], pk: number }`: pages read that day and how many were new to the khatma (v23 `qpg`, `qpk`).
- `opt.quran` `{ theme, red, size, days }`: cream or night, «الله» in red, text size, khatma days (v23 `qth`, `qred`, `qfs`, `cfg.kd`). Missing = cream, red on, 26, 30 days.
- Content: `src/content/quran-words.json` (the forms of «الله» and «الرحمن» v23 colours red), copied by `tools/extract-content.mjs` from v23 line 2537. The Quran text, pages and juz stay in `quran.json` (S02).

## 5. Options
Page look, «الله» in red, text size and khatma days, kept for next time in `opt.quran`.

## 6. Acceptance tests (written first)
- Unit `tests/unit/quran.test.ts`: page of an ayah, juz of a page, what a page holds (surah starts, basmala rules), surah search, link to place, «الله» words, khatma count, target, mark read and unread, the full khatma, the records and their defaults.
- Screen `tests/unit/quran-page.dom.test.tsx`: opens on the index when nothing is saved; opens at the bookmark when it is newer, else at the last page; a hold of 2 s on an ayah sets the bookmark and a short tap does not; «قرأتُ هذه الصفحة» and its undo; 25 s on a page marks it; next and previous; go to page; search; theme and red switches; khatma duration and the new-khatma confirm.
- Screen: `app.dom` (route with surah and ayah), `home.dom` (last reading), `today-page.dom` (Quran link).
- E2E `tests/e2e/quran.spec.ts`: index and page at 3 sizes, light and night, cream and night page (R04, R05, R06, R10); a hold saves the place and a reload returns to it; screen pictures.

## 7. Files it may touch
- `src/screens/quran/**`
- `src/ui/icons.tsx` (the bookmark icon)
- `src/core/quran.ts`
- `src/storage/quran.ts`
- `src/content/index.ts`
- `src/content/quran-words.json`
- `tools/extract-content.mjs`
- `src/App.tsx`
- `src/screens/home/DayCards.tsx`
- `src/screens/home/Home.tsx`
- `src/screens/today/TaskCards.tsx`
- `src/screens/today/Today.tsx`
- `tests/unit/quran*`
- `tests/unit/app.dom*`
- `tests/unit/home.dom*`
- `tests/unit/today-page*`
- `tests/e2e/quran*`
- `docs/steps/S07-quran/**`
- `docs/decisions.md`
- `docs/index.md`
- `docs/plan.md`
- `docs/factory-log.md`

## 8. Out of scope
The hadith and dua tabs of v23's index (Nawawi is S08, duas are the library in S10), the khatma numbers on «ورد اليوم» cards and Progress (S11), Quran audio and tafsir (not in the MVP), the v23 import (S15).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer.

## 5-line summary for Mahdi
1. The Quran page by page, all 604 pages, works with no internet, cream or night, «الله» in red.
2. Hold an ayah 2 seconds to put your bookmark; the Quran opens again exactly where you were.
3. A khatma card: pick 15 to 365 days and see how many pages to read today.
4. Index by surah or juz, go to a page, search a surah; links in «ورد اليوم» open the right surah.
5. Checked at 3 phone sizes, day and night, with screen pictures.
