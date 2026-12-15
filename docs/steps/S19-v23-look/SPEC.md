# S19 · v23 look, part 1: colours, green headers, v23 bar and side menu, finger swipe — SPEC v1

Status: building · Group: 7c (v23 look and gaps) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("All 9 gaps", "Bring back the v23 look too", then "Build it" on the plan PDF «Manhaji plan v23 look and 9 gaps»)

Design source: `reference/v23/index.html` only (read with line ranges): Nour colours line 3382, green header `.hero` line 453 and `.mhero` line 906, star lattice `.l-wall` line 454, location pin `.loc2` lines 3258–3264, saffron «الآن» card `.ps` line 464, bar `.nav` lines 853–902, side rail lines 3211–3226.

## 1. Goal
The app looks like v23 again. S17 and S18 (teal and amber, 4-tab bar, «المزيد») are taken out. Home and every page get v23's dark green patterned header, Home's «الآن» card is v23's saffron card, Home keeps v23's 5-tab floating bar, and the other pages keep the left pull-out menu, now drawn as v23's narrow side rail that slides in from the left. A finger swipe moves every card deck.

## 2. Rules and behaviours it carries
- Colours: v23's Nour (cream, emerald, saffron) stay in `src/ui/tokens.ts` (rule 8). New values: `head`, `headHi`, `headLo` (the green header), `headCard`, `headInk`, `headMute`, `headGold`, `headLine`, `headMint` (pin), `goldHi`, `goldLo` (the saffron card). The star lattice is built from `headInk` in `look.ts` (no raw colour in CSS).
- R06: every text pair reaches 4.5 : 1. v23's grey on the header (#b9d2cc) gives 4.37 on the light corner, so it is nudged to #c4dbd5.
- R11: the menu stays open until closed (✕, the dimmed area, back, or a page). Its handle sits in the page header (v23's saffron round button), so it never covers text. v23 closed the rail by itself after 6 s; that is not kept (R11).
- R17 (one line added with Mahdi's OK): the pull-out menu may slide in from the left edge (about 0.4 s), as in v23. Reduced motion stops it.
- R04 48 dp taps, R05 13 px text (v23's 12 px rail labels become 13 px), R10 nothing cut at 3 sizes, R15 only card decks move sideways, R21 Latin digits, RTL everywhere.
- Finger swipe (Mahdi, 15 Dec): cards were scroll containers with `overscroll-behavior: contain` on both sides, which kept a sideways finger inside the card, so the deck never moved. Now only the up-down side is contained.
- The S12 bell, the S13 back button fix and the S14 and S15 cards keep working.
- The Android icon and reminder colour follow the new tokens: saffron star with a green centre on v23 green.

## 3. Screens
Home (green header, pin, saffron card, floating bar), every page header, the pull-out menu, every card deck.

## 4. Data it owns
None. No saved record changes.

## 5. Options
None new.

## 6. Acceptance tests
- Unit: `ui-tokens.test.ts` (new pairs at 4.5 : 1), `android-shell.test.ts` (icon colours from the tokens), `ui-parts.dom.test.tsx` (menu still opens, closes, marks the page).
- E2E `tests/e2e/v23-look.spec.ts` (new), 3 sizes, light and night, with screen pictures: the green header and saffron card on Home, the 5-tab bar with the saffron current item, the green page header, the side rail (narrow, at the left, current page marked, stays open), the slide-in with motion on and none with reduced motion, an edge swipe opens it, and a real touch swipe on a Home card shows the next card.
- The specs that already exist keep passing; the S12 and S15 specs reach «تقدّمي» and «برنامجي» from the bar again.

## 7. Files it may touch
More than 15: the look reaches every screen, which Mahdi OK'd with the plan (rule 11). The revert of S17 and S18 touches their own files.
- `src/ui/**`, `src/screens/**`, `src/App.tsx`
- `android/app/src/main/res/**`, `capacitor.config.ts`
- `tests/unit/**`, `tests/e2e/**`
- `docs/steps/S19-v23-look/**`, `docs/spec/must-keep.md`, `docs/spec/screens.md`, `docs/audit-rules.md` (the R17 line), `docs/decisions.md`, `docs/acceptance.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

## 8. Out of scope (next steps)
- S20: v23 pictures (water drop, lantern, Quran stand, prayer skies), the beaded tasbih ring, the cream mushaf page, the green calendar.
- S21: gaps 1 to 4 and long-press reorder. S22: gaps 5 to 9.
- Held: the Waqti tab, qada, the daily Nawawi and khatma cards, the alert switches. Swiping past the last card to change page stays out (R15).

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Tester runs checks and takes screen pictures. 4. Reviewer.

## 5-line summary for Mahdi
1. v23 colours again: cream, emerald, saffron. Teal and amber are gone.
2. Dark green patterned headers on Home and every page; Home's «الآن» card is saffron again.
3. Home keeps v23's 5-tab floating bar; other pages open v23's side menu, which slides in from the left.
4. Cards now slide with your finger (a style was blocking it).
5. Nothing saved changes.
