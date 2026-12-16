# S31 — v23's transitions and effects, copied as they are

Mahdi, 16 Dec 2026 04:19: "The transition the effect the smoothness … work on the transition effect" (with
15 Dec 22:59: "Just copy v23 as it is"). Source: `reference/v23/index.html` and the motion catalogue
(`docs/v23-spec/14-motion-catalogue.md` in the v23 guide).

| What | v23 does | The app now does | Where |
|---|---|---|---|
| Done card turn | `deckFlip(d,to,true)` (2652–2664): both cards at once, the old one turns away in 0.38 s, the new one waits edge-on then turns in, 0.76 s in all | Same keyframes, same times, both at once (before: out, then in, 1.14 s) | `src/ui/Deck.tsx` `turnSide` |
| Sheet | `.shbg` fades in 0.3 s, `.sheet` slides up 0.38 s cubic-bezier(.2,.8,.2,1), leaves after 320 ms; a pull down of more than 90 px from the top closes it, a shorter pull springs back; 44×5 grab bar; 24 px top corners | Same | `src/ui/Sheet.tsx`, `ui.css` |
| Sparks | `sparkle(btn,true)` (2729–2733): 26 sparks from the done button, every third round, green ones, 1–1.5 s, gone after 1.8 s; the button swells and glows 0.9 s | Same, on the task cards | `src/ui/sparkle.ts` |
| Counter press | `patchToday` (2782): a counted tap that does not finish presses the big counter 0.92→1.03→1 in 0.24 s | Same | `Today.tsx` |
| Done glow on counters | `doneGlow` (2681): the button pops for 0.42 s, counters too | Same (before: plain buttons only) | `today.css` |
| Deck swap | `deckSwap` (2636): a new time's cards, another settings tab, another library shelf rise 10 px from 97 % in 0.38 s | Same | `Deck.tsx` `useDeckSwap` |
| Edge stretch and page pull | `pullable` (2711–2727): a sideways drag at an end stretches up to 11 % from the pulled side, springs back in 0.5 s; on a main page a deck pulled past its end names the next page past 70 px and goes there past 140 px | Same, on every page; full views stretch only | `src/ui/pullable.ts`, `Shell.tsx` |
| List of adhkar | `.subs` (640–642): grows open and folds shut in 0.35 s; `.chev` 44 px round button, arrow turns over in 0.3 s | Same (before: opened at once, + / − sign) | `TaskList.tsx`, `today.css` |
| Buttons | `button` (837): transform 0.18 s, colours 0.25 s | Same | `ui.css` |
| Left menu closing | `body.navmin .nav` (3212): the rail slides back off the left edge and fades in 0.42 s | Same (before: it vanished at once) | `PullMenu.tsx`, `ui.css` |
| Message after a tap | `celebrate(msg)` (1866): one dark green bar, a buzz of 20-40-60 ms | Same bar on Today, Tasbih, Nawawi and Quran (before: four different small messages). Tasbih keeps its own vibration switch | `Celebrate.tsx` |

## Notes

- The edge pull leaves alone the drags that belong to something else: the menu's edge, sheets, sliders and a row
  being held to move (D-S31-1).
- Nothing moves when the phone or the app asks for less motion (as v23's `RM`).
- New colours are v23's own, as tokens: `sheetScrim`, `sheetShade`, `sparkCore`, `sparkGreen`, `pullShade`.

## Tests

- Unit: `sparkle.dom`, `deck-swap.dom`, `pullable.dom`, `ui-parts.dom` (sheet), `today-page.dom` (turn, sparks,
  group fold).
- Phone (e2e): `today.spec` checks the turn runs both halves at once and ends in under 1.5 s.
