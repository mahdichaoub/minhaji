# S05 · Today's wird (ورد اليوم) — SPEC v1

Status: PR open · Group: 4 · Owner of the code: builder · Group OK from Mahdi: 14 Dec 2026 ("Team does group 4")

## 1. Goal
The page where the day's worship is done: every act of each prayer time, as one vertical list or one card per act, with a guided mode that walks from act to act, so the user never has to look for what comes next.

## 2. Rules and behaviours it carries
- MK3.1 one vertical list per prayer time (`today-page.dom`, e2e).
- MK3.2–MK3.7 Friday, Thursday-night and fasting acts only on their days, now shown on the page (`today.test`, `today-page.dom`).
- MK5.1 «▶ ابدأ» starts guided mode and ✕ ends it; it also ends by itself when the whole day is done (`today-page.dom`).
- MK5.2 auto-advance: after an act is done, the next open act is shown (cards) or highlighted (list); after the last act of a time, the page moves to the next time with open acts (`today-page.dom`, e2e).
- MK5.3 card flip: finishing the current card turns it away (0 → −90°) and the next card turns in (90° → 0°), about 760 ms; no motion with the reduced-motion setting (R17) (`today-page.dom`, e2e).
- MK8 «ما لم أنجزه اليوم»: summary (ring %, left of total, how many past their time, ▶ ابدأ), sections past (red, «فات وقته»), now, coming; a row tap opens that act (`today-page.dom`, e2e).
- v23 gaps closed here: a «تخطَّ» button on each act card (moves on without marking it), and a switch «الانتقال التلقائي» (on by default) in the page's settings sheet.
- R07 every number (tabs, progress line, summary) comes from `core/counts`.
- R04, R05, R06, R10 at 360×560, 360×690, 412×915, light and night; R15 the list scrolls down, only the card deck moves sideways; R21 right-to-left, Latin digits, a name on every button; R03 every tap saved at once.
- MK1.2 the page has the pull-out menu; back returns Home.

## 3. Screens
As v23 (`reference/v23/index.html` 562–568 header, 1737–1750 list, 2736–2790 cards, 1766–1800 auto-advance and guided mode, 2356–2375 «ما لم أنجزه», 2652–2680 flip):
1. Header «ورد اليوم» with «▶ ابدأ» and the settings button (one line at 360 px: v23 gap).
2. Six time tabs (الفجر … النوم): name, acts left or ✓, a dot on the current time.
3. Status line: progress bar, «باقي x من y», the button «ما لم أنجزه اليوم» with the day's count, and the view switch «القائمة / البطاقات».
4. List view: the time's quote, a note when the obligatory prayer is not marked 45 minutes after its time, then one row per act: a check button (or a small counter for counted acts), the title and its line; a row with a text or virtue opens it in a sheet; a list act (adhkar after the prayer, morning…) opens to show its entries.
5. Cards view: a first card with one chip per act and «ابدأ المهام / أكمل من أول عمل باقٍ ‹», then one card per act: label (فرض, the list name · n من m, or the time), title, line, the dhikr text large (made smaller until it fits), «الفضل» (tap: whole virtue and source in a sheet), then the round counter or «تمّ», and «تخطَّ».
6. Guided mode: header buttons, tabs and switch hide; a bar shows ✕, «الظهر · 3 من 9» and a progress line; cards view only.
7. «ما لم أنجزه اليوم»: a full-screen view (with the menu), opened from the status line or from Home's «المتبقي اليوم» card.

Home links: «المهام» opens this page; «افتح العدّاد» opens the act's card; «ما لم أنجزه اليوم» opens the list.

## 4. Data it owns
- Reads and writes the same `day.<YYYY-MM-DD>` marks as Home (no new shape).
- New record `opt.today`: `{ autoAdvance: boolean, view: 'list' | 'cards' }`, schemaVersion 1. Missing = auto-advance on, list view (v23's default).

## 5. Options
«الانتقال التلقائي إلى العمل التالي» (on/off), and the chosen view, kept for next time.

## 6. Acceptance tests (written first)
- Unit `tests/unit/today.test.ts`: unit texts and virtues from the data, next open act after an act (wrapping), next time with open acts, adding one to a count, undo, the «ما لم أنجزه» sections (order past/now/coming, rows per act, numbers through `core/counts`), the options record.
- Screen `tests/unit/today-page.dom.test.tsx`: tabs and counts, vertical list, Friday/fasting acts, sheet with the virtue, list act opens, counter counts every tap, auto-advance highlight, cards view and flip to the next card, «تخطَّ», auto-advance off, guided mode start/end/next time, «ما لم أنجزه» rows open the act, reduced motion = no flip classes, settings saved.
- E2E `tests/e2e/today.spec.ts`: list and cards at the 3 sizes, light and night (R04, R05, R06, R10), header on one line, flip to the next card, «ما لم أنجزه» from Home, a mark survives a reload; screen pictures.

## 7. Files it may touch
- `src/screens/today/**`
- `src/core/today.ts`
- `src/storage/today-options.ts`
- `src/App.tsx`
- `src/screens/home/Home.tsx` (its buttons open this page, a card, or the list)
- `src/ui/Deck.tsx` (an `instant` option, so the flip jumps to the next card without sliding)
- `tests/unit/today*`
- `tests/unit/app.dom*`
- `tests/unit/home*`
- `tests/e2e/today*`
- `docs/decisions.md`
- `docs/index.md`

## 8. Out of scope
The hour dhikr card and its row in «ما لم أنجزه» (comes with its counter in S06), editing the programme (S10, the «تعديل» button waits), opening the Quran page or a hadith from an act (S07, S08: the buttons open those pages' placeholders), sparkles beyond the gold glow, alerts (S12).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Content checker: only texts from the data files. 4. Tester runs checks and takes screen pictures. 5. Reviewer. 6. Browser try 1 for Mahdi.

## 5-line summary for Mahdi
1. «ورد اليوم» shows each prayer time's acts as one list, or one card per act; you choose, and it is kept.
2. «▶ ابدأ» walks you through every open act, card after card, and moves to the next time by itself.
3. A finished card turns away and the next one turns in; «تخطَّ» moves on without marking.
4. «ما لم أنجزه اليوم» lists what is left, the past times in red; a tap opens the act.
5. Checked at 3 phone sizes, day and night, with screen pictures; then a first try on your phone's browser.
