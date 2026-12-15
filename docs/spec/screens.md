# Screens and navigation (mvp-spec v7, updated by the handoff)

## Navigation
- Pages hold **cards in horizontal decks** with dots or a counter «3 / 12» and ‹ › arrows. Neighbour cards shrink and fade; at the edge the card stretches (Android 12 style); pulling harder moves to the next page with a zoom and fade.
- Long sections (programme, day plan, surah or hadith lists) are split into cards to fit the screen height.
- **Newer decision (handoff, v19):** Home has a horizontal bottom bar; every other page, and every full-screen view, has the **left pull-out menu**.
- **Newest decision (Mahdi, 14 Dec 2026, D-S17-1):** every page has one **bottom tab bar** (الرئيسية، الورد، المسبحة، المزيد); «المزيد» lists the other pages; a full-screen view has ✕ and «الأقسام». The pull-out menu is gone.
- **Audit rule R15:** lists (the vertical task list) scroll down; only decks move sideways.

## The 9 screens
| # | Screen | Content |
|---|---|---|
| 1 | الرئيسية Home | Orange «الآن» card; 8 round icons; cards: last Quran reading, hadith of the day, prayer times, «صلواتي اليوم» (5 circles), «ذكر اليوم» (text size fitted); today's brief with the «ما لم أنجزه اليوم» entry; alerts |
| 2 | ورد اليوم Today | Overview card (chips per act, «ابدأ الورد / أكمل من أول عمل باقٍ»), then one card per act: dhikr text large, virtue (tap to read all), round counter or «تمّ». Done → sparkles + glow, then the next card (card flip, v23). «تعديل» opens برنامجي. The vertical task list per prayer period is a must-keep view. |
| 3 | المكتبة Library | Category tiles (4–6 per card), then one card per dhikr with «أضف إلى برنامجي» |
| 4 | تقدّمي Progress | مقياس الإيمان (arc + number counting up to the score), today (ring %, bars per period), week/month, أرقامي (6 tiles: prayers, mosque, qada, khatma pages, tasbih today, hadiths read), score parts, tasbih, alerts. Numbers animate each time their card shows (from 0 up: R08). The coach card comes after the MVP. |
| 5 | برنامجي My programme | Fixed tabs; content in cards; add your own dhikr in 2 cards (1. the dhikr, 2. how many and when) |
| 6 | المصحف Quran | Page by page, كريمي (light) and ليلي (night) modes, ayah number medallions, «الله» in red (option), index in cards, bookmarks, khatma target |
| 7 | الأربعون النووية Nawawi | Index in cards; a long hadith spread over cards (1/3, 2/3…), the last with «قرأتُ هذا الحديث» |
| 8 | التقويم وأوقات الصلاة Calendar | 7-day strip + special days, countdown, prayer times in cards |
| 9 | عدّاد التسبيح Tasbih | Fits one screen (sizes by height), daily goal, 7-day streak; hour dhikr as a category (v23) |

## Alerts
- App open: toast + sound + vibration at adhan, at fixed-time adhkar, and 30 minutes before the end of an unticked prayer's time.
- App closed (MVP, S14): phone reminders for the same events, plus eve reminders (day before Friday and each fasting day).

## Data (what v23 stores, to import in S15)
v23 keeps `manhaj.v1` on the phone (settings `cfg.my`, `cfg.nw`, `cfg.kd`, `cfg.hoff`; khatma `qk`; Nawawi `nw.r`; Quran `qln`, `qth`, `qred`; per day `u_<id>[_<prayer>]`, `nw_day`/`nwn`, `qpg`/`qpk`, `tsb`, hour dhikr `hz`/`hzs`; tasbih goal `tsbc.goal`). The spiritual day runs **from Fajr to Fajr**.
