# S25 · Mahdi's three phone gaps

## 1. Goal
Fix the three differences Mahdi found on his phone (15 Dec 20:41), each copied from v23:
1. The Quran bookmark: v23's saffron ribbon on the marked page and a saffron pressed button.
2. The Quran wird task: «أكمل من صفحة N ‹» opens the mushaf at the last page read.
3. A task opened from the list: v23's sheet with «تمّ بحمد الله».

## 2. Rules and behaviours it carries
- v23 is the source of truth (D-S22-4). R04 taps ≥ 48 px (the done button is 56 px). R05, R06, R10 hold. Rule 8: colours only from tokens.

## 3. Screens
Quran page, Today list, task cards and the task sheet.

## 4. Data it owns
None new. It reads the saved last page, today's pages and the khatma.

## 5. Options
v23 copied as is. Not built here: v23's nightly page counter (a new saved value, needs Mahdi's OK) and the «ورد الليلة» card in the index.

## 6. Acceptance tests
`tests/unit/quran-page.dom.test.tsx`, `tests/unit/today-page.dom.test.tsx`, `tests/e2e/quran.spec.ts`, `tests/e2e/today.spec.ts`.

## 7. Files it may touch
- `src/App.tsx`, `src/screens/quran/*`, `src/screens/today/*`
- the tests above, `docs/decisions.md`, this file
