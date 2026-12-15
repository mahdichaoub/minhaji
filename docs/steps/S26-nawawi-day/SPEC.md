# S26 · The daily Nawawi task (item 2)

## 1. Goal
Copy v23's «حديث اليوم من الأربعين النووية» task (`nw_day`), item 2 of Mahdi's 16:29 brief.

## 2. Rules and behaviours it carries
- v23 is the source of truth (D-S22-4). R04 taps ≥ 48 px, R05, R06, R10 hold. Rule 8: colours only from tokens.
- v23 2888: the task joins the chosen time's tasks while the switch is on.
- v23 1711: its row names today's hadith («الحديث n: title») with «اقرأ الحديث», and opens that hadith.
- v23 2159: ticking reads today's hadith (and adds it to the read list).
- v23 2949–2950: reading today's hadith on its page ticks the task; unreading it unticks.
- v23 2907–2908: «برنامجي» has the switch «حديث كل يوم» and «في وقت».

## 3. Screens
Today (list and cards), the Forty page, «برنامجي».

## 4. Data it owns
`prog.v1` field `nw: { on, pid }` (v23 defaults on, Isha). Mahdi's yes for new saved settings (16:40). A v23 backup brings it in.

## 5. Options
v23 copied as is.

## 6. Acceptance tests
`tests/unit/programme.test.ts`, `tests/unit/backup.test.ts`, `tests/unit/today-page.dom.test.tsx`, `tests/unit/nawawi-page.dom.test.tsx`, `tests/unit/programme-page.dom.test.tsx`, `tests/e2e/today.spec.ts`.

## 7. Files it may touch
- `src/core/programme.ts`, `src/storage/programme.ts`, `src/storage/backup.ts`
- `src/screens/today/*`, `src/screens/nawawi/Nawawi.tsx`, `src/screens/programme/Programme.tsx`
- the tests above, `docs/decisions.md`, this file
