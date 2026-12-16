# 11. «التقويم وأوقات الصلاة»

Picture: `calendar.png`. Code: `openPT` L2421, `closePT` L2424, `renderPT` L2588, `ptToday` L2407, `special` L2572, `hj`/`hijri` L1659, `PT` L1503.

- Full-screen **deep green** view; it opens with a **clip-path reveal** from the tapped element (`--ct --cb --cl --cr` insets → full, 0.5 s `--ease-out`). Header: back «‹», title «التقويم وأوقات الصلاة», a settings button (sliders icon) on the left that opens «الصلاة والتنبيهات».
- **Month box** (translucent white on green): ‹ › week buttons, the hijri date big («6 رجب 1448هـ»), the Gregorian date small («الثلاثاء، 15 دجنبر 2026»), then a strip of **7 days** (3 before, 3 after the selected): weekday name, day number (big), hijri day (small); the selected day is a saffron pill; today is marked; a dot under days with a special event. Special-day lines show under the strip; «العودة إلى اليوم» when away from today.
- **Today** (`ptToday`): «الصلاة القادمة: العصر · بعد», the countdown **«1 س 42 د»** in big saffron Oswald, «الأذان 15:12», a city pill «مراكش». Then (next card) the 7 rows: sky picture, name with a status («صُلّيت», «لم تُسجَّل», «حان الآن»), «باقي N من M في المهام» / «تمّت كل المهام», time; الشروق «نهاية وقت الفجر». Tapping a prayer row opens that period in «مهامي». Note: «الأوقات محسوبة لمدينة مراكش وتقريبية. اضبطها على أذان مسجدك من زرّ الضبط في الأعلى.»
- **Another day**: the 6 times (Dhuhr named «الجمعة» on Friday) and «التاريخ الهجري محسوب وقد يختلف بيوم عن رؤية الهلال في المغرب؛ اضبطه من «الصلاة والتنبيهات».».
