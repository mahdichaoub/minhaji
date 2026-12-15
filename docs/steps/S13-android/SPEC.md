# S13 · Android shell: the app as an Android app, offline, with the back button — SPEC v1

Status: building · Group: 8 (Android and your data) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("Merge and add", answering "merge the alerts (PR 18) and add the 4 Android packages for step 13")

Android notes: `docs/spec/android.md`. Decision of 12 Dec 2026: Capacitor, app id `com.mahdicorp.manhaji`, minSdk 26.

## 1. Goal
The same app, wrapped as an Android app: it opens from its own icon, works with no internet, draws edge to edge under the phone's bars, and the phone's back button closes what is open before it ever leaves the app. Nothing saved changes shape and no screen changes.

## 2. Rules and behaviours it carries
- Capacitor 8.7 (core, CLI, Android) and local notifications 8.3, the 4 packages Mahdi approved. Local notifications are installed now and used in S14.
- R01: the app loads from the files inside the app, never from a server address; the 5 fonts are already packed in the app (S03), so nothing is fetched from outside.
- R14: the back button goes one step back inside the app (each open page, sheet or full-screen view is one step, `src/ui/back.tsx`); on Home with nothing open it leaves the app as Android apps do.
- Edge to edge: the web page draws under the status and navigation bars and the existing safe-area padding keeps the header, tab bar, sheets and docks clear of them.
- Our own icon and opening screen: the amber eight-point star with a teal centre on the teal header colour (tokens `gold` and `head`), with a one-colour version for Android's themed icons. No Capacitor logo remains.
- Name «منهاجي», right to left, Android 8.0 and up (minSdk 26), target the newest level Capacitor 8 sets (API 36).
- No ads, trackers, analytics or extra permissions.

## 3. Screens
No screen changes. The phone shows the new icon and opening screen.

## 4. Data it owns
None.

## 5. Options
None.

## 6. Acceptance tests
- Unit `tests/unit/android-shell.test.ts` (new): the app id, name and web folder; no server address; edge to edge; minSdk 26; right to left; only the internet permission; the back button code; the icon and opening screen colours from the tokens; the old pictures gone.
- Existing unit and e2e tests keep passing (the web app is unchanged).
- Building the test APK needs the Android SDK, which only GitHub can run; that is S16 and needs a change to the GitHub checks, which waits for Mahdi's OK.

## 7. Files it may touch
- `capacitor.config.ts`, `package.json`, `package-lock.json`
- `android/**` (mostly made by Capacitor's `cap add android`)
- `tests/unit/**`
- `docs/steps/S13-android/**`, `docs/decisions.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

About 45 files, all listed here. Most are the Android project Capacitor makes; our own changes are the settings, the icon, the opening screen and the back button (rule 11: Mahdi approved the step and its packages).

## 8. Out of scope (held)
- Phone reminders with the app closed: S14.
- Building the test APK on GitHub: S16 (change to `.github/`, Mahdi's OK first).
- Play Console, signing key and store listing: after the MVP, Mahdi's.

## Tasks (in order)
1. Tester writes failing tests. 2. Builder builds. 3. Tester runs checks. 4. Reviewer.

## 5-line summary for Mahdi
1. The app is now also an Android app project, ready to be built into an APK.
2. It works with no internet; nothing is fetched from outside.
3. The phone's back button closes what is open first, and leaves only from Home.
4. Our own icon and opening screen: the amber star on teal.
5. Nothing on the screens changes. Building the APK on GitHub waits for your OK.
