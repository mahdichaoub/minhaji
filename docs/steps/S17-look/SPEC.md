# S17 · New look: teal and amber, with the bottom tab bar — SPEC v1

Status: building · Group: 7b (new look) · Owner of the code: builder · Go from Mahdi: 14 Dec 2026 ("Yes, bottom tab bar") and 15 Dec 2026 ("Merge all", which starts this step)

Design source: `/mnt/project-files/manhaji-design/teal-amber-handoff.md` (picked by Mahdi on 14 Dec). This step does the colours, the tab bar, «المزيد», the buttons and Home. S18 does the tasbih counter, the progress screen and the motion moments of the handoff.

## 1. Goal
The app takes the teal and amber look, day and night, and a bottom tab bar on every page (الرئيسية، الورد، المسبحة، المزيد) replaces the left pull-out menu (D-S17-1). Home gets the new layout: teal header, amber «الآن» card, a sheet with six section tiles, then the day's cards.

## 2. Rules and behaviours it carries
- Colours (handoff §1): teal header and dark grounds, a light sheet by day and a teal sheet by night, amber only for what matters now (primary button, active tab, active chip, done marks, the «الآن» card). Every text pair reaches 4.5 : 1 in both looks (R06), checked by `tests/unit/ui-tokens.test.ts`.
- Tab bar (handoff §5.1): white bar by day, teal by night, 4 tabs right to left, the current tab's icon sits on an amber pill, each tab at least 48 × 48 (R04), labels 13 px (R05). It sits at the bottom of every page frame. The other pages open from «المزيد».
- «المزيد»: a page that lists every other page (المكتبة، تقدّمي، برنامجي، الصلاة والتنبيهات، المصحف، الأربعون النووية، التقويم وأوقات الصلاة), each a full-width row of 56 px.
- Full-screen views (a Quran page, a hadith) keep ✕ and back, and get a «الأقسام» button that opens the same list in a sheet, so every page stays one tap away (MK1.3 kept in spirit, D-S17-1).
- Home (handoff §3): teal header with the greeting, city and both dates on the right; the amber «الآن» card; a sheet with rounded top holding six tiles in 3 × 2 (الورد، الأذكار، المصحف، المسبحة، الأربعون، التقويم), each at least 88 px tall; then the deck of the day's cards (unchanged contents). Nothing is cut at 360 × 560 (R10).
- Buttons: primary = amber gradient with dark text, 48 px tall; quiet = white with a hairline.
- Fonts: no new font. Oswald is already in the app (D-S03-1).
- R15 only the deck moves sideways; R21 Latin digits; RTL everywhere.

## 3. Screens
Every page frame (new tab bar), «المزيد» (new), Home (new layout), the design file at `#gallery` (new swatches, the tab bar in place of the menu).

## 4. Data it owns
None. No saved record changes.

## 5. Options
None new. The look setting (light, night, automatic) keeps working.

## 6. Acceptance tests
- Unit `tests/unit/ui-tokens.test.ts` (new colours and pairs), `tests/unit/ui-parts.dom.test.tsx` (tab bar, «الأقسام» sheet), `tests/unit/home.dom.test.tsx`, `tests/unit/app.dom.test.tsx` (tabs and «المزيد» open every page), `tests/unit/today-page.dom.test.tsx`.
- E2E `tests/e2e/look.spec.ts` (new): Home, «المزيد», the tab bar on each tab page, at 3 sizes, light and night, with screen pictures; and the specs that opened pages through the old bar or menu, which now go through the tab bar or «المزيد».
- MK1.1–MK1.3 rewritten for the tab bar (D-S17-1).

## 7. Files it may touch
- `src/ui/**`, `src/App.tsx`
- `src/screens/home/**`, `src/screens/more/**`
- `src/screens/*/*.css` (active chips and done marks turn amber; no layout change)
- `src/screens/today/Today.tsx`, `src/screens/quran/Quran.tsx`, `src/screens/quran/QuranPage.tsx`, `src/screens/nawawi/Nawawi.tsx`, `src/screens/nawawi/HadithCards.tsx` (only if a full view's frame changes)
- `tests/unit/**`, `tests/e2e/**`
- `docs/steps/S17-look/**`, `docs/decisions.md`, `docs/acceptance.md`, `docs/spec/must-keep.md`, `docs/spec/screens.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

About 35 files: above the ~15 of the stop rule, because the tab bar is on every page. Mahdi chose the tab bar knowing it changes every screen (14 Dec).

## 8. Out of scope
The tasbih counter's knob track and dock, the progress chips and arch bars, and the motion moments (S18). The hero carousel's second card (S18). Section icons stay the current family until S18 draws the two-colour set.

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Tester runs checks and takes screen pictures. 4. Reviewer.

## 5-line summary for Mahdi
1. Teal and amber colours, day and night, all readable (4.5 : 1).
2. A bottom bar on every page: Home, Wird, Tasbih, More. The side menu goes.
3. «المزيد» lists every other page.
4. Home: teal header, amber «الآن» card, six section tiles, then your day's cards.
5. Nothing saved changes.
