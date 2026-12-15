# S21 · v23 frame and motion on every page — SPEC v1

Status: building · Group: 7d (match v23 exactly, step 2 of 4) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("Keep the 2 rules" at 13:18, "Merge and go on" at 14:28, "The drop down menu the swipe and other effect do everything" at 14:31)

Design source: `reference/v23/index.html` only (read with line ranges). Every effect below is copied with v23's own timing.

## 1. Goal
Moving round the app feels exactly like v23: the same bar, the same left edge tab and side rail, the same page wheel, screens that grow out of the box you tapped, the calendar's widening window and the small bounce on each press.

## 2. Effects copied (v23 place → timing)
| Effect | v23 | Timing |
|---|---|---|
| Home bar: floating pill, saffron marker that slides to the chosen item, chosen icon lifts | `.nav`, `.ind` | marker 0.5 s; icon 0.35 s |
| Home bar folds away when you leave Home | `navmin` | 0.4 s |
| Left edge tab on every page but Home (16 × 92 saffron tab, grip lines, widens when pressed) | `.navfab` in `navmin` | appears in 0.4 s |
| Side rail of the 5 main pages, slides in from the left | `navopen` | 0.42 s cubic-bezier(.22,1,.36,1) |
| Rail buttons drop in one after another | `v13drop` | 0.5 s, 60 ms apart |
| Rail closes by itself, by a tap elsewhere, Esc, back, a page scroll or a drag left (>36 px) | `navT`, outside click | 6 s |
| Drag right from the left edge opens the rail, with a short buzz | `.nedge` touch | >28 px, buzz 12 ms |
| Page wheel between the 5 main pages: out page lifts and tilts away, new page comes up from below | `goView` | 0.6 s, tilt 45°, scale 0.9, perspective 1200 px |
| Screens (Quran, Nawawi, tasbih, alerts) grow from the tapped box; children rise | `ovIn` | 0.44 s; children 0.36 s after 0.14 s |
| They shrink back into the box on close | `ovOut` | 0.32 s |
| With no tapped box, a screen slides up | `.qv` | 0.45 s |
| Calendar opens as a rounded window widening from its icon; content rises | `ptv` clip-path | 0.5 s; closes 0.48 s |
| Tap bounce on every button but the bar, rail, counters and cards | `tapfx` | 0.32 s, down to 0.94 |
| Main page tops: deep green header, big title 26 px, one grey line under it | `.mhero` | — |
| Other page tops: back arrow «رجوع», centred title 17 px | `.ovh` | — |

Not added, because v23 has none: a sun or theme button in the tops, a day-night fade.
Kept for step 3: the today page's own top (`.thd`), rows sliding in (`rowIn`), the 0.6 s hold to reorder.

## 3. Rules and behaviours it carries
- R06 contrast and R18 no idle timers hold (Mahdi, 13:18: "Keep the 2 rules"). The rail's 6 s timer runs only while the rail is open.
- R05: the rail's words stay 13 px (v23: 12 px).
- R04: the edge tab's touch area is 48 × 120 round the 16 × 92 tab.
- R11 and R17 wording: see D-S21-1. The behaviour follows v23 on Mahdi's word; the rule text waits for his OK.
- Reduced motion stops every move.

## 4. Data it owns
None.

## 5. Acceptance tests
- Unit `ui-parts.dom.test.tsx`: the rail (5 items, 6 s close, outside tap, Esc, drag left, edge drag), main and other page tops, the wheel and open moves with their v23 timings.
- E2E `v23-frame.spec.ts` (new), 3 sizes: wheel, open and close from the tapped box, calendar reveal, tap bounce, the tab covers no text on 6 pages, pictures half way through each move. `ui-gallery`, `v23-look`, `programme` and `today` updated for the rail.
