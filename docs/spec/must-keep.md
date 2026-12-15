# Must-keep features (handoff, 12 Dec 2026)

Mahdi complained each time one of these was lost. Tests: `docs/acceptance.md`.

| Feature | Since |
|---|---|
| Left pull-out menu on every page except Home, also over full-screen views ("always fundamental"); Home keeps its bar. **Replaced on 14 Dec 2026 by Mahdi's choice** ("Yes, bottom tab bar", D-S17-1): one tab bar on every page, «المزيد» for the rest, «الأقسام» in full-screen views. | v16, v19 |
| Alerts on Home; eve reminders (before Friday and each fasting day) | v15, v17 |
| Vertical task list per prayer period | v13 |
| Friday and fasting items only on their days (below) | v14 |
| Guided mode «ابدأ» | v20 |
| Auto-advance everywhere | v21 |
| Coach reader full screen (after the MVP, with the AI step) | v22 |
| Hour dhikr counter: 100 per hour slot, also a tasbih category | v23 |
| «ما لم أنجزه اليوم» list: summary (ring %, left / total, how many past their time, ▶ ابدأ), sections by period (past in red «فات وقته», current, upcoming); a row tap opens the task | v23 |
| Card flip when a card is done (done card turns 0 → −90°, next turns 90° → 0°, about 760 ms; none with reduced motion) | v23 |
| Nour design, new icon family (teal and amber look from S17, Mahdi's pick on 14 Dec, D-S17-2) | v18 |

## Day-specific items
| Item | Period | When |
|---|---|---|
| Fasting (siyam) | Fajr | Monday, Thursday, or hijri 13–15; never in Ramadan or on feast days |
| Ghusl, Al-Kahf (day), Friday virtue | Fajr | Friday |
| Early to the mosque | Dhuhr | Friday |
| Salawat ×100 + Friday dua | Asr | Friday |
| Al-Kahf (night) | Maghrib | Thursday night |

## Known v23 gaps — do not repeat
- Very short screens (≤ 560 px): Home cards too tight, buttons hidden (R10).
- Tasks header wraps on 3 lines at 360 px.
- Fast taps on the tasbih orb partly ignored (count every tap).
- Quran resume uses the first ayah of the last page (resume at the exact place).
- Home brief lists about 100 unfinished tasks on a fresh day (show a short summary + the list entry).
- The left-edge swipe strip sits over overlays.
- No "skip this task" and no on/off for auto-advance (add both as settings in S05).
- «ما لم أنجزه» does not include the hour dhikr (include it).
