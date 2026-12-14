# S03 · Design file Nour and shared screen parts — SPEC v1

Status: built · Group: 2 · Owner of the code: builder · Group OK from Mahdi: 14 Dec 2026 ("Yes, start group 2")

## 1. Goal
One look for the whole app (colours, fonts, sizes, icons, night look) and the shared parts every screen reuses: card deck, pull-out menu, sheet, full-screen view, counter, number animation and the back button order.

## 2. Rules and behaviours it carries
- R01 fonts packed (5 families, OFL, local files only): `tests/unit/ui-tokens.test.ts`, e2e `ui-gallery` (fonts load, no outside request).
- R04 taps at least 48 dp, R05 text at least 13 px, R10 nothing cut off: `ui-tokens` (sizes) and e2e `ui-gallery` (every card, menu, sheet, at 3 phone sizes, light and night).
- R06 contrast at least 4.5:1 for every text pair in both looks: `ui-tokens` and e2e `ui-gallery`.
- R08 number animation counts up from 0, never below 0: `tests/unit/ui-parts.dom.test.tsx`.
- R09 dots match the cards; above 7 a counter «3 / 12»: `ui-parts`.
- R11 menu stays open until closed, its handle covers no text: `ui-parts`, e2e `ui-gallery`.
- R14 back closes the top layer first and stays in the app: `ui-parts`, e2e `ui-gallery`.
- R16 one night look for dark mode and after Maghrib: `ui-tokens` (lookFor), e2e `ui-gallery`.
- R17 page turns and card flips only; reduced motion stops all motion: `ui.css`, e2e `ui-gallery`.
- R18 no timer left running: `ui-parts` (CountUp stops).
- R21 every button has a name; right-to-left; Latin digits: `ui-parts`.
- Pick 7: Reem Kufi for big titles only (24 px and up): `ui-tokens`.
- Rule 8 (no raw colour outside the design file): `ui-tokens` scans `src/`.
- MK1.1 Home keeps its bar, MK1.2 other pages use the left pull-out menu, MK1.3 full-screen views get the menu too: `ui-parts`.
- MK10 Nour tokens, MK11 offline fonts.

## 3. Screens
A design-file page at `#gallery` (for screen pictures and checks, not for users): colours, fonts, icons, buttons with sheet and full view, counter and number animations, a list from the content. Source of the look: v23 `:root` colours and the Nour notes in `docs/spec/`; calendar icon from `reference/v23/index.html` line 557.

## 4. Data it owns
None stored. The look setting (auto, light, night) is read later by settings (S09/S10).

## 5. Options
Look: auto (default: night with dark mode or between Maghrib and sunrise), light, night. Reduced motion follows the phone.

## 6. Acceptance tests (written first)
- `tests/unit/ui-tokens.test.ts`, `tests/unit/ui-parts.dom.test.tsx`, `tests/unit/app.dom.test.tsx`.
- `tests/e2e/ui-gallery.spec.ts` (saves screen pictures in `screens/`, uploaded by GitHub as "screen-pictures").

## 7. Files it may touch
- `src/ui/**`
- `src/App.tsx`
- `tests/unit/ui-*`
- `tests/unit/app.dom*`
- `tests/e2e/ui-*`
- `.github/workflows/check.yml`
- `.gitignore`
- `docs/decisions.md`
- `docs/index.md`

## 8. Out of scope
Real screens (S04 on), settings page, Android back button wiring (S13).

## 5-line summary for Mahdi
1. One design file: colours for day and night, 5 packed fonts, sizes and 20 icons.
2. Shared parts every screen will reuse: card deck, left pull-out menu, sheet, full view, counter.
3. Every button at least 48 dp, text at least 13 px, all text readable in both looks.
4. Phone back closes the top sheet or menu first and never leaves the app by surprise.
5. GitHub now saves screen pictures of every check, so you can see each group before you merge.
