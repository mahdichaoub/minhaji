# Sounds in the app

Where each recording in the app comes from, so the store listing and the About page can credit them correctly (D-ADHAN-1).

| File in the app | Used for | Source | Licence | Length | Size | SHA-256 |
|---|---|---|---|---|---|---|
| `android/app/src/main/res/raw/adhan_main.ogg` | Dhuhr, Asr, Maghrib, Isha (and Fajr until `adhan_fajr` is in) | Recording B, "The Adhan - Muslim Call to Prayer - Aaqib Azeez.mp3" (voice of Aaqib Azeez), Wikimedia Commons, uploaded by Atcovi, picked by Mahdi on 19 Dec 2026 (D-ADHAN-2); made mono, start silence cut, loudness evened, saved as Ogg Vorbis | CC0 (public domain): no credit required | 1 min 26 s | 0.77 MB | `60013bc782179b9174ffca2718cb720bb6665f74f6dc01f188f13d6cc955033e` |
| `android/app/src/main/res/raw/adhan_makkah.mp3` | Every prayer when «أذان مكة» is the chosen voice (the default, D-ADHAN-3) | "Adhan-Makkah.mp3", sent by Mahdi on 20 Dec 2026, kept as sent (MP3, 8 kbit/s mono, 11 kHz) | Unknown: Mahdi to confirm the source and that it may be shared before a Play release | 3 min 21 s | 0.20 MB | `92dc60b51d048a568f643910ad5ea81c8ed6f8af836b691c92bcbf7f5db9d2c3` |
| `android/app/src/main/res/raw/manhaji_chime.ogg` | The reminders' «نغمة منهاجي» (D-ALERTS-1) | Made for the app with ffmpeg: two sine notes (659 Hz, then 880 Hz 0.18 s later, each fading over 0.9 s), the same chime the app plays while open (v23 «chime») | Our own: no third-party rights | 1.2 s | 5 KB | `03ab08b7e6dbacb3aa27e758919e59215a22febd3ae47da3c8fc31f27eabe49c` |
| `android/app/src/main/res/raw/adhan_fajr.ogg` | Fajr | Recording C (Islamic Center Malmö), not in the app yet | CC BY 3.0: credit «Islamic Center Malmö» on the About page | – | – | – |

Recording A ("Beautiful_adhan.ogg", CC0) was the adhan from 17 to 19 Dec 2026; Mahdi did not like it and it is no longer in the app.

A new sound goes in this table, with its licence, before it goes in the app.
