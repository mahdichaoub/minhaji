# S28 · The app icon from Mahdi's picture — SPEC v1

Status: built · launcher icon without the words · Owner of the code: builder · Go from Mahdi: 15 Dec 2026, 20:53 (his picture, "The icons of the app"), 21:38 ("You forget to change the app icon")

Source: Mahdi's picture, kept outside the repo (manhaji-work/icon/mahdi-icon-original.png, 1254 × 1254). Nothing is redrawn: every layer is cut and scaled from it.

## 1. What changes
| Place | Before | After |
|---|---|---|
| Phone launcher icon | S13 amber star on green | Mahdi's picture as an adaptive icon: a ground layer (his green, top to bottom) and an art layer, so each phone gives it its own shape |
| Themed icons (one colour) | the star | the star, kept |
| Play store icon | none | `docs/store/icon-512.png` (512 × 512, no corners: Play rounds them) |
| In-app opening | our drawn arch emblem | his picture without its words (the name and tagline follow it), same rise, glow and light sweep |

## 2. Two versions for Mahdi to choose
- **With the words**: his picture as he drew it (arch, book, moon, «منهاجي الإيماني», «تعلم • قرب • اطمئن»), the art 60 dp wide so it stays inside the 66 dp safe circle.
- **Without the words**: the arch, the book and the moon only, 66 dp wide; `docs/store/icon-512-no-text.png` is its store icon.
Mahdi chose **without the words** for the launcher icon (15 Dec 2026, 22:16). The Play store icon keeps the full design with the words (`docs/store/icon-512.png`); the opening already shows the art without its words. Previews at real phone size, in the circle and rounded-square shapes, go to Mahdi before merge.

## 3. Rules that still hold
R08 (no colours in `src` outside the tokens: the icon is pictures only). The Android opening screen stays the plain emerald ground (D-SPLASH-1).

## 4. Checks
Unit: both layers at all 5 densities (108 dp), the adaptive icon files point at them, the star stays for themed icons, store icon 512 × 512. Phone sizes: the opening keeps the picture's proportions, above the name, inside the screen.
