# 8. «المصحف والحديث» (Quran)

Pictures: `quran-list.png`, `quran-read.png` (cream), `quran-read-night.png`. Code: `openQ` L2445, `closeQ` L2448, `qList` L2450, `qkCard` L2920, `qPageHTML` L2466, `qFill` L2475, `qPager` L2483, `qStep` L2493, `qRead` L2494, `qSetMark` L2495, `jlw` L2538, `qDwell` L2922, `qMarkRead` L2925, `qkTarget` L2919, `qFS` L2444. Text from `quran.json` (Hafs, 604 pages).

## 8.1 Header (full-screen view, opens from the tapped box)
Green header: back «‹» (right), title «المصحف والحديث» (in the reader: «سورة <name>»), and on the left three round buttons: **A−**, **A+** (text size 18 to 40, step 2, default 26; also resizes Nawawi) and **☰** (the index).

## 8.2 Index (`qList`)
A deck of cards:
1. **«ختمتي»** card (`qkCard`): «x / 604» (Oswald), a progress bar, «قرأت اليوم N صفحة من T · لتختم في D يوماً», and day chips **15 / 30 / 60 / 90 / 180 / 365 يوماً** (selected one deep green).
2. **«مظهر المصحف»**: two pills «كريمي» / «ليلي» and a dark button «لفظ الجلالة بالأحمر» (on/off).
3. Two big buttons side by side: saffron **«ابدأ القراءة / آخر قراءة»** (surah name, «صفحة N · أكمل ←») and white **«ورد الليلة»** (or «العلامة» with the bookmark: surah, «الآية a · صفحة p»).
4. Tabs **السور / الأجزاء / الأحاديث / الأدعية** (selected deep green):
   - السور: a «اذهب إلى صفحة (1 – 604)» field with a deep green «اذهب», a search «ابحث باسم السورة أو رقمها», then rows: an 8-point star with the number, the surah name, «مكية/مدنية · N آية», «صفحة p».
   - الأجزاء: «الجزء ١…٣٠», «يبدأ من سورة … · الآية …», «صفحة p».
   - الأحاديث: the 40 Nawawi list (opens Nawawi), «الأربعون النووية · قرأت R من 42». A shimmer skeleton shows while loading.
   - الأدعية: the library categories (open them in «المكتبة»).

## 8.3 Reader
- Pages slide sideways (one `.qpage` per page; current ±1 filled). Arrow keys and swipes turn pages.
- **Page look** (`qPageHTML`): a framed paper page (cream #fdf6e3-like with an ornamental border; night: black with gold). Top line: «سورة <name>» and «الجزء <n>» in Arabic-Indic digits. At a surah start: a **band** with «ترتيبها <n>», «سورة <name>», «آياتها <n>», then the basmala (not for 1 and 9). Ayahs in Amiri Quran with **round ayah medallions** (Arabic-Indic). The page number at the bottom centre. «الله» shown in red when on (`jlw`, the 14 word forms in `JLW`).
- **Hold an ayah 2 s** (`HOLD`): a ring fills around it (stroke-dashoffset 100 → 0, linear), the ayah pulses (scale 1.04, 420 ms), it gets the bookmark and a toast «حُفظ موضعك: سورة …، الآية …. ستفتح هنا في ال…». A plain tap on an ayah with the keyboard sets the mark too («وُضعت العلامة: سورة …، الآية …»).
- Bottom bar: «قرأتُ هذه الصفحة» toggle, the bookmark button (toast «وُضعت العلامة على صفحة N» / «أُزيلت العلامة»), «‹ › » page buttons, theme, and the info line «الجزء n · ختمة x٪».
- **A page counts as read after 25 s on screen** (`qDwell`), or with «قرأتُ هذه الصفحة». Reading all 604: toast «ختمتَ القرآن كاملاً، تقبّل الله منك 🤍», khatma count +1, marks cleared.
- Opening on a given ayah flashes it (`ayFl`: saffron 45% wash fading over 1.6 s).
