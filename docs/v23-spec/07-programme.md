# 7. «برنامجي» (programme and settings)

Pictures: `set-prog.png`, `set-salat.png`, `set-time.png`. Code: `renderSet` L1918, `setProg` L1966, `myCard` L2891, `myForm` L2895, `qaCard` L1906, `setSalat` L1928, `setTime` L1952, `buildPlan` L1538, `cfgChanged` L2052, `doBackup` L2312, `applyImport` L2318, `doICS` L2323, `askNotif` L2964.

Header: green, title «برنامجي», subtitle «اختر أذكارك وعددها ووقتها، وهدف ختمتك، والصلاة والتنبيهات.». Under it **3 tabs** in a pill group (grid of equal columns, 44 px high, 13 px text; the selected one deep green with white text): **«أذكاري وبرنامجي»** (`prog`), **«الصلاة والتنبيهات»** (`salat`), **«وقتي»** (`time`). Each tab's content is a deck of cards (`.fs` sections).

## 7.1 «أذكاري وبرنامجي»
1. **«أذكاري الخاصة»**: your own adhkar, each with «تعديل»; empty text «لم تضف ذكراً خاصاً بعد. مثال: «لا حول ولا قوة إلا بالله» 33 مرة بعد العصر.»; dark button «+ أضف ذكراً».
   - Editor, 2 cards: «ذكر جديد · 1 من 2» «اختر الذكر أو اكتبه» (ready phrases `MYPRE` + a text box) → «التالي ‹»; «كم مرة؟ ومتى؟ · 2 من 2»: count chips, «متى؟» (after chosen prayers / at an hour / morning / evening / before sleep, `WHEN`), the hour field, «حفظ» «إلغاء» «حذف». Errors: «اختر ذكراً أو اكتبه أولاً.», «اختر صلاة واحدة على الأقل.», «اختر الساعة.». Saved: toast «حُفظ ذكرك، وسيظهر في مهامك في وقته».
2. **«قضاء الفوائت»**: on/off; «طريقة التوزيع» (عدد خاص بكل صلاة / عدد يومي يوزّعه التطبيق); «مع أي صلوات؟» day-style chips; a number per prayer or a daily total; off text «القضاء موقوف: لا يظهر في مهامك ولا في التنبيهات.».
3. **Extras**: «الأربعون النووية» — «حديث كل يوم» on/off and «في وقت» (period), «افتح الأربعين النووية»; **«ختمة القرآن»** — days to finish (chips 15/30/60/90/180/365, `qkd`), progress, «ابدأ ختمة جديدة» (tap twice: «اضغط مرة أخرى لتأكيد بدء ختمة جديدة», 4 s).
4. **«البرنامج الثابت»** «افتح أي وقت لتشغّل أو توقف أعماله وتغيّر عددها. الفرائض ثابتة لا تُوقف.», then one card per period «الفجر — n من m مفعّل»: each act with a count field (for counted acts) and an on/off switch (fard locked), added library adhkar with «إزالة», and «+ أضف ذكراً لهذا الوقت من المكتبة».
5. **«ورد القرآن قبل النوم»**: «الصفحة التالية في المصحف» number field.

Switch style (`.tog`): track and knob, `background .2s`, knob `inset-inline-start .2s`.

## 7.2 «الصلاة والتنبيهات»
1. **«النسخ الاحتياطي»**: save status line; «نسخة من كل بياناتك في ملف» «تنزيل»; «استرجاع نسخة سابقة» «اختر ملفاً»; confirm box «سيستبدل هذا بياناتك الحالية بنسخة <date> (أيام مسجّلة: N).» «استرجع» / «إلغاء». After restore: toast «✓ استُرجعت…».
2. **«المدينة وأوقات الصلاة»** «اضبط كل صلاة بالدقائق لتوافق أذان مسجدك.»: «المدينة» select (11 Moroccan cities, `CITIES`); «التاريخ الهجري» with − / + days (−2 to +2); one row per prayer with − / + minutes (−30 to +30) and the time.
3. **«المظهر»** «نهاري فاتح، وبعد المغرب سماء ليلية.» and «الألوان» (auto / light / dark / Claude).
4. **«التنبيهات»**: «تنبيه عند الأذان», «إشعارات الهاتف من المتصفح» (asks permission), «ذكر بين الصلوات» → «تفعيل ذكر الساعة», «ذكر جديد كل» (minutes), «صوت التنبيه», «تذكير والتطبيق مغلق» → «أضف إلى تقويم الهاتف (30 يوماً)» (an .ics file with prayer and dhikr reminders for 30 days, `doICS`).
5. **«التطبيق على شاشة هاتفك»**: how to add to the home screen (Android Chrome / iPhone Safari).

## 7.3 «وقتي» (day plan)
1. **«يومي»** «يبدأ يومك مع أذان الفجر. حدّد وقت نومك وأوقات عملك.»: «وقت النوم» (time, default 22:30), «عندي عمل بأوقات ثابتة» switch, «يبدأ العمل» 09:00, «ينتهي العمل» 17:00, «أيام العمل» round day chips (إثنين … أحد; selected ones deep green).
2. **«تقسيم وقتي»** «كم دقيقة تريد كل يوم لكل جانب؟ يوزّعها التطبيق حول الصلوات في أنسب الأوقات.»: one slider per category (`CATS` colours, a diamond marker, the value «60 د»): الدين: قرآن وذكر وعلم 60، الأهل والعائلة 90، الرياضة 45، القراءة والتعلّم 30، النفس: راحة وقيلولة 30، مشاريعي الشخصية 90; «المجموع» and «الوقت المتاح اليوم».
3. **«يومك بالدقيقة»**: the timeline built by `buildPlan` (L1538): prayers as fixed blocks (Fajr 40, Dhuhr 30 or 60 Friday «صلاة الجمعة», Asr 20, Maghrib 25, Isha 30 min), work cut around them, then each category placed in the free gaps of its preferred zones (`pref`), up to bedtime. Rows are draggable (hold to reorder, kind `plan`); new rows flash `plnew` (green ring 14 px, 1.2 s).
