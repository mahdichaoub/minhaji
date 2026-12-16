# 5. «المكتبة» (library of adhkar)

Pictures: `lib.png`, `lib-category.png`, `lib-detail.png`. Code: `renderLib` L2791, `libGridCards` L2789, `libTile` L2787, `openLd` L2809, `ldCard` L2803, `ldPx` (parallax) right after, `closeLd`. Data: the library `L` (categories) and `LI` (items) in the script; copy with the extractor.

## 5.1 Main view
- Green header «مكتبة الأذكار» (Reem Kufi, white).
- A search field «ابحث: مغفرة، القبر، الرزق، الميزان…» with a search icon. Search ignores harakat and treats أإآ=ا، ة=ه، ى=ي; it searches name, text, virtue, category name and goal. Results: «N نتيجة» card + tiles; none: «لا نتائج — جرّب كلمة أخرى مثل: مغفرة، الجنة، الهم، أو تصفّح الفئات في الأعلى.»
- **Category tiles**, 2 columns × up to 3 rows per card (rows = clamp(1, 3, floor((H+10)/195))); more categories go to the next card of the deck. Each tile: a white card with a **zellige square picture** in the category's hue `--h` (`tileSVG`), the category name (bold), its goal (small), and «N أذكار وأعمال» (+ «، M في برنامجك») in the hue colour.
- Changing category or search swaps the deck with `deckSwap` (cards rise 10 px from scale .97, 380 ms `cubic-bezier(.16,1,.3,1)`).

## 5.2 Inside a category (`lib-category.png`)
- A **strip of category chips** at the top (each with a dot in its hue; the current one filled); it scrolls so the current chip is centred.
- A head card: back button «›», the zellige picture, the category name (h2) and intro text, then «goal · N أذكار وأعمال · M في برنامجك».
- Item tiles (`libTile`), 2 columns, tile height between 92 and 124 px: name (bold), the first 70 letters of the text, the count («×3», «مرة واحدة», or a word), and a ✓ badge if it is in your programme.

## 5.3 Detail (`lib-detail.png`)
- Opens with the **box-to-screen morph** (2.5). Header: back «‹» and «i / n» (position in the category).
- A deck, one card per item of the category (or of the search results). Each card: a **hero band** in the category hue with a pattern (`.ldbg`), small category name, title in Reem Kufi; the text in Amiri (fitted; virtues in IBM Plex when the item is a deed); Quran links; «التكرار: N»; the virtue box; then «+ أضف إلى برنامجي».
- **Parallax** while swiping (`ldPx`): the hero's background, title and body move at different speeds with k = clamp(−1.2, 1.2, offset ÷ width).
- «+ أضف إلى برنامجي» opens a picker «في أي وقت تريد هذا الذكر؟» with one button per period (disabled where already added). Added: pills «في الظهر ✓ ×» (× removes), and the button becomes «+ أضف لوقت آخر». Each add vibrates.
