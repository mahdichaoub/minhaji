# S27 · Home exactly as v23 — SPEC v1

Status: building · Group: match v23, review fix step 11 (done before the rest, at Mahdi's word) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026, 21:16 ("Cette page la n est pas comme dans v23 ou sint les icons aussi les effet travail sur le ux et ui"), with his review report of 21:01 (H1–H5, H7, M2)

Design source: `reference/v23/index.html` only (read with line ranges). Side by side first: `tests/e2e/home-v23-side.spec.ts` opens v23 and the app at the same phone size, at 21:15 and 13:30, and saves both pictures.

## 1. Goal
Home looks and works like v23's Home, area by area.

## 2. Behaviours copied (v23 place → app)
| Area | v23 does | The app now does |
|---|---|---|
| Header sky | navy starry sky after maghrib, green by day (`starsDone` 1647, header CSS) | same, by the time of day (`hero-sky`, `is-night`) |
| Sun / moon beside the bell | `lsky` 1674, `MOONI`/`SUNI` 2967, CSS 3265 | same drawings, `home-lsky` (decorative, as v23) |
| Now card ring | empty ring at the lower corner, no % | same, `now-ring`, no % |
| Next prayer line | «… · الأذان HH:MM» | same |
| Now card buttons | small round pills | `pbtn` pills (48 px tap area kept) |
| Four shortcuts | filled coloured squares (`.qa`/`.qai` 68, 321, 366) | same colours (`TILES`), white icons |
| Body | cream (or dark) sheet with a round top over the header | `home-sheet` |
| First card | alerts on top (`.rma`), «المتبقي اليوم», «القائمة», «▶ ابدأ», count, then acts by period with dots (`remBox` 1752-1764) | same (`RemainingCard`) |
| Card count | 5 cards, no alerts card | 5 cards |
| Prayer card | Kufi title, outlined «التقويم ‹» chip | same |
| Quran card | dark green, «↻ تابع» chip, white pill, book picture (`lrc` 2559) | same |
| Hadith card | saffron, dark pill, lantern | same |
| Dua card | centred Amiri text, virtue box with a saffron edge that opens the full text (`.dua`, `.dcf` 214-215, 330), outlined pills | same |
| «▶ ابدأ» | starts the guided walk (`gstart` 2200) | opens the tasks page and starts the guide |

## 3. Rules that still hold
R03, R04 (48 px touch boxes), R05 (13 px text), R06 (4.5 : 1, new header colours added to the contrast pairs), R08 (colours in the tokens only), R10.

## 4. Not in this step
- Swiping past the last card to the next page (H8, M5) comes with item 6, "swipe between pages".
- The Hijri date stays as decided (5 Rajab).
- The dua «أذكار …» button still opens the library page; v23 opens the category there. Listed for the final difference list.

## 5. Checks
Unit: sky and moon at night, ring with no %, «الأذان HH:MM», 4 coloured shortcuts, 5 cards with the alerts inside the first, «القائمة» and «▶ ابدأ», rows per period (at most 4, fard marked), counts add up, virtue box opens. Phone sizes: Home and each card pass R04/R05/R06/R10 in both looks; alerts show inside the first card; side-by-side pictures with v23.
