# 3. Home «الرئيسية»

Pictures: `home.png` (card 1), `home-card2.png` … `home-card5.png`, `home-night.png`, `bell.png`. Code: header and hero `renderHero` L1660, «الآن» card `renderNow` L2398, deck HTML L558, cards `renderRem` L1751, `ppHTML` L2973, `renderHome2` L2861.

## 3.1 Layout, top to bottom (412 × 915)
1. **Green header** (deep green with a faint geometric pattern), full width, rounded at the bottom under the saffron card.
   - Right: a round location-pin badge (decorative) + text block: «السلام عليكم ورحمة الله» (12 px, muted white), **city** (e.g. «مراكش», bold), then «hijri · weekday day month» (e.g. «6 رجب 1448 هـ · الثلاثاء، 15 دجنبر», date by `toLocaleDateString('ar-MA', {weekday:'long', day:'numeric', month:'long'})`).
   - Left: round **bell** button «التنبيهات» with a saffron count badge (number of alerts, hidden at 0); next to it the **sun** (day) or **moon** (night) picture (decorative).
2. **Saffron «الآن» card** (saffron gradient, rounded, shadow), overlapping the header's bottom:
   - Small line «الآن · وقت <period>» (e.g. «الآن · وقت الظهر»).
   - **Title**: the first act not yet done in the current period, fard first (`nowTask`, L2395), in Reem Kufi (e.g. «صلاة الظهر», «سورة الملك»).
   - Line «باقي X من Y في هذا الوقت» (with «<group> · » first when the act belongs to a group).
   - Bold line «<next prayer> بعد H س M د · الأذان HH:MM».
   - Bottom-left: an **empty ring** (progress of the period, `#nowRing` stroke-dasharray = done/total %); a check appears in it when the period is complete.
   - Buttons (left side, side by side): dark round «تمّ ✓» (marks the act done; becomes «افتح العدّاد» for a counted act or «افتح» for a page act, which open the sheet) and a light «المهام» (goes to «مهامي»).
   - When everything in the period is done: title «أتممت مهام <period>», line «تقبّل الله منك، وثبّتك على الطاعة», button «عدّاد التسبيح».
3. **4 shortcuts**, a row of filled rounded squares (about 56 px) with a white line icon and a label under each, right to left: **المصحف** (orange), **الأربعون** (teal), **التسبيح** (purple-blue), **التقويم** (gold). They open the Quran, Nawawi, tasbih and calendar views from the tapped square.
4. **The home deck**: 5 cards, swiped sideways, dots under them (section 2.4). Swiping past the 5th card goes to «مهامي» (edge pull, 2.1).
5. **The bar** (section 2.2), floating at the bottom.

## 3.2 The 5 home cards
### Card 1 «المتبقي اليوم» (`renderRem`, L1751)
- Top: up to 4 **alerts** (saffron-edged boxes, text 14 px) each with a link «افتحها» that opens that prayer time in «مهامي». If periods earlier today have acts left and no alert already points there, an alert «فاتتك أعمال من: الفجر (12)، … . أتمّها إن استطعت.» is added first.
- Header row: title «المتبقي اليوم» (Reem Kufi) on the right; on the left a «القائمة» button (opens «ما لم أنجزه اليوم») and a saffron «▶ ابدأ» (starts guided mode), and a saffron count badge with the total left (e.g. 109).
- Then **period by period, starting with the current one and wrapping round**: a period row (saffron-tinted when current) «الظهر · الآن» / «الفجر والصباح · فات وقته» with its count on the left; under it up to **4 acts** left (small saffron circle + name, a count like «باقي 8 من 8» or «3/33» on the left), then «و N أخرى ‹» if more. Tapping a period row opens that period in «مهامي»; tapping an act opens «مهامي» on that act.
- The card scrolls inside itself.

### Card 2 «أوقات الصلاة» (`ppHTML`, L2973)
- Header: title «أوقات الصلاة», «n/5 · المسجد m/5», and a pill «التقويم ‹» (opens the calendar).
- 5 rows (فجر، ظهر، عصر، مغرب، عشاء). Each row, right to left: a **round sky picture** of that prayer (`sky(k)`, L2602, colours in 1.2), the name (bold) with a status line under it — «صُلّيت» / «صُلّيت في المسجد» (done), «الوقت الآن» (current, the row is tinted), «لم تُسجَّل» (past, not ticked; red), «بعد H س M د» (the next one); then the **time** (Oswald 18, e.g. 12:32); a **round tick button** (empty circle → emerald with a white check when done; dashed red circle when missed; saffron ring when current); and a **bell** button (on/off adhan alert for that prayer, toggles with a toast «سينبّهك التطبيق عند أذان الظهر» / «أُوقف تنبيه أذان الظهر», `toggleAdh` L2982).
- Footer line: «الشروق 07:24 · اضغط ✓ بعد أن تصلّي، و🔔 لتنبيه الأذان».

### Card 3 Quran (`renderHome2`, L2861; class `lrc`, dark green)
- Small «المصحف» (or «آخر قراءة»), big title «ابدأ ختمتك» (or «سورة …» / «صفحة N»), line «الختمة X% · اليوم A من B صفحة», a white pill button «افتح المصحف ←» (or «أكمل القراءة ←»). Above it, when there is a last place, a small «↻ تابع: سورة … · الآية … · ص N». The **book** picture sits in the bottom-left corner.

### Card 4 Hadith of the day (class `lrc alt`, saffron)
- Small «حديث اليوم · الأربعون النووية» (or «قرأت حديث اليوم ✓»), title = the hadith's name (e.g. «إنما الأعمال بالنيات»), line «الحديث N من 42 · قرأت R», a dark pill «اقرأ الحديث ←», and the **lamp** picture bottom-left. A «↻ تابع: الحديث N» button shows when the last opened hadith is not today's.

### Card 5 «ذكر اليوم» (class `hc dua`)
- Title «ذكر اليوم» with the category name small beside it (e.g. «البركة والرزق»); the dhikr text in Amiri, fitted to the card (max 21 px); a virtue box «الفضل: … · ×N» (tap opens the virtue sheet); two outline buttons «عدّاد التسبيح» and «أذكار <category>». The dhikr changes every day (`day number % count` over library items with text under 260 letters).

## 3.3 Night (`home-night.png`)
From Maghrib to Fajr the whole app uses the night tokens; the header shows the moon. Content is the same.

## 3.4 Bell (`bell.png`)
Opens a sheet «التنبيهات» with every alert (or «لا تنبيهات الآن، ثبّتك الله 🤍»). An alert about a missed prayer has a link «سجّلها الآن» that opens that period. See `12-alerts.md`.
