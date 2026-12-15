# 2. Frame, navigation and the shared moves

Pictures: `home.png`, `menu-closed-today.png`, `menu-open.png`, `today-sheet.png`, `bell.png`. All timings are exact; reduced motion skips every move.

## 2.1 The five pages
Order (`VORD`, L2110 area): **الرئيسية (home) → مهامي (today) → المكتبة (lib) → تقدّمي (dash) → برنامجي (set)**. They sit side by side in `#pager` (horizontal scroller), one `.page` each.

### Page wheel (`goView`, L2110)
Changing page by the bar or menu plays a 3D vertical wheel:
- Duration **600 ms**, easing `cubic-bezier(0.22,1,0.36,1)`.
- Going forward (to a later page): the current page goes `translateY(0) rotateX(0) scale(1), opacity 1` → `translateY(-100%) rotateX(45deg) scale(.9), opacity 0`, origin `50% 0%`. The new page comes `translateY(100%) rotateX(-45deg) scale(.9)` → `none`, origin `50% 100%`.
- Going back: the same with the signs and origins reversed.
- A second tap during the wheel finishes the first wheel at once.

### Sideways scroll effect between pages (L2869–2871)
While `#pager` scrolls, each page away from the centre gets `scale(1 − 0.1k)`, `opacity 1 − 0.6k` and a 28 px corner radius, where k = distance from centre ÷ page width (0 to 1).

### Edge pull (`pullable`, L2714)
On every page and on the full-screen views (Quran, Nawawi, calendar, library detail):
- A sideways drag that starts at the end of a horizontal scroller (or anywhere if there is none) **stretches** the scroller: `scaleX(1 + k)`, k = 0.11 × (1 − e^(−|dx|/240)), origin on the side pulled from. Starts after 10 px; cancelled if the drag is more vertical.
- Release: springs back with `transform .5s cubic-bezier(.2,.9,.25,1.2)`.
- If the pulled scroller is a **card deck** on a main page, a hint pill (`.pullh`) appears at 70 px showing the next page name («‹ مهامي» or «المكتبة ›»), and a release past **140 px moves to the next/previous page** with the page wheel. This is how swiping past Home's last card goes to «مهامي».

## 2.2 The bar (Home only)
- A floating rounded bar at the bottom of Home with 5 buttons (icon over label): الرئيسية، مهامي، المكتبة، تقدّمي، برنامجي. The active one sits on a saffron pill (`.nav .ind`) that slides to it with `transform .5s --ease-out` (`moveInd`, L2106: `translateX(-100% × index)`). Icons: `transform .35s --ease`.
- Visible only on Home with no full-screen view open (`navSync`, L2099).

## 2.3 The side menu (every other page)
- On every page except Home, the bar is hidden (`body.navmin`) and a **saffron edge tab** shows on the left edge, vertically centred: 16 × 92 px, button `#navFab` «افتح القائمة» with a grip icon. A faint 18 px strip (`.nedge`) runs down the left edge.
- Tap the tab: the menu opens as a **vertical white pill** of the 5 buttons next to the left edge (picture `menu-open.png`); each button drops in with `v13drop` (from `translateY(-26px) scale(.9)`, opacity 0, to none; 0.5 s `cubic-bezier(.22,1,.36,1)`). The current page's button is on the saffron pill.
- The menu closes by itself after **6 s** (`navOpen`, L2101), on any tap outside it, or after choosing a page. Transitions: `.nav` `transform .42s cubic-bezier(.22,1,.36,1), opacity .2–.25s`; `.navfab` `opacity .25s, width .25s`.

## 2.4 Card decks (every page)
Content is a horizontal deck of cards (`.deck`), snapping one card at a time, with dots below.
- **Card stretch while scrolling** (`deckFx`, L2645): each card away from the centre gets `scale(1 − 0.08k)` and `opacity 1 − 0.5k`.
- **Dots** (`deckNav`, L2647): one button per card «البطاقة i من n», at most 7 shown (the ends smaller when there are more). The current dot is a long saffron pill; others small dots. Width and colour change in 0.35 s `cubic-bezier(.22,1,.36,1)`. On the wird's card view a «القائمة» button sits beside the dots and goes back to card 1.
- `deckGo` (L2641) scrolls smoothly to a card; snapping is switched off during the move and back on at `scrollend` (or after min(1600, 300 + |dx| × .5) ms).
- When a card becomes current: its numbers count up from 0 in **1100 ms** (`countUp`, ease-out cubic), bars grow (`[data-w]`, 70 ms apart), columns grow (`[data-h]`, 50 ms apart, 14 ms for the month), arcs fill, needles rotate (`animCard`, L2685). Long text is fitted to the card (`fitCard`, `fitIn`, L2683).

### Card flip (the wird's card view, `deckFlip`, L2652)
- Swipe on the wird deck (`flipSwipe`, L2671): sideways more than **45 px** and 1.2× more than vertical → next/previous card; vertical more than **55 px** and 1.4× more than sideways (and not inside a scrolling text) → next (up) / previous (down).
- Normal flip: the old card is cloned and goes `perspective(1200px) translateY(0) rotateX(0) scale(1)` → `translateY(∓100%) rotateX(±45deg) scale(.9), opacity 0`; the new one comes from `translateY(±100%) rotateX(∓45deg), opacity .3` → `none`; **550 ms** `cubic-bezier(0.22,1,0.36,1)`.
- "Turn" flip (after an act is done): old card `perspective(1300px) rotateY(0) scale(1)` → (18%) `scale(1.03) brightness(1.06)` → `rotateY(-90deg) scale(.95) brightness(.8)` in 380 ms `cubic-bezier(.5,0,.75,.3)`; new card `rotateY(90deg)` held to 50%, then (86%) `rotateY(-6deg) scale(1.01)` → `rotateY(0)` in **760 ms** `cubic-bezier(.2,.75,.25,1)`.
- Flipping to the same card (at an end) gives a small bounce: up 8 px and back in 280 ms.

## 2.5 Full-screen views (Quran, Nawawi, tasbih, calendar, alerts list, library detail)
- They **open from the tapped box** (`ovIn`, L2626): the view scales from the tapped element's size (k = max(.14, min(.9, max(w/W, h/H)))) with its origin at the tap's centre, opacity 0 → 1, **440 ms** `cubic-bezier(.2,.85,.25,1)`; its children rise 12 px and fade in, 360 ms, delay 140 ms, `cubic-bezier(.16,1,.3,1)`. Without a recent tap (1.5 s) they just fade in.
- Close (`ovOut`, L2632): back to the box, scale 1 → k, opacity 1 → 0, **320 ms** `cubic-bezier(.4,0,.6,1)`.
- Library detail (`openLd`, L2809) opens with a true box-to-screen morph: from `translate(box.left, box.top) scale(box.w/W, box.h/H)`, opacity .6, to none, 480 ms; its parts rise 18 px, 400 ms, delays 170 + 50 ms each.
- Calendar uses a clip-path reveal: `.ptv` `clip-path .5s --ease-out`, contents `opacity .35s .12s, transform .45s .1s`.
- Quran and tasbih views also have `transform .45s --ease-out`.
- Each view has a round back button «‹» at the top right of its green header. Opening a view pushes a browser history entry; the phone's back button closes the top thing in this order: sheet, coach, alerts list, library detail, Nawawi, Quran, calendar, tasbih (L2617–2620).

## 2.6 Bottom sheet (`openSheet` / `closeSheet`, L1853–1854)
- Slides up from the bottom over a dimmed backdrop: `.sheet` `transform .38s cubic-bezier(.2,.8,.2,1)`, `.shbg` `opacity .3s`. A grab handle at the top; a round ✕ «إغلاق» on the left; title in Reem Kufi on the right (picture `today-sheet.png`).
- Close: backdrop tap, ✕, back button, or after a done tap (450 ms later). Hidden 320 ms after closing. Focus returns to the row that opened it.

## 2.7 Toast (`celebrate`, L1866)
- A card that rises at the bottom with one line (IBM Plex Sans Arabic 19 px, class `dk`). `transform .35s --ease, opacity .35s`. Stays **3.5 s**. Each toast also vibrates [20,40,60].
- The hour-dhikr toast is different: it has the dhikr text and a button «ذكرت الله», stays **15 s**, vibrates [30,60,30] and plays the chime (`checkSlot`, L1702).

## 2.8 Celebration effects
- **Sparkle** (`sparkle`, L2729) when an act becomes done from its card: 26 particles from the button's centre (every 3rd gold `c`, some green `g`), each flying out R + 40–110 px (R = .55 × button size) with a turn and a 26 px fall, 1000–1500 ms `cubic-bezier(.16,1,.3,1)`; the button itself scales to 1.12 with a gold glow `0 0 34px 10px rgba(255,217,141,.75)` and a ring that spreads to 46 px, 900 ms.
- **Done glow** (`doneGlow`, L2679) on the card: ring `0 0 0 6px rgba(244,180,70,.55), 0 0 38px 6px rgba(244,180,70,.45)` at 40%, 520 ms; button 1 → 1.12 → .97 → 1, 420 ms.
- Counter tap: the counter button scales .92 and back, 220 ms. Hour-dhikr bead: .88 → 1.04 → 1, 320 ms.
- Row tick in the list: the star check (`.ck svg`) fills and turns (`fill .25s, stroke .25s, transform .25s`), a highlight `v13hl` (saffron wash 30% + 3 px ring, fading over 2.4 s) on the next row when auto-advance moves to it.
- New list rows enter with `rowIn` (rise 10 px, 0.55 s `--ease-out`).
