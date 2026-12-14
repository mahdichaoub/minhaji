# Android (android-build-setup, 10 Dec; v2-plan step C)

- Capacitor wraps the built web app. App id `com.mahdicorp.manhaji`, name منهاجي. minSdk 26 (Android 8), target the API level Google Play requires.
- Fonts packed (Amiri, Amiri Quran, IBM Plex Sans Arabic, Reem Kufi, Oswald; OFL): fully offline, 0 outside requests.
- **Prayer times computed in the app:** Fajr angle 19°, Isha angle 17°, Dhuhr and Maghrib +5 min, per-prayer offsets the user can adjust. Checked against the Ministry of Habous timetable (R20).
- Local notifications: adhan, own adhkar, eve reminders, reminder before a prayer's time ends. Exact alarms need Android's exact-alarm permission (R02).
- Privacy first: no ads, no trackers, no analytics with identifiers.
- Releases later (not MVP): internal test → closed test (12 testers × 14 days) → production. Play Console account is Mahdi's ($25).
