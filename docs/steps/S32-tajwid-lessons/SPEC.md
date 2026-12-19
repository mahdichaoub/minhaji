# S32 · Tajwid lessons, part 1: the lesson list — SPEC v1

Status: draft · Group: 10. Learning (after the MVP) · Owner of the code: builder · Group OK from Mahdi: 19 Dec 2026 ("Build it with the team as specified", timeline)
Branch: `claude/project-thread-kn3rrz` (the session's git rules require it; not a `step/` branch). Decision: D-TAJWID-1.

## 1. Goal
From the Library, the user opens «دروس التجويد» (Hafs reading): 23 lessons in 6 units. Each lesson shows a rule card (a clear "coming after a teacher's review" note for now) and its Quran examples, each on the mushaf paper with the example words lit.

## 2. Rules and behaviours it carries
| Id | What it means here | Test that proves it |
|---|---|---|
| R01 | No network: the lessons and the Quran load from the app's own files | e2e `tajwid.spec.ts` (no request leaves the page, as `smoke`) |
| R04 | Every row, back arrow, the Library entry and «افتح في المصحف» are at least 48 × 48 | e2e audit at 3 sizes |
| R05 | Text at least 13 px (the reference line and placeholder note too) | e2e audit |
| R06 | Contrast at least 4.5 in day and night, including the lit words on the paper (paper ink on the gold tint) | e2e audit, day and night |
| R09 | Lesson deck dots match its cards (1 rule card + 0 to 4 examples, never above 7) | DOM test |
| R10 | Nothing cut at 360×560, 360×690, 412×915 (the longest ayah, 2:25, scrolls down inside its card) | e2e at 3 sizes |
| R12 | First view of the list shows lessons, first card of a lesson is the rule card, never an empty space; while the Quran loads the example card shows «جارٍ التحميل…» | DOM + e2e |
| R14 | Phone back: lesson → list → Library; never quits | DOM test (back stack) + e2e (`page.goBack()`) |
| R15 | The lesson list scrolls down; only the lesson's deck moves sideways | e2e |
| R16 | One night look: same tokens for dark mode and after Maghrib | e2e night run |
| R17 | Reduced motion: nothing moves | e2e runs with `reducedMotion: 'reduce'` |
| R19 | Content: no rule text is invented; every lesson has `rule: null`, `source: null`, `needs_review: true`; Quran words come from `quran.json` only | unit `tajwid.test.ts` |
| R21 | RTL, Latin digits outside the paper (lesson numbers, «البقرة · 18»), a label on every button | DOM + e2e |
| MK1.2 | The tajwid page has the pull-out menu (not Home) | DOM test |
| MK10 | Nour tokens only; RTL | unit test: `tajwid.css` has no hex, `rgb(` or `hsl(` colour (only `var(--…)` and `color-mix` of them) |
| D-S04-1 | Home unchanged (4 round icons) | existing `home.spec.ts` stays green |

## 3. Screens
No v23 lines: v23 has no tajwid (`grep -c تجويد reference/v23/index.html` = 0). The look reuses this app's own parts: the Library page (`src/screens/library`), the full-page frame `PageShell` (non-main page: green top row, back arrow, title), the `Deck`, and the mushaf paper tokens (`--paper`, `--paper-ink`, `--paper-frame`, `--font-quran`; see `.tf-ayah` in `src/screens/quran/quran.css` 288–300 as the model, copied by tokens, not by importing that file).

**A. Library entry.** On the Library's first view only (no category open, no search typed), one slim tappable card sits between the search row and the deck: a book icon, «دروس التجويد» (bold) and one small line «رواية حفص · 23 درساً». Whole card is one button (`aria-label="دروس التجويد"`), at least 48 px tall, gold-light card style like `.lib-cat`. It must not push the deck so that the category tiles get cut at 360×560 (keep it one row, about 56 px). Tap → page `tajwid`. Home is unchanged (D-S04-1).

**B. Lesson list (page `tajwid`).** `PageShell` with `title="دروس التجويد"` and `page="tajwid"` (a full page: green top row, back arrow, pull-out menu). First line of the body, under the green top: «رواية حفص · 23 درساً» (the count comes from the data, not typed: `${n} درساً`). Then one small mute line: «الدروس قيد المراجعة من معلّم تجويد مؤهَّل.» Then the units in order, each a heading (`h2`, unit name, e.g. «النون الساكنة والتنوين») and its lessons as rows. A row: the lesson's number 1–23 counted through all units (Latin digits, in a small round gold-ink badge), the lesson name, and a ‹ chevron; the whole row is one button (min 48 px, label = lesson name). The list scrolls down (R15).

**C. A lesson (same page, like Nawawi's index → read view).** Tapping a row sets the page's view to that lesson and adds a back layer (`useBackLayer`), so the back arrow or phone back returns to the list, and the list's own layer (`useBackLayer(true, onBack)`) returns to the Library. The top row title becomes the lesson name; the first body line shows the unit name («الوحدة: النون الساكنة والتنوين») and «الدرس 8 من 23». Below, the app's `Deck` (sideways, dots) with:
- Card 1 «القاعدة»: heading «القاعدة», then the note «نصّ القاعدة يُضاف بعد مراجعته من معلّم تجويد مؤهَّل.» (UI wording, not religious text; shown because `rule` is null). When a later step fills `rule`, that text and its `source` show instead; this step only has to render the null case, but the code reads the fields.
- One card per example, «مثال 1», «مثال 2»…: the whole ayah on a paper box (paper background, double gold frame from `--paper-frame`/`--paper-frame2`, `--font-quran`, `--paper-ink`, about 22–24 px, line-height about 2.1, `lang="ar"`), built from `quran.json` at run time; the example words (inclusive range `w`) wrapped in one `<mark>`: background `color-mix(in srgb, var(--gold) 30%, var(--paper))` (or less if R06 fails at night), underline `2px solid var(--paper-frame)` (`text-decoration-thickness` / `text-underline-offset`), text colour `--paper-ink`. No digits inside the paper. Under the paper, outside it: the reference «البقرة · 18» (surah name from `quran.json` `s[i].n`, Latin digits, ≥ 13 px), a small mute line «مثال قيد المراجعة», and a button «افتح في المصحف» (icon + label, 48 px) that calls `onNavigate('quran:<s>:<a>')` (D-S07-6).
- A lesson with no examples (intro, makharij, sifat) has only the rule card (deck of 1: no dots needed beyond what `Deck` already does for one card).
- The Quran file is large and loads with `loadQuran()` only when a lesson opens; while it loads, example cards show «جارٍ التحميل…»; if it fails: «تعذّر فتح الأمثلة الآن. ارجع وافتح الدرس مرة أخرى.»
- A long ayah (2:25, 34 words) scrolls down inside its card (`.card` already scrolls, R15); the lit words must be in view when the card shows (scroll the `<mark>` into view inside the card, no smooth motion under reduced motion).

Back: lesson → list → Library (App passes `onBack={() => setPage('library')}` for `tajwid`). From «افتح في المصحف», the Quran page's back goes to Home as it does for every Quran link today (known, accepted for part 1).

## 4. Data it owns
Nothing saved. No new stored key, no change of shape, no `schemaVersion` change, no migration; backup/import unchanged.

Content file (read-only data) `src/content/tajwid.json`, copied from the team draft `/tmp/tj/lessons-draft.json` (units, ids, names, examples exactly as there), with these fields added:
```
{ "note": "<English note, below>", "riwaya": "حفص", "needs_review": true,
  "units": [ { "id": "u1", "nm": "المدخل", "lessons": [
     { "id": "intro", "nm": "تعريف التجويد", "rule": null, "source": null, "needs_review": true, "ex": [] }, … ] }, … ] }
```
Note text: "Tajwid lessons (S32, D-TAJWID-1), Hafs reading. Unit and lesson names are the standard tajwid term names. `rule` and `source` stay null until a licensed text is checked by a qualified tajwid teacher; nobody on the team writes or rewords rule text. Each example is {s, a, w:[from, to]}: surah, ayah and the inclusive 0-based range of words of that ayah in src/content/quran.json split by single spaces. The Quran words are read from quran.json at run time and are never typed here. The examples were chosen by the team and wait for the teacher's check: a lesson's `needs_review` covers its rule and its examples."
Examples keep exactly the keys `s`, `a`, `w` (no text, no per-example flag). Hadith `grade` does not apply (as for tafsir, D-TAFSIR-1).

Loader and types in `src/content/index.ts`, next to the tafsir block: `TajwidExample { s; a; w: [number, number] }`, `TajwidLesson { id; nm; rule: string | null; source: string | null; needs_review: boolean; ex: TajwidExample[] }`, `TajwidUnit { id; nm; lessons }`, and `export const tajwid = tajwidJson as unknown as { note; riwaya; needs_review; units: TajwidUnit[] }` (small file, imported directly like `library.json`).

Pure helpers in `src/core/tajwid.ts` (no UI, no storage; types from `../content` as `core/quran.ts` does):
- `tajwidLessons(units)` → every lesson in order with `n` (1-based number through all units) and its unit.
- `exampleWords(q: QuranData, ex)` → `{ before: string; lit: string; after: string; surah: string; ok: boolean }`: the ayah split by single spaces, joined back with single spaces around the lit range; `ok` false (and nothing lit) when the surah, ayah or range is outside the text, so a bad entry never crashes the page.
- `exampleRef(q, ex)` → «البقرة · 18».

## 5. Options
None. (Audio, quiz, progress and colour tajwid come in later steps.)

## 6. Acceptance tests (written first)
- Unit `tests/unit/tajwid.test.ts`:
  - 6 units, 23 lessons, unit ids and lesson ids unique; `riwaya` is «حفص»; names match the draft file names one for one (the test keeps the 23 ids and names in a list).
  - every lesson: `rule === null`, `source === null`, `needs_review === true`; top `needs_review === true`.
  - every example has exactly the keys `s`, `a`, `w`; `w` is two integers, `0 ≤ from ≤ to < words in that ayah` (reads `quran.json`); surah 1–114 and ayah inside the surah.
  - with every `nm` and `riwaya` value taken out, the raw text of `tajwid.json` has no Arabic letter or mark at all (U+0600–U+06FF, U+08A0–U+08FF), so no Quran text was typed in. (Lesson names may carry a shadda, e.g. «المشدّدتان», which is why `nm` is left out.)
  - `exampleWords` on 2:18 `[0,1]` returns `lit` = the first two words of quran.json 2:18 (read from the file, not typed in the test), `before` empty; out-of-range input returns `ok: false`; joining `before`, `lit`, `after` with spaces gives the ayah back exactly.
  - `tajwidLessons` numbers 1–23 in order; `exampleRef` gives «البقرة · 18».
- Screen `tests/unit/tajwid.dom.test.tsx`:
  - Library first view shows the «دروس التجويد» entry, it calls `onNavigate('tajwid')`; it is gone when a category is open or a search is typed.
  - Tajwid list: title, «رواية حفص · 23 درساً», 6 unit headings, 23 row buttons each with its label and Latin number.
  - Tap «الإقلاب» → title is the lesson name, unit line shown, deck has 4 cards (rule + 3); rule card shows the placeholder note; after the Quran loads, the first example shows one `<mark>` whose text equals the helper's `lit`, and «البقرة · 18».
  - «تعريف التجويد» → deck of 1 (rule card only).
  - Back stack: back once → list; back again → `onBack` called (Library).
  - «افتح في المصحف» calls `onNavigate('quran:2:18')`.
  - every button has an accessible name; no digit outside the paper is Arabic-Indic.
- E2E `tests/e2e/tajwid.spec.ts` (Chromium, 360×560, 360×690, 412×915; RTL; reduced motion; day and night; offline: fails on any request to another host):
  - Home → bar «المكتبة» → entry visible and not cut → list → «الإقلاب» → swipe/dots to example 1 → lit words visible inside the card → phone back twice lands on the Library.
  - audit (R04 taps, R05 text, R06 contrast incl. the `<mark>`, R10 not cut) on the Library first view, the list, and the iqlab example card, day and night; 2:25 example (ikhfa, card 4) has its lit words in view.
  - Screen pictures for Mahdi: Library entry, lesson list, iqlab example card; day and night; 3 sizes (saved where `library.spec.ts` saves its pictures).
  - Existing `library.spec.ts`, `home.spec.ts` and `quran.spec.ts` stay green (the entry must not cut the category tiles at 360×560).

## 7. Files it may touch
The builder opens and changes only these. `node tools/scope-check.mjs S32` enforces it.
- `src/content/tajwid.json`
- `src/content/index.ts`
- `src/core/tajwid.ts`
- `src/screens/tajwid/**`
- `src/screens/library/Library.tsx`
- `src/screens/library/library.css`
- `src/App.tsx`
- `tests/unit/tajwid*`
- `tests/e2e/tajwid*`
- `docs/decisions.md`
- `docs/steps/S32-tajwid-lessons/**`
- `docs/plan.md`
- `docs/factory-log.md`

About 12 files. Not to touch: `src/ui/**` (reuse `PageShell`, `Deck`, `Button`, `IconButton`, `Icon`, `useBackLayer` as they are; if an icon is missing use an existing one), `src/screens/quran/**`, `src/storage/**`, `src/content/quran.json`, Home, `package.json`. If the builder finds it must change one of these, stop and hand it back to the architect.

## 8. Out of scope
- Rule texts and their source (wait for a licensed text checked by a qualified teacher; nobody on the team writes them).
- Audio teacher, recordings and their licences; quiz; saved progress per lesson; colour tajwid in the mushaf; other riwayat.
- Any change to Home (D-S04-1), the Quran page, stored data or backup; no new library; no network.
- The Quran page's back after «افتح في المصحف» returning to the lesson (it goes Home, as every Quran link does today).

## Tasks (in order)
1. Tester writes the failing tests (`tajwid.test.ts`, `tajwid.dom.test.tsx`, `tajwid.spec.ts`).
2. Builder: `tajwid.json` from the draft with the added fields → types and loader in `content/index.ts` → `core/tajwid.ts` → `screens/tajwid/Tajwid.tsx` + `tajwid.css` → `App.tsx` route `tajwid` (onBack to Library) → Library entry + CSS.
3. Content checker: the 23 names against standard tajwid terms; each example's lit words read back from quran.json and checked that they plausibly show the rule; anything doubtful listed for Mahdi and the teacher (no edits to Quran text; a wrong range is fixed only in `tajwid.json`).
4. Tester: `npm run check` green, screen pictures (Library entry, list, iqlab card; day and night; 3 sizes), `node tools/scope-check.mjs S32`.
5. Reviewer. Then builder adds the factory-log entry, checks the "Tests:" line of D-TAJWID-1 matches the real test names, and sets S32's plan row to "PR open".

## 5-line summary for Mahdi
1. The Library gets a new card «دروس التجويد» at the top; Home stays as it is.
2. It opens a list of 23 tajwid lessons (Hafs) in 6 units, numbered, one tap each.
3. Each lesson shows a "rule" card, which for now says the rule text will come after a qualified teacher checks it, then 1 to 4 Quran examples.
4. Each example shows the full verse on the mushaf paper with the example words lit in gold, its name and number, and a button to open it in the mushaf.
5. Nothing new is saved, nothing is downloaded, no new library; audio teacher, quiz and progress come in later steps.
