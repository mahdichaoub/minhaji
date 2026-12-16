# 4. «مهامي» (today's wird)

Pictures: `today-list.png`, `today-cards.png`, `today-guided.png`, `today-sheet.png`, `today-not-done.png`, `menu-closed-today.png`. Code: page HTML around L560–570, `renderTabs` L1680, `renderVList` L1737 (list), `renderList` L2757 (cards), `rowHTML` L1707, `chipHTML` L2738, `sheetHTML` L1836, click actions L2148–2263, guided mode L1784–1799, `mlHTML` L2359.

## 4.1 Header (both views)
- Title «مهام <period>» (Reem Kufi 24, e.g. «مهام الظهر») on the right.
- Left, three pill buttons: saffron «▶ ابدأ» (guided mode), a square view switch (list ⇄ cards icon; label «عرض البطاقات» / «عرض القائمة»), white «تعديل البرنامج» (goes to «برنامجي»).
- Progress row: a thin bar (`.pbar`, width animates 0.5 s) and «باقي 16 من 16» (or «تمّ 16 من 16»), and a pill with the list icon and the **day's total left** (e.g. 122) that opens «ما لم أنجزه اليوم».
- **Period tabs** (`#tabs2`, chips): a horizontal row of pills, one per period: الفجر، الظهر، العصر، المغرب، العشاء، النوم. Each pill: a small line icon (`PIC`), the name, a count of what is left (or ✓). The current period's pill has a dot and a dark «الآن» badge; the selected one is saffron-filled. Selecting re-centres the row (`centerTab`). If you come back to the page after more than 10 minutes, it selects the current period again (`show`, L2103).

## 4.2 List view (default, `renderVList`)
1. **Verse banner**: the period's verse/hadith (`p.hd`) in Amiri 19 saffron, e.g. «"أقرب ما يكون العبد من ربه وهو ساجد، فأكثروا الدعاء"». When the period is complete it becomes a green box «بارك الله فيك، أتممت مهام الظهر كاملاً. ثبّتك الله وتقبّل منك.».
2. If the period's prayer is not ticked 45 minutes after its adhan: a saffron-edged note «لم تسجّل صلاة الظهر بعد. إن صلّيتها فاضغط عليها.».
3. **Hour dhikr box** (only during an hour slot, see 4.6): «ذكر هذه الساعة», the dhikr in Amiri, its virtue and source in small text, and on the left the round **bead counter** (saffron ring filling to 100, big number, «من 100») with an «المسبحة» pill under it.
4. **The acts panel**: one row per act (`rowHTML`): on the right the title (17 px bold) with badges («فرض» saffron pill, «ذكري» or «مضاف»), a sub-line (e.g. «4 ركعات», «جماعة», «0 من 8 · باقي 8», «اضغط مع كل ذكر»), and a link «✦ الذكر والفضل» or «✦ الفضل» that opens the sheet. On the left the control:
   - simple act: an **8-point star** outline (`.ck`, 44 px in a 48 px button). Done: the star fills emerald, turns 22.5°, a white ✓ fades in (0.25 s).
   - counted act (`it.n`): a round counter `«c/n»` with a ring filling `--p`%; each tap +1 (scale .92 bounce, 220 ms); full = done.
   - group (`it.list`, e.g. «أذكار بعد الصلاة»): a round chevron button that opens the group's adhkar below (rows grow with `grid-template-rows .35s`); the group is done when all its adhkar are.
5. «برنامج الوقت»: the day-plan blocks for this period, if any (from «وقتي»).
- Tapping a row's title opens its **sheet** (4.4). Ticking the last act of a period shows the green «بارك الله…» box.
- **Auto-advance** (`autoAdvL`, L1775): after an act becomes done, 650 ms later (520 ms if done inside the sheet) the next act not done scrolls into view and flashes (`v13hl`, 2.4 s); if it was done from the sheet, the next act's sheet opens 450 ms later. At the end of a period it moves to the next period with a toast «أتممت …، ننتقل إلى مهام …».

## 4.3 Cards view (`renderList`)
- The page becomes a **deck**: first the **overview card(s)** (verse in Amiri 17 saffron, the missed-prayer note, then a 2-column grid of the period's acts as pills with a star, name and count; done pills turn saffron with ✓; tapping a pill flips to that act's card), ending with a full-width saffron button «ابدأ المهام ‹» (or «أكمل من أول عمل باقٍ») or «بارك الله فيك، أتممت مهام … كاملاً 🤍».
- Then **one card per act** (and per adhkar of a group), with the hour-dhikr card first when in a slot. Each act card shows the period, the title in Reem Kufi, the sub-line, the full text in Amiri (fitted), the virtue box, and a big dark round «تمّ» button with a star (or a counter).
- Swiping or tapping moves with the **card flip** (2.4). When an act is done on its card: **sparkle** + **done glow**, and after 600 ms the deck turns (rotateY flip) to the next act.
- Under the deck: dots and a saffron «القائمة» pill that returns to the overview.

## 4.4 Sheet (`sheetHTML`, L1836; `today-sheet.png`)
- Title (Reem Kufi), ✕ on the left. Content in order: group summary («8 أذكار، أتممت منها 0. ضع علامة على كل ذكر في القائمة.» + «افتح الأذكار في القائمة»), or: description, the **dhikr text** (Amiri 22 on a cream box), «التكرار: …», Quran links («أكمل القراءة من صفحة N ‹»), the page act («صفحتك الليلة: N من 604» with − / + and «افتح الصفحة في المصحف ‹»), the **virtue box** («الفضل:» saffron label, text, source in small muted), then the action: a dark full-width «تمّ بحمد الله» (or for counted acts a − button, a big round counter «اضغط مع كل ذكر، c من n», and reset).
- A done tap closes the sheet after 450 ms.

## 4.5 Guided mode («▶ ابدأ», L1784–1799; `today-guided.png`)
- Switches to the cards view (remembering your view), selects the first period with acts left (`gOrder`: from the current period), and focuses its first act. A **guide bar** (`.gbar`) replaces the header: ✕ «إنهاء الإرشاد» on the left, «<period> · i من n» and a thin progress bar (`.gdf`, width 0.5 s).
- Each act done turns to the next card; between periods a toast «أتممت <period>، ننتقل إلى <next period>». At the end: toast «أتممت كل مهام اليوم، تقبّل الله منك» and the normal view returns.
- If nothing is left when starting: toast «أتممت كل مهام اليوم، تقبّل الله منك».

## 4.6 Hour dhikr (L1453–1460, `checkSlot` L1702)
- From Fajr to the bedtime (default 22:30), each hour (`cfg.rem.every` = 60 min) is a slot, except during a prayer block (Fajr 40 min, Dhuhr 30 or 60 on Friday, Asr 20, Maghrib 25, Isha 30). The 10 hour adhkar (`HZ`) are taken in turn.
- Goal 100 per slot (`HZN`). Reaching 100: toast «أتممت 100 من ذكر هذه الساعة، تقبّل الله منك» and vibration [60,80,60].
- When a new slot starts with the app open: the hour-dhikr toast (15 s, chime) with «ذكرت الله» (counts one).

## 4.7 «ما لم أنجزه اليوم» (`mlHTML` L2359; `today-not-done.png`)
- Full-screen view with a back button and title «ما لم أُنجزه اليوم».
- Top summary card (deep green): a ring with the day's % (e.g. «0%»), «باقي 122 عمل من 122», «منها 30 فات وقتها», and «▶ ابدأ» (guided mode). It enters with `mlup` (rise 14 px, 0.5 s).
- Sections in order **past, now, next**: header with the period name, a status («فات وقته · أتمّه إن استطعت», «الوقت الحالي», «لم يحن بعد») and a red/saffron count badge. Rows: a ring check, the act name (fard in saffron), a sub-line («باقي 8 من 11: …», «0 من 3»), and «‹». Rows rise in one after another (`mlup` 0.45 s, 45 ms apart). Tapping a row closes the view and opens that act (280 ms later).

## 4.8 Edit and reorder
- «تعديل البرنامج» goes to «برنامجي». In edit mode (`editing`) rows that are not fard/plan/own show «إزالة» (hides the act; restore from «برنامجي»).
- **Hold to reorder** (L3107–3160, hold time `HOLD` = 600 ms, L3007): a long press on a row lifts it (`plhold` 0.55 s, then class `drg`, vibrate 25); drag up/down, the list auto-scrolls near the edges (speed = distance/6 px per frame within 56 px of the top or 146 px of the bottom); release drops it and saves the order.
