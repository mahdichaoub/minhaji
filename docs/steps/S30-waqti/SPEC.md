# S30 · «وقتي»: the day planned minute by minute, as v23 — SPEC v1

Status: building · Group: match v23, item 9 of Mahdi's 15 Dec brief (and step 4, "Waqti tab exactly as v23") · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 16:00 "Merge and build it", 16:29 brief, 22:59 "Just copy v23 as it is", 16 Dec 04:19 "you forget to put the schedule in the wa9ti minut by minut as v23"

Design source: `reference/v23/index.html` only (read with line ranges).

## 1. Goal
The third settings tab «وقتي» and the plan it makes work exactly as v23: bedtime and work hours, minutes a day for 6 parts of life, the plan's pieces placed around the prayers zone by zone, and that plan shown on today's page under each prayer time.

## 2. Behaviours copied (v23 place → app)
| Behaviour | v23 | App |
|---|---|---|
| The plan: prayers, sleep, work, then each part's pieces in their best zones, free time | `buildPlan`, `genPcs`, `placePcs`, `_autoPlan`, `reconcile` 1480–1570 | `core/plan.ts` (tests run v23's own code and compare) |
| Plan saved, and read from a v23 backup | `S.cfg` 1481 | `plan.v1` (D-S30-1) |
| Third tab «وقتي», one flat page that scrolls | `#stabs` 318, `setTime` 1952–1964, `.vflat` | `TimeTab` in «برنامجي» |
| «يومي»: bedtime, work switch, hours, day chips | 1953–1957, CSS 768–773 | same |
| «تقسيم وقتي»: name, minutes, slider saved when let go; total against the free time, red when over | 1958–1962, CSS 774–783 | same |
| «يومك بالدقيقة»: zones with free and used minutes, pieces with − / + 5, typed minutes, «✂ قسّم» (new piece flashes green 1.2 s), «✕», hold 0.6 s or drag ⠿ to another zone, sleep at the end, totals, «↺ توزيع تلقائي» | `editorHTML` 3078–3098, buttons 3100–3118, drag 3120–3160, CSS 3404–3442 | same |
| «اليوم كاملاً مع الصلوات والعمل» | 3097 | the timeline in a details box |
| «برنامج الوقت» under each time's acts, with ticks, «الفضل», «رتّب البرنامج» | `renderVList` 1747, `tlHTML` 607–630, 3101 | `PlanTimeline` in the list and the cards |
| Plan rows count in the day's numbers but not in the time's list, «الآن», the next act or «ما لم أنجزه اليوم» rows | `planItems` 1569, `filter(i=>!i.g)` 1752, 1756, 1768, 2361, 2395 | `unitsOf` plan flag, `panelUnits` |

## 3. v23 kept as it is (Mahdi, 15 Dec 22:59)
Its sizes (34 px − / +, 32 px ✕, 40 px ticks, 30 px «رتّب البرنامج», 44 px tabs), 12 px small words and the split button's white on green. The screen checks hold these to v23's own sizes. v23 counts free time as a plan row with no tick, so a time with free time never reaches 100 %; this is copied, and listed for Mahdi.

## 4. Not in this step
Transitions elsewhere (next PRs).

## 5. Checks
Unit: v23 equality for the plan (29), plan rows on today's page (8), the «وقتي» tab (9), «برنامج الوقت» (2). Phone sizes: the tab day and night with pictures, the split flash, the whole day, «برنامج الوقت» on today's page.
