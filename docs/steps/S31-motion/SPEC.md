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
| Quran hold ring | `.lpr` (2085–2096, 3228–3238): a ring above the finger fills in 2 s; when full it turns into a saved mark 🔖 and fades in 0.7 s; the ayah swells 1→1.04→1 in 0.42 s and keeps a gold ribbon | Same ring, mark, swell and ribbon; message «حُفظ موضعك … ستفتح هنا في المرة القادمة» with a 40-60-40 buzz (before: a plain bar under the page) | `QuranPage.tsx`, `quran.css` |
| Quran pages | `qPager` (2483–2493, `.qpgr` 1043–1046): pages sit side by side and follow the finger, snapping one page at a time | Same (before: the page jumped, then slid in) | `QuranPager.tsx`, `quran.css` |
| Left list of today | `.ml` rows (3533, 3547): the summary and each row rise in, 45 ms one after the other; a pressed row shrinks to 98 % | Same | `LeftToday.tsx`, `today.css` |
| Task shown from elsewhere | `.hl` (3350): the task glows saffron and fades in 2.4 s, the list scrolls to it smoothly | Same (before: a fixed ring) | `TaskList.tsx`, `today.css` |
| Progress figures | (2685–2690, 271): bars, ring and chart grow from empty each time the card shows (ring 1.2 s, bars 0.9 s one after the other, chart 0.8 s); a counted number pops gold when it lands | Same (before: drawn full at once) | `Progress.tsx`, `Counter.tsx` |
| Deck at its end | `deckFlip` (2653): asked past the last card, the card nudges up 8 px and back in 0.28 s | Same (before: nothing happened) | `Deck.tsx` |
| Home ring | `#nowRing` (485): fills from empty in 0.8 s | Same (before: drawn full at once) | `Home.tsx`, `home.css` |
| A time finished | (2128, 1771): «أتممت مهام … كاملاً، تقبّل الله منك 🤍», then 1.3 s later «ننتقل إلى مهام …» and the next time opens | Same, with v23's 🤍 on the other finished messages too | `Today.tsx` |
| Opened ayah | `.ay.fl` (1030–1031): lights saffron, holds, fades out in 1.6 s | Same (before: a soft band with a gold line) | `quran.css` |
| Tasbih press glow | `.tsorb.pulse` (1117–1118): a saffron ring spreads 30 px in 0.5 s | Same colours and size | `tasbih.css` |
| Buzz on a tap | `tick` / `inc` / `hz` (2160–2168): 25 ms when an act becomes done, 10 ms otherwise, 30-40-30 when a counter ends, 60-80-60 when the hour's count is reached | Same (before: no buzz on Today) | `Today.tsx` |
| Done check | `.ck` (581–584, 617): an eight-point star drawn in a line; once done it fills green, turns 22.5° and shows its tick in 0.25 s | Same star, fill and turn (before: a plain circle) | `today.css` |

## Notes

- The edge pull leaves alone the drags that belong to something else: the menu's edge, sheets, sliders and a row
  being held to move (D-S31-1).
- Nothing moves when the phone or the app asks for less motion (as v23's `RM`).
- New colours are v23's own, as tokens: `sheetScrim`, `sheetShade`, `sparkCore`, `sparkGreen`, `pullShade`, and for the Quran ring `holdRing`, `holdTrack`, `holdFill`, `holdAyah`, `markAyah`,
  `markRing`, `markRibbon`.

## Tests

- Unit: `sparkle.dom`, `deck-swap.dom`, `pullable.dom`, `ui-parts.dom` (sheet), `today-page.dom` (turn, sparks,
  group fold), `quran-page.dom` (hold ring), `grow.dom` (figures grow), `home.dom` (ring).
- Phone (e2e): `today.spec` checks the turn runs both halves at once and ends in under 1.5 s.
