# 10. «عدّاد التسبيح»

Picture: `tasbih.png`. Code: `openTsb` L2512, `closeTsb` L2513, `renderTsb` L2504, `tsInc` L2514, `tsBeads` L2612, `tsSlide` L2613, `tsCelebrate` L2428, `tsWeek` L2564; actions `tsinc tsrst tsrg tsvib tsdh tshz tsgoal tsstat` (L2213–2225).

- Full-screen **deep green** view with a pattern, from the tapped box. Header: back «‹», title «عدّاد التسبيح».
- Line: «المجموعة: n» (right) and «المدى: 100» (left; tap cycles 33 → 100 → 1000).
- **Phrase chips** (scroll sideways): first «◷ ذكر الساعة 0/100» (saffron, only in an hour slot), then the phrases (`TSB`): سبحان الله، الحمد لله، الله أكبر، … The selected chip is white.
- The phrase in big Amiri (~31 px, white).
- A timer pill «00:00:00» (Oswald 14), counting since opening or the last reset.
- **The ring**: 33 gold beads on a circle (r 46 in a 120 viewBox, bead r 4.1, gradient `bdG`), a saffron progress arc for the day goal (`#tsRing` dasharray, 0.3 s), a marker bead at the top. In the middle the count **«000»** (3 digits, Oswald 57.7, saffron). Each tap **rotates the bead ring by one bead** (−360/33°, `transform .32s --ease`).
- «هدف اليوم: x من 1000» (tap cycles 100/300/500/1000/3000 with a toast «هدف التسبيح اليومي: N»).
- **The press button**: a big saffron orb «اضغط» in a dark rounded track. Tap: +1, vibrate 8 (if on), a pulse ring (`tsp`: 0 → 30 px saffron shadow, 0.5 s).
- The **week**: 7 small circles (ر خ ج س ح ن ث) filled for days the goal was met; text «ابلغ هدفك اليوم لتبدأ سلسلتك».
- Line ««سبحان الله» اليوم: n · كل الأيام: N» (or the hour-dhikr totals).
- Bottom dock of round buttons: stats (goes to «تقدّمي»), vibration on/off, the hour dhikr, the range, reset.
- **Completing a set** (count % range = 0) or **reaching the goal**: `tsCelebrate` — the number flies up and fades (−90 px, scale 1.9, blur, 700 ms) and comes back from below (450 ms, after 1250 ms); 26 particles burst (1100–1600 ms); the orb glows (60 px ring, 900 ms); a check draws (`chkIn` 1.5 s, `chkDraw` 0.45 s); toast «أتممت 100 من «سبحان الله»، تقبّل الله منك» or «بلغت هدف اليوم: 1000 ذكر، تقبّل الله منك 🤍»; vibrate [60,80,60].
