# 1. Foundations

## 1.1 Page
- `<html lang="ar" dir="rtl">`, everything right to left. Phone first; at ≥ 600 px wide the body gets class `frm` and the app sits in a phone frame (line 446).
- The theme colour meta is `#1f4a46` by day and `#0b1a2a` at night (`applyLook`, L2990).
- Nothing scrolls up and down at page level: each page fits one screen and its content moves **sideways as cards** (decks). Long content inside a card scrolls inside the card only (`fitCard`, L2683, adds class `scr`).

## 1.2 Colours (the final v18 «Nour» tokens, L3381)
Each token is `light-dark(day, night)`.

| Token | Day | Night | Use |
|---|---|---|---|
| `--bg` | #f6f1e6 | #0d1816 | page ground (cream) |
| `--card` | #fffdf8 | #152422 | cards |
| `--ink` | #1b2b27 | #e9f0ec | text |
| `--mute` | #68705f | #a3b5ad | secondary text |
| `--em` | #1b6b5c | #6fd3c2 | emerald: links, active, done |
| `--deep` | #1d4a42 | #1d4a42 | deep green headers, dark buttons |
| `--sf` | #d98314 | #f2a541 | saffron |
| `--sf2` | #f2a541 | #f2a541 | saffron light (glows, ayah flash) |
| `--sfi` | #a35f07 | #f2a541 | saffron as text |
| `--mj` | #3550c8 | #9aaaff | mosque (masjid) blue |
| `--red` | #b9372a | #ff8a7a | missed, warnings |
| `--line` | #e7dfce | #22332c | hairlines |
| `--soft` | #faf6ec | #18261f | soft fills |
| `--hair` | `1px solid color-mix(--line 75%, transparent)` | | dividers |
| `--sh` | `0 1px 2px rgba(60,45,10,.05), 0 16px 36px -18px rgba(60,45,10,.22)` | | card shadow |
| `--sh-lg` | `0 2px 4px rgba(60,45,10,.04), 0 30px 60px -24px rgba(60,45,10,.28)` | | raised shadow |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | | default easing |
| `--ease-out` | `cubic-bezier(.16,1,.3,1)` | | entering easing |

Other fixed colours that matter:
- **Prayer skies** (`SKY`, L1646), 3 stops each, used for the little sky pictures on the prayer card and calendar: fajr #1d2b5a → #b8607a → #f2b27a; dhuhr #2f78cf → #7fb7ea → #d6ebf8; asr #4d7fbe → #e3b46c → #f4dba8; maghrib #262158 → #b5435a → #ef8a4c; isha #060c22 → #101e4c → #1c2d64; nawm #03071a → #091131 → #111b42.
- **Gauge gold** (progress ring, L2819): #f9cd7a → #f2a541 → #ffd98d, knob radial #fff → #ffe2a0 → transparent.
- **Time plan categories** (`CATS`, L1456): din #0f6b52, ahl #b4562f, sport #3550c8, read #7a4e9c, nafs #5b7a2a, proj #c98a0c.
- **Library categories** each have a hue `--h` used for their zellige tile (see `05-library.md`).
- Headers of the main pages are deep green with a faint geometric pattern; the saffron «الآن» card is a saffron gradient (see the pictures and file 15, elements `header`, `.hero`).

## 1.3 The night look (L2972–2990)
- Look setting `cfg.look`: `auto` (default), `light`, `dark`, `claude` (follow the viewer).
- In `auto`, **night = from Maghrib until Fajr** (`isNightNow`: `now >= maghrib || now < fajr`). Night sets `data-theme="dark"` and class `nite` on `<html>`.
- Home's header shows a **sun** by day and a **moon** at night (`#lsky`, decorative, not a button; `SUNI` / `MOONI`). The look changes by itself at Maghrib and Fajr (checked every tick of the clock) or from the look setting.
- Elements with class `vin` enter with `vtIn` (rise 14 px and fade in, 0.42 s `--ease-out`).

## 1.4 Fonts
Loaded from Google Fonts in v23 (pack them in the app): **IBM Plex Sans Arabic** 400/500/700 (all UI text), **Reem Kufi** 500/600/700 (page titles, card titles, big names), **Amiri** 400/700 (dhikr and hadith text, verse banners), **Amiri Quran** (the mushaf), **Oswald** 500/600 (numbers: times, counters, scores).

Measured sizes (CSS px; size / line height, weight):
| Where | Font |
|---|---|
| Page title «مهام الظهر» | Reem Kufi 24/27.6 w600 (22 in guided mode) |
| Card title in guided mode | Reem Kufi 22/28.6 w600 |
| Buttons (primary) | IBM Plex Sans Arabic 13/21.45 w700; «▶ ابدأ» 14/23.1 w700; «ابدأ المهام ‹» 15/24.75 w700; sheet «تمّ بحمد الله» 17/28.05 w700 |
| Greeting «السلام عليكم ورحمة الله» | 12/15 w400 |
| Body notes | 13/21.45 w400, 14/23.1 w400 |
| Tabs counts | 11/18.15 w700; «الآن» badge 10.5 w700 |
| «فرض» badge | 12/16.2 w700 |
| Verse banner on the wird page | Amiri 19/31.35 |
| Dhikr text in a list row | Amiri 17/26.35 |
| Dhikr text on a card | Amiri, fitted between 11.5 and the card's `data-max` (21 on Home's dhikr card, 30 default) by `fitIn`; measured 21–27 px |
| Sheet dhikr text | Amiri 22/45.1 |
| Virtue box «الفضل:» | 15/27 (sheet), 13.5/22.95 (cards) |
| Hadith text | Amiri ~21.3/43.7 (scales with A−/A+) |
| Mushaf text | Amiri Quran 28/56.56 (size 18–40 via A−/A+, default 26) |
| Prayer times | Oswald 18 w500 |
| Faith score | Oswald 66 w700 |
| Tasbih count «000» | Oswald 57.7 w600; timer pill Oswald 14 |
| Tasbih phrase | Amiri 30.9 |

Digits: v23 shows Latin digits in the UI and Arabic-Indic inside the mushaf page and the hadith header.

## 1.5 Icons
Inline SVG line icons, class `svg.ic`: `fill:none; stroke:currentColor; stroke-width:1.65; round caps and joins`. In the bar: 25 × 25, active one stroke-width 1.9 and its `[fill-opacity]` parts filled at .3 (L3381–3386). Home shortcuts are filled rounded squares with a white icon (see `pictures/home.png`). Illustrations: book (`BOOK`), lamp (`LAMP`), sun/moon (`SUNI`, `MOONI`), stars — inline SVG constants in the script (see `16-function-map.md` for the `const` names).

## 1.6 Touch and feel
- Every button has `transition: transform .18s --ease, background-color .25s, color .25s, border-color .25s, box-shadow .25s`.
- Tap bounce: class `tapfx` (scale 1 → .94 → 1, 0.32 s `--ease`) on any tapped button except the big counter, tasbih orb, beads and counters.
- Haptics: `buzz(ms)` = `navigator.vibrate(ms || 12)` (L1592). Values used: 10 (untick, small), 25 (tick done), [30,40,30] (counter reaches its number), [60,80,60] (hour dhikr 100, tasbih set), [20,40,60] (every toast), 8 (tasbih tap).
- Sound: `chime()` (L1701), two sine notes 659.3 Hz then 880 Hz, 0.18 s apart, gain .12, 0.9 s fade, only if `cfg.rem.sound`.
