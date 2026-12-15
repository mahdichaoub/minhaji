# S20 · v23 look, part 2: v23 pictures, beaded tasbih ring, cream mushaf page, green calendar — SPEC v1

Status: building · Group: 7c (v23 look and gaps) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("Build it" on the plan PDF «Manhaji plan v23 look and 9 gaps», then "Merge and go on" after S19)

Design source: `reference/v23/index.html` only (read with line ranges): the pictures `BOOK`, `LAMP`, `ART` and `sky()` lines 2597–2609, the tasbih dial line 1134 with styles lines 98–110, 293–359 and 987–997, the mushaf paper lines 135–154 and 1045–1054.

## 1. Goal
The pictures and the three special pages look like v23. Home's Quran card shows v23's book on its stand and the hadith card shows v23's lamp. Each prayer on the calendar has v23's small sky picture. The calendar and the tasbih pages are dark green like v23. The tasbih counter is v23's ring of 33 beads that turn one bead per dhikr, with the big round press button under it. The mushaf page is v23's cream paper with a double gold frame, framed surah headers and an eight-point medallion behind each ayah number.

## 2. Rules and behaviours it carries
- Colours: every colour of the pictures stays in `src/ui/tokens.ts` (`ART_COLOURS`, copied from v23) and the new palette fields (bead, paper, medallion and band colours), rule 8. The pictures are v23's own drawings, kept as fixed markup with each colour filled from the tokens; every copy gets its own gradient ids.
- The pictures have no words and are hidden from screen readers (they only decorate).
- R06: the new text pairs (paper ink, paper grey, ayah number on the medallion, surah name on the band, green page words) reach 4.5 : 1 in both looks.
- R12: the tasbih page still fits the phone at 360×560 with nothing scrolling; the dial and the press button shrink with the screen height.
- R04: the press button is at least 68 px; R05 13 px text; R10 nothing cut at 3 sizes; R21 Latin digits on the counter (the mushaf keeps its own digits).
- The mushaf page looks (كريمي and ليلي) keep working: the ليلي page is a dark paper with the same frames.
- Reduced motion stops the bead turn (global rule from S19).

## 3. Screens
Home (Quran and hadith cards), «التقويم وأوقات الصلاة», «عدّاد التسبيح», «المصحف» page.

## 4. Data it owns
None. No saved record changes.

## 5. Options
None new.

## 6. Acceptance tests
- Unit: `ui-tokens.test.ts` (new pairs at 4.5 : 1, no raw colours), `art.test.ts` (new: every picture is filled, quiet, with its own ids), the tasbih page tests keep passing.
- E2E `tests/e2e/v23-pictures.spec.ts` (new), 3 sizes, light and night, with screen pictures: the book and lamp on Home, a sky beside each prayer and the green calendar, 33 beads that turn with each press and nothing scrolling on the tasbih, the framed cream paper with medallion numbers and the band header on the mushaf.
- The specs that already exist keep passing (tasbih, calendar, quran, home).

## 7. Files it may touch
About 21 files with tests and docs (12 in the app): the look reaches four screens, which Mahdi OK'd with the plan (rule 11).
- `src/ui/**`, `src/screens/home/**`, `src/screens/calendar/**`, `src/screens/tasbih/**`, `src/screens/quran/**`
- `tests/unit/**`, `tests/e2e/**`
- `docs/steps/S20-v23-pictures/**`, `docs/decisions.md`, `docs/acceptance.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

## 8. Out of scope (next steps)
- S21: gaps 1 to 4 (guided card picture and virtue, morning and evening dhikr dedupe, Home prayer-times card, today list) and the long-press reorder.
- S22: gaps 5 to 9, then the new test app and the phone check.
- The other v23 pictures (mosque, rug, drop, moon) come in with the S21 guided cards that use them.

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Tester runs checks and takes screen pictures. 4. Reviewer.

## 5-line summary for Mahdi
1. v23's pictures are back: the book and the lamp on Home, a small sky beside each prayer.
2. The calendar and the tasbih are dark green, like v23.
3. The tasbih is v23's ring of 33 beads that turns one bead per press, with the big round button.
4. The mushaf page is v23's cream paper with gold frames and star medallions on the numbers.
5. Nothing saved changes.

## Rework: step 1 of "match v23 exactly" (Mahdi's OK, 15 Dec 2026, 13:18: "Keep the 2 rules")

After the side-by-side review (manhaji-work/Manhaji v23 vs S19 side by side.pdf), Mahdi chose to copy every v23
function, effect and gesture, keeping only the contrast rule (R06) and the battery rule (R18). This step now also does:

- Tasbih exactly as v23 (reference lines 1095–1146, 2504–2517, 987–994): phrase chips in a sliding row (hour dhikr
  first, with its n/100), the phrase in big letters, the session stopwatch 00:00:00 (ticks once a second while shown,
  stops while hidden: R18 allows a timer whose screen changes), the gold three-digit number,
  the day's target as the ring round the beads and the line under it, the Press button's glow ring on each press,
  at a finished set or target the tick that pops, draws itself and fades, the number flying up and back, 26 gold sparks and a wide glow (tsCelebrate), the week circles in a soft panel, and
  the bar of five round buttons (reset, range, target, vibration, stats) in v23's order. The picker sheet goes.
- Fixes for the first CI run: calendar rows fit at 360×560, verse numbers stay at 13 px.
- Calendar as v23 (glass date card, big gold countdown, city chip, settings button, circle reveal): next commit.

The rule-line changes that copying v23 needs in docs/audit-rules.md (R05 12 px menu words, R11 menu closes after 6 s,
R15 up/down swipe on card decks, R17 v23's motion) wait for Mahdi to OK that exact text: the guard keeps that file
for him. Motion added here is stopped by the reduced-motion setting, as R17 still requires.
- Calendar as v23 (done): the date and the 7 days sit in one glass card; the next prayer reads «الصلاة القادمة: X · بعد», then a big gold «N س M د», then «الأذان HH:MM»; a city chip; the prayer rows are v23's rounded boxes with the sky picture, the time in large numbers and status badges; the sunrise row is faded; the head button reads «ضبط الأوقات»; the page opens as a circle growing from the tapped point (0.5 s), stopped by reduced motion.
- Mahdi's answers (15 Dec 2026, 13:27, "0.6 s, 5 Rajab"): holding a task to reorder takes 0.6 s as v23 (step 3); the hijri date stays as built (5 Rajab today).
