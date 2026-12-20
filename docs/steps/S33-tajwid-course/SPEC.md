# S33 · Tajwid course, a stand-alone module — SPEC v1

Status: draft · Group: 10. Learning (after the MVP) · Owner of the code: builder · Group OK from Mahdi: 19 Dec 2026 (approved the course «تعلَّم التجويد» with a «قيد مراجعة معلّم» label, and "Ok add it as stand alone feature in case I found another sources or deleted would be easy for my", timeline)
Branch: `claude/project-thread-kn3rrz` (the session's git rules require it; not a `step/` branch). Decision: D-TAJWID-2 (replaces the content of D-TAJWID-1).

**Scope note.** This step is bigger than the ~15-file stop rule (about 25 hand-written files, plus 34 vendored lesson files and up to 139 audio clips). Mahdi asked for the whole feature in one go; the count is recorded here so nobody stops on it. Anything outside part 7 still stops the builder.

## 1. Goal
From the Library, the user opens a free tajwid course (34 lessons in 11 units, Hafs, from «تعلَّم التجويد»), and goes through each lesson in 4 steps: read the rule, listen to the example ayahs, read them aloud, take a short quiz; their progress is saved and can be practised later. The whole feature lives in one folder that can be deleted or have its content swapped.

## 2. Rules and behaviours it carries
| Id | What it means here | Test that proves it |
|---|---|---|
| R01 | No network: course text, Quran text and audio clips are inside the app; no YouTube, no links, no fetch to another host | e2e `tajwid.spec.ts` (fails on any request to another host, as `smoke`); unit: course JSON has no `http` and no `youtubeId` |
| R03 | Progress saved at once in `tajwid.v1`; a failed save shows the app's usual warning | unit `tajwid-progress.test.ts` |
| R04 | Every tap target ≥ 48 × 48: list rows, step-bar segments, «التالي», player buttons, quiz options, practice, about | e2e audit at 3 sizes |
| R05 | Text ≥ 13 px everywhere (source line, rule chip, «البقرة · 27», reciter credit, why box) | e2e audit |
| R06 | Contrast ≥ 4.5 day and night: lit words on the paper, quiz right/wrong states, review label, gold buttons | e2e audit, day and night |
| R09 | Rule pages and listen cards in a `Deck`: dots match the cards, a counter above 7 | DOM test |
| R10 | Nothing cut at 360×560, 360×690, 412×915; long ayahs and long rule pages scroll inside their card; the bottom «التالي» stays in view | e2e at 3 sizes |
| R12 | First view of the course page shows units and lessons; a lesson opens on its first rule page; while the course or Quran file loads: «جارٍ التحميل…» | DOM + e2e |
| R14 | Phone back: practice / about / done / lesson → course list → Library; never quits | DOM (back stack) + e2e `page.goBack()` |
| R15 | The list scrolls down; only decks move sideways | e2e |
| R16 | One night look (same tokens for dark mode and after Maghrib) | e2e night run |
| R17 | Reduced motion: nothing moves (the sound bars do not animate) | e2e with `reducedMotion: 'reduce'` |
| R18 | No timer while nothing changes: the player updates on the audio element's own events, never on an interval | unit: no `setInterval` in `src/tajwid/**` |
| R19 / rule 4 | Lesson text copied exactly from the pinned source; every lesson `needs_review: true` and its `source`; no Quran text from the source is shown on the mushaf paper; drift fails `content:check` | unit `tajwid-import.test.ts` + `import-tajwid.mjs --check` |
| R21 | RTL, Latin digits outside the mushaf paper, a label on every button | DOM + e2e |
| MK1.2 | The course page has the pull-out menu (not Home) | DOM test |
| MK10 | Nour tokens only: no hex, `rgb(`, `hsl(` in `src/tajwid/**/*.css` or `.tsx` | unit |
| D-S04-1 | Home unchanged | existing `home.spec.ts` green |
| Rule 5 | `tajwid.v1` has a version; an old backup with no such record loads fine | unit `tajwid-progress.test.ts` |
| D-TAJWID-2 | Removable: nothing outside `src/tajwid/` imports a file inside it except `src/tajwid/index.ts`, and only App.tsx and Library.tsx import that | unit `tajwid-module.test.ts` (scans `src/**`) |

## 3. Screens
No v23 lines: v23 has no tajwid (`grep -c تجويد reference/v23/index.html` = 0). The look follows the mock-ups `/mnt/project-files/manhaji-work/tajwid/ux/1-rule.png … 5-done.png` (attach them to the PR next to the real pictures) and reuses the app's own parts: `PageShell` (green top row, back arrow, title in Reem Kufi, `subtitle` line), `Deck`, `Button`, `Icon`, `useBackLayer`, the mushaf paper tokens (`--paper`, `--paper-ink`, `--paper-frame`, `--paper-frame2`, `--font-quran`) and the lit-word look of S32 (`<mark>`: `color-mix(in srgb, var(--gold) 30%, var(--paper))`, underline `2px solid var(--paper-frame)`).

**A. Library tile** (owned by the module, rendered by Library). Same place and size as S32's tile (first tile of the first category card on the Library's first view, full width, one row ≈ 56 px, must not cut the category tiles at 360×560). Text: «دروس التجويد» (bold) and «34 درساً · أتممت 3» (counts from `summary.json` and the progress record; «أتممت 0» hidden when 0). One button, `aria-label="دروس التجويد"`, tap → page `tajwid`. When the feature flag is off, no tile.

**B. Course list (page `tajwid`).** `PageShell title="دروس التجويد" page="tajwid"`, subtitle «رواية حفص · 34 درساً». Body, scrolling down:
1. A label chip «قيد مراجعة معلّم» and one mute line «من دورة «تعلَّم التجويد» المجّانية» .
2. If a last lesson is saved and not done: a card «تابع: <lesson title>» (one button). Else, if nothing is done: «ابدأ: <first lesson>».
3. Two buttons in a row: «تدرّب» (practice, disabled with the mute note «أتمم درساً واحداً لتتدرّب» while no lesson is done) and «عن هذه الدروس».
4. The 11 units in order: `h2` unit title, the unit's description (source text, mute), and «3 / 4» done count. Then its lessons as rows: a round badge with the lesson's order number (Latin digits) or ✓ when done, the title, the source's short description (one line, ellipsis), «5 دقائق», and up to 3 small stars (best score) when done; ‹ chevron. Whole row one button, label = title.

**C. A lesson** (same page; opening one adds a back layer; saves it as `last`). Top row: title = lesson title, subtitle «الدرس 12 · 5 دقائق» on step 1, then «2 · استمع», «3 · دورك», and for the quiz the title «اختبار قصير» with subtitle «<lesson title> · سؤال 2 من 3» (mock 4). Under the top row a **step bar** of 4 segments (RTL: step 1 on the right), filled up to the current step; each segment is a button (label «القاعدة», «استمع», «دورك», «اختبار»; visual bar 6 px, tap area 48 px) and can be tapped to jump to any step. At the bottom, one big button always in view: «التالي» inside a step's deck until its last card, then «التالي: استمع» / «التالي: دورك» / «التالي: اختبار». Leaving a step stops the audio.

- **Step 1 «القاعدة»** (mock 1). A `Deck` of the lesson's rule pages (`pages` in the JSON, one per `##` section that has text after the examples, ayah and quiz blocks were taken out). Page 1 starts with the source's opening blockquote (the "one idea" line) in a gold-edged box. Each card: a chip «1 · القاعدة» (the page's own heading text), then its blocks in order:
  - `h` (### heading), `p` (paragraph with bold runs), `ul` / `ol` (lists), `table` (rows of cells, header row bold; scrolls sideways inside its box only if wider than the card),
  - `rule` box (gold edge, heading «القاعدة»), `tip` («حيلةٌ للحفظ»), `note` («انتبِه»), `warning` («تنبيهٌ مهمّ»), `mistake` (three lines: «✗ <wrong>», «✓ <right>», «لماذا؟ <why>»), `letters` (title, the letters as 48 px green squares in `--font-quran`, the source's `mnemonic` and `note`; count shown in Latin digits), `compare` (2–3 boxes stacked, each title + points).
  - The last page ends with «للاستزادة» (the source's `resources`: title and note as plain text, no link) when the lesson has any, then the label chip «قيد مراجعة معلّم» and the line «المصدر: «تعلَّم التجويد» (dartajweed.com)».
  - Arabic-Indic digits in the source text are shown as Latin digits (display only; the JSON keeps the source text exactly).
- **Step 2 «استمع»** (mock 2). A `Deck` of the lesson's listening items (`listen` in the JSON: every `ayah` block and every `examples` item, in source order). Each card: a chip «استمع ثلاث مرات»; the group label when there is one (the `###` heading the examples sat under, e.g. «بالتنوين»); the words on the mushaf paper from `quran.json` (the range `show` for an ayah block, `word` for an example; the whole ayah if that range was not found), the lit range(s) in `<mark>` (S32 look), no digits inside the paper; under the paper «البقرة · 27» and «افتح في المصحف» (`onNavigate('quran:2:27')`, D-S07-6); the rule name chip (from the source's rule list; none for `rule: none`) and the source's `note` line. **Player**, only when the manifest has a clip for this ayah: a row of static sound bars lit by play progress, a round play/pause button (label «تشغيل» / «إيقاف مؤقت»), «↻ ×3» (repeat three times; three dots under the play button fill as each play ends; label «كرّر ثلاث مرات»), «×0.75» (slower, toggles 1 ↔ 0.75 with `playbackRate`; label «أبطأ»), and the credit line «التلاوة: عاقب عزيز · حفص». Without a clip: no player, one mute line «لا يوجد تسجيل صوتي لهذه الآية بعد.» A lesson with no listening items skips steps 2 and 3 (the bar shows them as not applicable, «التالي: اختبار»).
- **Step 3 «دورك»** (mock 3). One card per listening item, at most the first 3: chip «اقرأها أنت بصوتٍ مسموع», the same paper and reference, the line «استمع إلى القارئ، ثم اقرأ مثله بصوتك», «▶ استمع مرة أخرى» (only with a clip; plays once at the chosen speed). The bottom button is «قرأتها ✓» (gold): next item, and after the last, the quiz. Nothing is recorded or listened to by the app (no microphone).
- **Step 4 «اختبار»** (mock 4). The lesson's quiz, one question at a time. Above the question, when it has `ref` and `word`: the phrase on a small paper from `quran.json` (only if mapped; the question text already quotes it). The question text verbatim. 4 options shuffled with a fixed seed per question (the source always lists the right answer first; the same question always shows the same order). One tap answers: options lock, the right one gets ✓ and a green edge, a wrong pick gets ✗ and a red edge (existing tokens `--accent` for right and `--danger` for wrong, no new token; meaning never by colour only), then the source's `why` in a box. Bottom: «السؤال التالي», on the last «النتيجة».
- **Done card** (mock 5). Title «أحسنت!» (3 stars) or «أتممت الدرس» (else), subtitle «أتممت درس <title>». Card: stars (3 = all right, 2 = at least 60 %, 1 = otherwise), «3 من 3 إجابات صحيحة», «الدرس 12 من 34 · وحدة <unit>». A row «<title> · تمّ ✓», a row for the next lesson (number badge, title, «الدرس التالي · 6 دقائق»), the button «ابدأ الدرس التالي» (hidden after lesson 34; then «عُد إلى الدروس»), and «تدرّب على كل ما تعلّمته». Finishing the quiz saves the lesson as done (best score kept, never lowered).

**D. Practice «تدرّب»** (same page, back layer). Up to 10 questions picked from the quizzes of done lessons (seeded: a new set only on «تمارين جديدة»), shown as in step 4 with the lesson title as a small line above each question; at the end «7 من 10» with «تمارين جديدة» and «عُد إلى الدروس». Not saved.

**E. «عن هذه الدروس»** (same page, back layer). One card, plain text, no links: the course «تعلَّم التجويد» by Mohamed Idris (dartajweed.com), licence 0BSD (free to copy, no conditions), source commit (first 7 characters); the request of the author to keep disputed points as disputed; «الدروس قيد المراجعة من معلّم تجويد مؤهَّل»; the short Quran quotes inside the lesson text come from Tanzil (tanzil.net, CC BY 3.0), as the course states; the ayahs on the mushaf paper come from the app's own mushaf; the recitation: Aaqib Azeez (عاقب عزيز), Hafs, Wikimedia Commons, CC0, and how many ayahs have a clip («139 / 139»).

Back: practice / about / done / lesson → list → Library (App passes `onBack={() => setPage('library')}`).

## 4. Data it owns
**Saved record (new, approved by Mahdi):** key `tajwid.v1`, saved through the app's `Store` (envelope `schemaVersion: 1`, `savedAt`), value
```
{ done: { [lessonId]: { best: number, of: number, at: "YYYY-MM-DD" } }, last: string | null }
```
`lessonId` = the source file name without `.md` (e.g. `iqlab`). Stars are worked out from `best/of`, not stored. The loader checks every field and drops a bad entry (never throws); ids that are not in the course are kept as they are and ignored (a new source never deletes progress). It goes into the backup automatically (`currentRecords` takes every key); restore needs no code change. No migration: no earlier shape exists (S32 saved nothing). Deleting the module leaves this record unused and harmless.

**Content (read-only), all inside the module:**
- `src/tajwid/source/` — the pinned source, verbatim: `lessons/*.md` (34 files), `units.ts.txt` and `rules.ts.txt` (copies of `src/lib/units.ts` and `src/lib/rules.ts`, renamed so they are not compiled), `LICENSE`, `NOTICE`, and `SOURCE.md` (repo `github.com/edriso/learn-tajweed`, commit `426b71f660f45e97661f436646b4a3b17549c7ae`, date copied, and the sha256 of every vendored file).
- `src/tajwid/data/course.json` — written only by the tool:
```
{ "note": "...", "src": "«تعلَّم التجويد» (dartajweed.com) · 0BSD · commit 426b71f", "riwaya": "حفص", "needs_review": true,
  "units": [ { "id", "title", "description" } ],
  "rules": { "<ruleId>": "<Arabic name>" },
  "lessons": [ { "id", "title", "description", "unit", "order", "minutes", "source", "needs_review": true,
     "key": "<opening blockquote text>",
     "pages":  [ { "h": "<## heading>", "blocks": [ Block ] } ],
     "listen": [ { "group"?: string, "kind": "ayah"|"example", "s", "a", "show": [from,to]|null, "lit": [[from,to]...], "rule"?: string, "note"?: string } ],
     "quiz":   [ { "q", "options": [4], "answer": 0, "why", "s"?, "a"?, "w"?: [from,to] } ],
     "resources": [ { "title", "note"? } ] } ] }
```
  Block kinds: `h`, `p`, `ul`, `ol`, `table`, `rule`, `tip`, `note`, `warning`, `mistake {wrong,right,why}`, `letters {title,items,mnemonic?,note?,rule?}`, `compare {columns:[{title,rule?,points}]}`. Inline text is a list of runs `{ t, b? }` (bold); inline code becomes plain text. Dropped on purpose: `emoji`, `tags`, `videos` (YouTube, R01), resource `url`s, and the source's verse text (none is typed in the source; it is filled from our `quran.json`). Word ranges are 0-based, inclusive, over our `quran.json` ayah split by single spaces (as S32).
- `src/tajwid/data/summary.json` — `{ "lessons": 34, "units": 11 }`, written by the tool (the tile reads it without loading the course).
- `src/tajwid/audio/manifest.json` — `{ "reciter": "عاقب عزيز", "reciterLatin": "Aaqib Azeez", "riwaya": "حفص", "licence": "CC0 1.0", "from": "Wikimedia Commons", "clips": { "2:27": { "file": "002027.ogg", "url": "<Commons file page>", "sha256": "…", "seconds": 9.4 } } }`. Starts with `"clips": {}`. The coordinator adds the clips (mono Ogg Opus, about 32 kb/s, one per ayah, each ≤ 250 KB, all ≤ 10 MB) outside the build; the tool's `--refs` lists the 139 ayahs needed.

**The import tool** `tools/import-tajwid.mjs` (Node, no dependency; a small YAML reader for the subset the source uses: keys, single-quoted strings, `[a, b]` lists, lists of maps; anything else is an error naming file and line):
- reads `source/units.ts.txt`, `source/rules.ts.txt` (ids, titles, descriptions, names by regex), the 34 lessons (front matter + body), and `src/content/quran.json`;
- splits the body: blockquote → `key`; `##` → pages; fenced `examples` / `ayah` → `listen` (the `###` heading directly above, when its section holds only these blocks, becomes `group` and is not a rule-page heading); `quiz` → `quiz`; other fences and Markdown → blocks; a page with no blocks left is dropped;
- maps every `show`, `word`, `highlight` (looked for inside `word`), `marks[].text` and quiz `word` to a word range of our ayah by a letter skeleton: NFC, drop harakat and Uthmani marks (U+0610–061A, U+064B–065F, U+0640 tatweel, U+06D6–06ED, U+08D3–08FF), fold ٱ أ إ آ → ا, ى → ي, ة → ه, ؤ → و, ئ → ي, try the small alef U+0670 as alef / merged into a preceding و or ي / dropped, try آ both as ء+ا and as ا, match on whole words only, skip tokens with an empty skeleton (stand-alone marks). The idea follows the source's own `scripts/build-quran.mjs` (0BSD). Exactly one match → the range; none or more than one → no range (no highlight; for `show`/`word` the whole ayah) and a line in the report;
- writes `course.json` and `summary.json`; prints the report (unmatched phrases, every inline Uthmani quote found in the lesson text, lessons per unit, questions, refs) for the content checker;
- `--check`: rebuilds in memory and fails if `course.json` or `summary.json` differ, if a vendored file's sha256 differs from `SOURCE.md`, if a ref is outside the Quran, or if the manifest lists a missing file or a wrong sha256; added to `npm run content:check`;
- `--refs`: prints the ayahs that need a clip.

**Swapping the source** = replace `source/` and run the tool (a different format needs a new tool, same JSON). **Removing the feature** = delete `src/tajwid/`, `tools/import-tajwid.mjs`, `tests/unit/tajwid*`, `tests/e2e/tajwid*`, the tool call in `package.json`'s `content:check`, and in `App.tsx` and `Library.tsx` the one import and the one line that uses it. `src/tajwid/README.md` says this.

## 5. Options
None in Settings. Inside the player: speed (1 or 0.75) and repeat ×3 are per card, not saved. Feature flag `on` in `src/tajwid/index.ts` (code constant, `true`): `false` hides the tile and the route.

## 6. Acceptance tests (written first)
- Unit `tests/unit/tajwid-import.test.ts` (runs the tool's functions on the vendored source):
  - 11 units, 34 lessons, orders 1–34 unique, every lesson's unit known; ids = the 34 file names; every lesson `needs_review: true`, `source` names the course and 0BSD; top `needs_review: true`.
  - every lesson has ≥ 1 page and ≥ 1 quiz question; every question 4 options, `answer` in range, a `why`.
  - text exactness: for 3 fixed lessons (`iqlab`, `what-is-tajweed`, `ahkam-ar-ra`), the rule box, a mistake's `why`, a quiz `q` and `why`, and a table cell in the JSON equal the Markdown source byte for byte (taken from the file in the test, not typed).
  - no `http`, `youtube`, `youtubeId` or emoji anywhere in `course.json`.
  - skeleton: «من بعد» in 2:27 → the two words of our 2:27 whose skeleton is «من بعد» (range read back from quran.json); «الصلاة» finds «ٱلصَّلَوٰةَ»; «القرآن» finds the ayah's «ٱلۡقُرۡءَانُ»; a phrase that is not in the ayah → no range and a report line; a phrase twice in the ayah → no range.
  - every range in `course.json` is inside its ayah; the share of mapped `lit` phrases is reported (the test prints it; it fails only if the tool crashes, not on a low count).
  - `--check` passes on the repo, and fails when one character of a copy of `course.json` is changed, and when a copy of a lesson file differs from its sha256.
- Unit `tests/unit/tajwid-logic.test.ts`: quiz shuffle is stable per question id and keeps the right answer findable; scoring and stars (3/3 → 3, 2/3 → 2, 1/3 → 1, 0/3 → 1); practice pick only from done lessons, ≤ 10, stable per seed; Arabic-Indic → Latin digit display helper; next-lesson helper (34 → none).
- Unit `tests/unit/tajwid-progress.test.ts`: empty store → nothing done; save a result, read it back; best never lowered; a bad entry dropped, unknown id kept; `makeBackup` includes `tajwid.v1`; an old backup fixture `tests/unit/fixtures/tajwid-old-backup.json` (a backup made before S33, no `tajwid.v1`) restores and the course shows 0 done; a failed save is reported.
- Unit `tests/unit/tajwid-module.test.ts`: only `src/App.tsx` and `src/screens/library/Library.tsx` import from `src/tajwid`, and only its `index.ts`; nothing under `src/tajwid/` imports `src/screens/**`; no hex / `rgb(` / `hsl(` colour and no `setInterval` in `src/tajwid/**`; the manifest's files exist and match their sha256 (passes with zero clips); `src/content/tajwid.json`, `src/core/tajwid.ts`, `src/screens/tajwid/` no longer exist.
- Screen `tests/unit/tajwid.dom.test.tsx` (rewrites S32's file; keeps every S32 check that still applies: tile on first view only and gone with a category or search, back stack, «افتح في المصحف», labels, Latin digits, menu):
  - list: 11 unit headings, 34 rows with labels and numbers, «قيد مراجعة معلّم», practice disabled with its note while nothing is done.
  - open «الإقلاب» → step bar of 4, first rule page shows the rule box text from the source; «التالي» walks the pages then shows «التالي: استمع».
  - listen card: one `<mark>` whose text is the words of our 2:27 for «من بعد»; with a fake manifest entry the player shows (play, ×3, ×0.75, credit) and play calls `HTMLMediaElement.play`; repeat ×3 plays 3 times on `ended` events; with the empty manifest no player and the "no recording" line.
  - your turn: «قرأتها ✓» moves on; after the last item the quiz opens.
  - quiz: a wrong pick shows ✗ on it, ✓ on the right one and the `why`; finishing shows the done card with stars and «ابدأ الدرس التالي» opening lesson 13; the record is saved.
  - practice after one lesson: questions only from that lesson; result line.
  - about card: course, 0BSD, Tanzil, reciter, CC0.
  - back: lesson → list → `onBack`; practice and about → list.
- E2E `tests/e2e/tajwid.spec.ts` (rewrites S32's; Chromium, 360×560, 360×690, 412×915; RTL; reduced motion; day and night; offline):
  - Home → «المكتبة» → tile not cut → list → «الإقلاب» → rule → listen → your turn → quiz (answer all) → done card → back twice lands on the Library; reload: «الإقلاب» shows ✓ and stars.
  - audit (R04, R05, R06 incl. `<mark>` and quiz states, R10) on the Library first view, the list, a rule page, a listen card, your turn, a quiz question after answering, the done card, practice and about; day and night.
  - the longest rule page and the longest listen ayah of the course scroll inside their card and «التالي» stays in view at 360×560.
  - no request to another host; no `<iframe>`, no `<a href="http`.
  - pictures for Mahdi (saved where S32 saved them, `test-results/pictures/`): list, rule, listen, your turn, quiz, done, practice, about; day and night; 3 sizes.
  - existing `library.spec.ts`, `home.spec.ts`, `quran.spec.ts` stay green.
- Local e2e: `npx playwright test -c /tmp/pwl/pw.config.ts`.

## 7. Files it may touch
The builder opens and changes only these. `node tools/scope-check.mjs S33` enforces it.
- `src/tajwid/**`
- `tools/import-tajwid.mjs`
- `package.json`
- `src/App.tsx`
- `src/screens/library/Library.tsx`
- `src/screens/library/library.css`
- `src/content/index.ts`
- `src/content/tajwid.json`
- `src/core/tajwid.ts`
- `src/screens/tajwid/**`
- `tests/unit/tajwid*`
- `tests/unit/fixtures/tajwid*`
- `tests/e2e/tajwid*`
- `docs/decisions.md`
- `docs/steps/S33-tajwid-course/**`
- `docs/plan.md`
- `docs/factory-log.md`

What each is for: `package.json` only to add `node tools/import-tajwid.mjs --check` to the `content:check` script (no dependency, no other line). `App.tsx`: replace S32's import and route with one import of `src/tajwid` and one route line. `Library.tsx`: replace S32's tile and the `tajwid` content import with one import and one line rendering the module's tile. `library.css`: remove the `.lib-tj` rules (they move into the module's CSS). `src/content/index.ts`: remove the S32 tajwid block. `src/content/tajwid.json`, `src/core/tajwid.ts`, `src/screens/tajwid/**`: deleted (helpers worth keeping, such as `exampleWords`, move into `src/tajwid/`). The module inside: `index.ts` (feature object `{ on, page: 'tajwid', Page, Tile }`, `Page` lazy-loaded), screens and parts, `tajwid.css`, `logic.ts` (pure), `progress.ts` (the record, uses `src/storage/store`'s `Store` type), `audio.ts` (player on the browser's own `<audio>`; clips found with Vite's `import.meta.glob('./audio/*.ogg', { eager: true, query: '?url', import: 'default' })`, intersected with the manifest), `data/`, `audio/`, `source/`, `README.md`. The module may import `src/ui`, `src/content` (`loadQuran`, types), `src/storage/store`; never another screen.

Not to touch: `src/ui/**`, `src/storage/**` (backup needs no change), `src/screens/quran/**`, Home, `src/content/quran.json`, `package-lock.json`, any dependency, `android/**`. If one of these must change, stop and hand back to the architect.

## 8. Out of scope
- Colour tajwid in the full mushaf; recording or judging the user's voice (no microphone); other riwayat; the source's glossary, cheat sheet and pages other than the lessons.
- Any edit to the lesson text (typos, rewording, our own examples); fixes go to the source's author or wait for the teacher's review, recorded in `docs/decisions.md`.
- Downloading or cutting audio clips (the coordinator does it outside the build); streaming from any site.
- The Quran page's back after «افتح في المصحف» returning to the lesson (goes Home, as every Quran link does today).
- A setting to hide the course (the code flag is enough for now).

## Tasks (in order)
1. Tester writes the failing tests (the five unit files, the DOM file, the e2e file, the old-backup fixture). S32 tests are rewritten for the module, never just deleted: every S32 behaviour that still exists keeps a test.
2. Builder: vendor `source/` from `/tmp/lt` at the pinned commit (verbatim, with `SOURCE.md` and sha256s) → `tools/import-tajwid.mjs` (+ `--check`, `--refs`) → `course.json`, `summary.json`, empty manifest → `logic.ts`, `progress.ts`, `audio.ts` → screens and CSS → `index.ts` → App and Library switch-over → delete S32 files → `package.json` script line → `README.md`.
3. Content checker: run the tool's report; check the 3 byte-for-byte lessons and a sample of 5 more against the source; check every unmatched highlight (a missing light is fine; a wrong light is not: a wrong range is fixed only by the tool's rules, never by editing text); check the inline Uthmani quotes in the lesson text against our mushaf by skeleton and list any that differ; confirm disputed points are still shown as disputed; list everything doubtful for Mahdi and the teacher.
4. Coordinator (outside the build, any time): cut and add the clips with the manifest; `content:check` must stay green with 0 or 139 clips.
5. Tester: `npm run check` green, pictures (8 views, day and night, 3 sizes), `node tools/scope-check.mjs S33`.
6. Reviewer. Then builder adds the factory-log entry, checks the "Tests:" line of D-TAJWID-2 matches the real test names, and sets S33's plan row.

## 5-line summary for Mahdi
1. The Library tile «دروس التجويد» now opens a full free course: 34 lessons in 11 units (Hafs), from «تعلَّم التجويد», shown with a «قيد مراجعة معلّم» label and its source.
2. Each lesson has 4 steps: read the rule, listen to the example verses with the words lit (play, repeat 3 times, slower), read them aloud yourself, then a short quiz with the explanation of each answer.
3. Your progress (lessons done, stars, where you stopped) is saved on the phone and in your backup; a «تدرّب» button mixes questions from the lessons you finished.
4. Everything works offline: the verses come from the app's own mushaf, the voice is Aaqib Azeez (free, no conditions); a verse without a recording simply shows no player.
5. The whole course sits in one folder: to remove it or swap in another source later, we delete or replace that folder and change 2 lines.
