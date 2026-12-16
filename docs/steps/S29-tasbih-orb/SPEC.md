# S29 · Tasbih press button exactly as v23 — SPEC v1

Status: building · Group: match v23 (fix list) · Go from Mahdi: 15 Dec 2026 at 22:43 ("tasbih button are not as v23")

Design source: `reference/v23/index.html` (read with line ranges) and Mahdi's spec `docs/v23-spec/10-tasbih.md`, `15-style-dictionary.md` (section tasbih) and `pictures/tasbih.png`. Code wins on disagreement.

## 1. Goal
The big «اضغط» button on «عدّاد التسبيح» looks and moves the same as in v23.

## 2. v23 does X, the app now does X
| Part | v23 | App before | App now |
|---|---|---|---|
| Track behind the button | dark sunken pill: `rgba(0,0,0,.22)`, inner shadow `0 2px 10px rgba(0,0,0,.35)`, radius 48, 300 px wide at most, `min(88px,10dvh)` high (lines 1114, 354) | light green pill with a hairline border, 52–84 px | same as v23 |
| Button size | `min(120px,13dvh)`, spills 12 px over the pill top and bottom (line 353) | 60–120 px, inside the pill | same as v23 (Mahdi, 22:59: "Just copy v23 as it is") |
| Button colour | radial gradient at 36% 30%: `#ffe2a8` → `#f6b552` 45% → `#e2861f` (line 1115) | the «الآن» card's gold | same as v23 |
| Button glow | `0 14px 34px -6px rgba(242,165,65,.75)` and a faint 8 px ring `rgba(242,165,65,.12)` | the card shadow | same as v23 |
| Word «اضغط» | 16 px bold, `#173b38` | 19 px bold, text-on-gold | same as v23 |
| Press | scale .93; pulse ring 0 → 30 px saffron, .5 s (`tsp`, lines 1116–1118) | the same, over the card shadow | same as v23 |
| Set done / goal | 60 px glow ring, 900 ms (line 2437) | already the same | unchanged |

## 3. Rules that still hold
R05, R06 (the word on the orb's light spot and body: 4.5 : 1 or more), R08 (colours only in tokens.ts), R12 (the page fits one screen).

## 4. Checks
Unit: the v23 colours in both looks and the word's contrast. Phone sizes (3): the orb's size, the pill's size, the spill over the pill, the colours, the glow, the word; the page still fits one screen; a picture of the button.
