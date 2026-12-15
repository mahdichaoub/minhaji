# منهاجي الإيماني v23: full description for the coder

**Purpose:** let a coder rebuild v23 exactly, screen by screen and move by move, without guessing.
**Source of truth:** the live v23 artifact «منهاجي الإيماني», copied byte for byte in the repo at `reference/v23/index.html` (+ `quran.json`, `nawawi.json`). Every section here names the **line** in that file where the behaviour lives. When this text and the code disagree, the code wins.
**How it was made:** v23 was run in Chromium at 412 × 915 CSS px (a phone), touch on, on Tuesday 15 Dec 2026 at 13:30 (day look) and 20:30 (night look). The pictures and measured styles come from that run. Written 15 Dec 2026.

## Ground rules for the rebuild
1. Copy, don't redesign. Sizes, colours, fonts, texts, timings and easings are given to the pixel and the millisecond: use them as written.
2. Religious text (Quran, hadith, adhkar, virtues, sources) is data: copy it from v23 with the extractor, never retype it.
3. Reduced motion turns every move off (one global rule + a check before every scripted move).
4. Read v23 with `grep -n` then `sed -n 'A,Bp'`. The file is 470 KB; never read it whole.

## Contents
| # | File | What |
|---|---|---|
| 1 | `01-foundations.md` | Colours (day and night), fonts, type sizes, spacing, shadows, icons, the night look rule |
| 2 | `02-frame-and-motion.md` | The 5 pages, the bar, the side menu, page wheel, edge pull, card decks, card flip, full-screen views, sheets, toast, haptics, sound, back button |
| 3 | `03-home.md` | Header, saffron «الآن» card, shortcuts, the 5 home cards |
| 4 | `04-wird.md` | «مهامي»: tabs, list and cards views, ticks and counters, sheet, auto-advance, guided mode, «ما لم أنجزه اليوم», hour dhikr, edit and hold to reorder |
| 5 | `05-library.md` | «المكتبة»: categories, search, detail cards, add to my programme |
| 6 | `06-progress.md` | «تقدّمي»: faith gauge, numbers, week and month, alerts |
| 7 | `07-programme.md` | «برنامجي»: «أذكاري وبرنامجي», «الصلاة والتنبيهات», «وقتي» |
| 8 | `08-quran.md` | «المصحف والحديث»: khatma, list, reader, bookmarks |
| 9 | `09-nawawi.md` | «الأربعون النووية» |
| 10 | `10-tasbih.md` | «عدّاد التسبيح» |
| 11 | `11-calendar.md` | «التقويم وأوقات الصلاة» |
| 12 | `12-alerts.md` | Alerts list, bell, hour dhikr pop-up, adhan, eve reminders |
| 13 | `13-data-and-rules.md` | What is saved, the worship day, periods, counts, score, streak, khatma target |
| 14 | `14-motion-catalogue.md` | **Generated:** every keyframe, transition and scripted move with exact values |
| 15 | `15-style-dictionary.md` | **Generated:** for 27 screen states, every visible element's final size, font, colour, background, radius, padding, border, shadow |
| 16 | `16-function-map.md` | **Generated:** every v23 function and its line |
| | `pictures/` | 28 pictures of v23 (412 × 915), one per state, named as in file 15 |

## Pictures (state → file)
home, home-card2…5 (the home deck), home-night, bell, menu-closed-today, menu-open, today-list, today-cards, today-guided, today-sheet, today-not-done, lib, lib-category, lib-detail, progress, set-prog, set-salat, set-time, quran-list, quran-read, quran-read-night, nawawi, nawawi-hadith, tasbih, calendar.
