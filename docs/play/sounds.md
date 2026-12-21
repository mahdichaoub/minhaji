# Sounds in the app

Where each recording in the app comes from, so the store listing and the About page can credit them correctly (D-ADHAN-1).

| File in the app | Used for | Source | Licence | Length | Size | SHA-256 |
|---|---|---|---|---|---|---|
| `android/app/src/main/res/raw/adhan_main.ogg` | Dhuhr, Asr, Maghrib, Isha (and Fajr until `adhan_fajr` is in) | Recording B, "The Adhan - Muslim Call to Prayer - Aaqib Azeez.mp3" (voice of Aaqib Azeez), Wikimedia Commons, uploaded by Atcovi, picked by Mahdi on 19 Dec 2026 (D-ADHAN-2); made mono, start silence cut, loudness evened, saved as Ogg Vorbis | CC0 (public domain): no credit required | 1 min 26 s | 0.77 MB | `60013bc782179b9174ffca2718cb720bb6665f74f6dc01f188f13d6cc955033e` |
| `android/app/src/main/res/raw/adhan_makkah.mp3` | Every prayer when «أذان مكة» is the chosen voice (the default, D-ADHAN-3) | "Adhan-Makkah.mp3", sent by Mahdi on 20 Dec 2026, kept as sent (MP3, 8 kbit/s mono, 11 kHz) | Unknown: Mahdi to confirm the source and that it may be shared before a Play release | 3 min 21 s | 0.20 MB | `92dc60b51d048a568f643910ad5ea81c8ed6f8af836b691c92bcbf7f5db9d2c3` |
| `android/app/src/main/res/raw/manhaji_chime.ogg` | The reminders' old «نغمة منهاجي» (D-ALERTS-1); since D-ALERT-TONE-1 only the rare fallback through the notifications plugin | Made for the app with ffmpeg: two sine notes (659 Hz, then 880 Hz 0.18 s later, each fading over 0.9 s), the same chime the app plays while open (v23 «chime») | Our own: no third-party rights | 1.2 s | 5 KB | `03ab08b7e6dbacb3aa27e758919e59215a22febd3ae47da3c8fc31f27eabe49c` |
| `android/app/src/main/res/raw/alert_nada.ogg` | The alerts' tone «ندى», the default (D-ALERT-TONE-1) | Made for the app (numpy + ffmpeg): one soft bell at 659 Hz with faint overtones, fading over about 2.5 s, then a rest (the alert page loops it) | Our own: no third-party rights | 3.6 s | 8 KB | `b204e3291ac49e8e06cd12f72c70dfc7d7de68cf3375ca0d4272b48d3c187e60` |
| `android/app/src/main/res/raw/alert_nasim.ogg` | The alerts' tone «نسيم» (D-ALERT-TONE-1) | Made for the app the same way: two soft notes going down (880 Hz, then 659 Hz 0.42 s later) | Our own: no third-party rights | 3.4 s | 8 KB | `460e77018b62b0474308d3bff207cff59b005b079c292d5e26cfa4033efddf6d` |
| `android/app/src/main/res/raw/alert_ishraq.ogg` | The alerts' tone «إشراق» (D-ALERT-TONE-1) | Made for the app the same way: three soft marimba-like notes going up (523, 659, 784 Hz, 0.24 s apart) | Our own: no third-party rights | 3.4 s | 9 KB | `5d84126366f1e667ec8e6d0b9785b5921f893c0c759cb1affb4876a0f2cb9afa` |
| `android/app/src/main/res/raw/adhan_fajr.ogg` | Fajr | Recording C (Islamic Center Malmö), not in the app yet | CC BY 3.0: credit «Islamic Center Malmö» on the About page | – | – | – |

Recording A ("Beautiful_adhan.ogg", CC0) was the adhan from 17 to 19 Dec 2026; Mahdi did not like it and it is no longer in the app.

A new sound goes in this table, with its licence, before it goes in the app.
