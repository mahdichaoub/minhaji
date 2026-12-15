# S18 · New look, part 2: tasbih counter, progress, section icons, page turn — SPEC v1

Status: building · Group: 7b (new look) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("Merge and go on", answering "merge PR 16, then start S18")

Design source: `/mnt/project-files/manhaji-design/teal-amber-handoff.md` §4, §5.3, §5.4, §6, §7. S17 did the colours, the tab bar, «المزيد», the buttons and Home.

## 1. Goal
The tasbih counter, the progress screen and the Home section tiles take the teal and amber look, and a page opens with a short page turn. Nothing saved changes.

## 2. Rules and behaviours it carries
- Tasbih counter (handoff §5.3): a teal panel with the count as a big amber Oswald number; under it a track (54 px tall at most) with an amber knob that glows and moves right to left as the set fills; the part already done is lit amber. The tools sit in a teal dock pill, each at least 48 px (R04). Counting by tap on the panel, the set size, the reset and the sound/vibration switches keep working as before.
- Progress (handoff §5.4): the week / month card is teal with chips (the pressed chip amber), bars with a round top (arch), today's bar amber, and the totals as big amber numbers. The chips stay «أسبوع» and «شهر».
- Section icons (handoff §4): the six Home tiles get a two-colour icon set, emerald shapes with exactly one amber detail each, hidden from screen readers (the tile's words name it).
- Motion (handoff §6, §7): a page opens with a page turn of 280 ms (it slides in from the side and fades in). R17 allows page turns and card flips only. The reduced-motion setting stops it, as it stops every motion.
- Colours stay in `src/ui/tokens.ts` (rule 8): three new values, `track`, `trackFill` and `glow` (D-S18-2). Every text pair still reaches 4.5 : 1 (R06).
- R10 nothing cut at 360 × 560; R15 only card decks move sideways; R21 Latin digits; RTL everywhere.

## 3. Screens
المسبحة (counter panel, track, dock), تقدّمي (week / month card), Home (section tiles), every page (page turn).

## 4. Data it owns
None. No saved record changes.

## 5. Options
None new.

## 6. Acceptance tests
- Unit `tests/unit/tile-icons.dom.test.tsx` (new): each icon has emerald shapes and one amber detail. `tests/unit/ui-tokens.test.ts` (new colour values have no raw colour outside tokens).
- E2E `tests/e2e/look2.spec.ts` (new), at 3 sizes, light and night, with screen pictures: the knob starts on the right and moves left as you count, the set fills at 33 and starts again, the dock tools are 48 px; the progress chips and round-top bars; six two-colour icons on Home.
- The tasbih, progress and Home specs that already exist keep passing (counting, set size, nothing cut).

## 7. Files it may touch
- `src/ui/**`
- `src/screens/tasbih/**`, `src/screens/progress/**`, `src/screens/home/**`
- `tests/unit/**`, `tests/e2e/**`
- `docs/steps/S18-look-2/**`, `docs/decisions.md`, `docs/acceptance.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

About 15 files.

## 8. Out of scope (held, for Mahdi to decide)
- The other motion moments of the handoff (count rise, bars growing, chip and tab pill sliding, star drawing, prayer glow): R17 allows page turns and card flips only, and R17 is Mahdi's rule (D-S18-1).
- The hero carousel's second card on Home: Home already has a deck, and a second sideways mover needs a look against R15 (D-S18-1).
- New «اليوم» and «السنة» chips on progress: new data behaviour, not a look (D-S18-1).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Tester runs checks and takes screen pictures. 4. Reviewer.

## 5-line summary for Mahdi
1. Tasbih: teal panel, big amber number, a glowing knob that moves as you count, tools in a dock.
2. Progress: teal card, amber chip, round-top bars, today's bar amber, big amber totals.
3. Home: six section icons in emerald with one amber detail.
4. Pages open with a short page turn; the reduced-motion setting stops it.
5. Nothing saved changes. Other motion is held for your OK (your rule R17).
