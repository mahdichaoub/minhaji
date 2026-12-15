# S22 · v23 today: reorder, rows, decks, done turn — SPEC v1

Status: building · Group: 7d (match v23 exactly, step 3) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("0.6 s, 5 Rajab" at 13:27, "Merge and build it" at 16:00, brief at 16:29)

Design source: `reference/v23/index.html` only (read with line ranges). Each behaviour below copies v23's own timing.

## 1. Goal
Today's tasks move and answer the finger exactly like v23.

## 2. Behaviours copied (v23 place → timing)
| Behaviour | v23 | Timing |
|---|---|---|
| Hold a task to lift it, drag to a new place, the others make room; the page scrolls near its edges once the task has moved | hold engine (3121-3160) | hold 0.6 s; edge 56 px, bottom +90 px |
| Rows of a time rise in one after another when the time opens | `rowIn` | staggered |
| Card decks: no arrows; dots (window of 7, current one a wide gold pill with a glow); tap or keys move | `deckNav` | 0.3 s |
| Side cards shrink and fade while the deck moves | `deckFx` | scale −8 %, fade −50 % per card |
| Task deck: a finger swipe turns the card in 3D (sideways or up-down) | `deckFlip`, `flipSwipe` (2671-2676) | 0.55 s, 45° |
| «القائمة» pill goes back to the task list from any later card | deck menu | — |
| A done card turns away, the next turns in, gold glow and button pop | `doneGlow` (2679-2681) | out 0.38 s, in 0.76 s, glow 0.52 s |

## 3. Rules that still hold
R04 (48 px taps: the dots sit in one 48 px strip), R05, R06, R10, R12. R09's «2 من 5» counter gives way to v23's dots (D-S22-2). R17 and R18 are cancelled where v23 differs (D-S22-4).

## 4. Not in this step
The today page's top (`.thd`, icon tabs with «الآن»), Home's layout and the guided card's look are saved aside and come back after the 10 behaviours of the 16:29 brief.

## 5. Checks
Unit: deck dots, window of 7, keys, swipes, pill, done-turn timing. Phone sizes (360×560, 360×690, 412×915): hold-to-reorder by touch, R04/R05/R06/R10 on every card.
