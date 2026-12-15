# 6. «تقدّمي» (progress)

Picture: `progress.png`. Code: `renderDash` L2819, `iman` L1626, `stats` L1596, `streak` L1591, `animCard` L2685.

Header: green, title «تقدّمي», subtitle «مقياس الإيمان وثباتك في البرنامج يوماً بعد يوم». Content: a deck of 7 cards (numbers count up from 0 in 1.1 s when a card is shown; bars grow 0.9 s `--ease`, 70 ms apart).

1. **«مقياس الإيمان»** (deep green card, «آخر 7 أيام واليوم»): a 220 × 220 **arch gauge** — 270° dial with tick marks (white 28%), the gold gradient arc (#f9cd7a → #f2a541 → #ffd98d) filling to the score, a glowing **knob** (radial #fff → #ffe2a0) at the arc's end that rotates into place (`.rknob` `transform 1.3s --ease`), labels 0 and 100 at the ends. In the centre the score (Oswald 66 bold, saffron), «من 100», and a level pill: ≥ 80 «ممتاز» (#7fe0b8), ≥ 60 «جيد» (#a9e6c9), ≥ 40 «في الطريق» (#f0b84a), else «يحتاج عناية» (#ff9d8a). Bottom: 3 tiles «أيام الثبات» (streak), «في المسجد اليوم», «% مهام اليوم».
2. **«اليوم»** (date): a ring with today's % and one bar per period «الفجر … a/b».
3. **Week / month**: chips «أسبوع» / «شهر»; a column chart of each day's % (min height 6%, today highlighted), day letters ح ن ث ر خ ج س under the week (date numbers every 5th day for the month); totals «معدّل الإنجاز %» and «مجموع التسبيح»; a line «صاعد N نقطة عن الأسبوع الماضي» / «نازل …».
4. **«أرقامي»** («آخر N أيام كاملة»): 6 coloured tiles with an icon: ★ الصلوات الخمس x/5N (#2f9e61), ⌂ في المسجد (#1f8a7a), ↺ صلوات القضاء (#c0612b), ۝ صفحات الختمة x/604 (#8b5cf6), ◎ تسبيح اليوم (#eb8f2c), ✦ من الأربعين x/42 (#4f6fe8).
5. **«مكوّنات المقياس»** («من 100»): one bar per part with its value, then the note `IMNOTE`.
6. **«عدّاد التسبيح»** (this week / month): top 6 phrases with totals (hour dhikr counted as «ذكر الساعة»), or «لم تبدأ التسبيح في هذه المدة بعد.»; button «افتح العدّاد».
7. **«المنبّه والمرشد»**: the first 2 alerts, the coach button (AI, not in the MVP), and the save status line.

## Score (`iman`, L1626)
Weighted mean of the parts that have a value, over the last 7 days (not before the first day) plus today so far:
| Part | Weight | Value |
|---|---|---|
| الفرائض في وقتها | 35 | prayers ticked ÷ prayers due (today only those whose time has come) |
| الجماعة في المسجد | 10 | mosque ticks ÷ prayers due |
| السنن والأذكار | 20 | mean day % |
| القرآن | 10 | share of days with any Quran act or page read |
| قضاء الفوائت | 10 | make-up done ÷ planned |
| الاستمرار | 15 | min(1, streak ÷ 14) |
Streak = consecutive days with all 5 prayers ticked, counting back from today (or yesterday if today is not complete).
