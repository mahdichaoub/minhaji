# 9. «الأربعون النووية»

Pictures: `nawawi.png`, `nawawi-hadith.png`. Code: `openNW` L2938, `closeNW` L2941, `nwList` L2844, `nwShow` L2849, `nwToday` L2936, `nwToggle`. Text from `nawawi.json`.

- Full-screen view from the tapped box. Green header: back «‹», title «الأربعون النووية» (or «الحديث ١»), A− / A+ and ☰ on the left.
- **Index** (a deck): card «تقدّمك في الأربعين» «R / 42» with a bar and «جمعها الإمام النووي رحمه الله: اثنان وأربعون حديثاً من أصول الدين، مع مصدر كل حديث. اقرأ حديثاً كل يوم.»; a saffron card **«حديث اليوم»** «n. <title>» «‹»; then the 42 rows (star with number, title, «✓ قرأته» / «لم تقرأه بعد»), split over cards.
- **A hadith** is split over cards **by measuring** what fits each card (binary search on word count, `nwShow`): the first card has a framed head (title in Reem Kufi, «الحديث ١ من ٤٢ · الأربعون النووية»), then the text in Amiri (~21 px, follows A−/A+). Card numbers «i/n» bottom. The last card ends with «قرأتُ هذا الحديث» (→ «✓ قرأته، بارك الله فيك (اضغط للتراجع)») and «› السابق» «الفهرس» «التالي ‹».
- Today's hadith: the first not read, else (day number % 42) + 1; once read as today's it stays today's. Finishing all 42: toast «أتممت الأربعين النووية كاملة، بارك الله فيك 🤍».
