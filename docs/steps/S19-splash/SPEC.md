# S19 · Cinematic opening animation

## 1. Goal
At each launch, a premium opening: emerald darkness, golden light, gold dust, the mihrab emblem rising into place above «منهاجي الإيماني», a light sweep across the name, the tagline «تعلم • قرب • اطمئن», a last halo, then a smooth fade into Home with no blank frame.

## 2. Rules and behaviours it carries
- R17 exception for the opening only (D-SPLASH-1); reduced motion shows the still last frame only.
- R14: back skips the opening and never quits. R18: no timer after it ends. R06: tagline and gold ≥ 4.5 : 1. R10: nothing cut off at 3 sizes. Rule 8: colours only from `SPLASH` in tokens; Reem Kufi for the big name only; a label on the skip button.

## 3. Screens
The opening, over Home.

## 4. Data it owns
None. Nothing saved.

## 5. Options
Plain CSS animations (chosen: no library, GPU only). A Lottie or video file was not used: new library or a big file.

## 6. Acceptance tests
`tests/unit/splash.dom.test.tsx`, `tests/unit/android-shell.test.ts` (opening screen), `tests/e2e/splash.spec.ts`.

## 7. Files it may touch
- `src/ui/Splash.tsx`, `src/ui/splash.css`, `src/ui/tokens.ts`, `src/App.tsx`, `src/main.tsx`, `index.html`, `capacitor.config.ts`
- `android/app/src/main/res/**`
- `tests/unit/splash.dom.test.tsx`, `tests/unit/android-shell.test.ts`, `tests/e2e/splash.spec.ts`
- `docs/steps/S19-splash/**`, `docs/decisions.md`, `docs/plan.md`, `docs/factory-log.md`

## 8. Out of scope
Other screens; the launcher icon; Mahdi's logo file (swapped in when it arrives, D-SPLASH-2).

## 5-line summary for Mahdi
1. A 4.5-second opening at each launch, in emerald and gold.
2. The emblem rises above the name; the name is the focus, with a light sweep.
3. Tap or back skips it; with reduced motion only a still frame shows.
4. The phone's own opening screen is the same emerald, so there is no flash.
5. Your logo replaces the drawn emblem as soon as you send it.
