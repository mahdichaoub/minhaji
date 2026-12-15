# S14 · Phone reminders with the app closed — SPEC v1

Status: building · Group: 8 (Android and your data) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("Merge 20", with the note to keep going with step 14), on the plan he validated 14 Dec.

v23 source (reference only): `evToday`, `alertNow` (2954–2962), the browser notifications `notifState` / `askNotif` (2963–2964). Android notes: `docs/spec/android.md` (local notifications, exact alarms, R02).

## 1. Goal
The phone shows Manhaji's reminders at their minute even when the app is closed, and sets them again after the phone restarts (R02). In a browser nothing changes: the app's own pop-up (S12) stays the reminder.

## 2. Rules and behaviours it carries
- The reminders are the S12 messages, word for word: each adhan (with your own dhikr left after it), your own dhikr at its set hour, 30 minutes before Fajr, Dhuhr, Asr and Maghrib end when not logged. Plus the eve reminders of S12 (tomorrow is Friday or a fasting day, never in Ramadan or a feast), 30 minutes after Isha.
- Planned for the current worship day and the 7 after it, and planned again each time the app opens, comes back to the front, or changes page (a prayer logged drops its "time ends" reminder).
- Android asks once for permission to show notifications. Exact minutes need Android's exact-alarm permission: a card on «برنامجي» › «الصلاة والتنبيهات», in the app only, says whether reminders come on the minute and opens the phone's setting when not.
- After a restart the notifications package sets the reminders again by itself.
- A one-colour star in the phone's top bar, amber in the list (token `gold`).
- R04 taps 48, R05 text 13, R06 contrast 4.5, R10 nothing cut at 360 × 560, RTL.

## 3. Screens
«برنامجي» › «الصلاة والتنبيهات»: one new card, «التنبيهات على الهاتف», in the Android app only. The phone's notifications.

## 4. Data it owns
None. It reads the day marks, «برنامجي» and the settings.

## 5. Options
None new. On/off switches stay held (D-S12-3).

## 6. Acceptance tests
- Unit `tests/unit/reminders.test.ts` (new): the 7-day plan, order, no past reminder, unique ids, the adhan and "time ends" minutes, a logged prayer drops its reminder, your own dhikr daily, MK2.2–MK2.4 on the phone.
- Unit `tests/unit/reminders-native.test.ts` (new, Android stood in): the plan replaces the phone's reminders, permission asked once and nothing set on no, nothing in a browser, the three states and their phone settings.
- Unit `tests/unit/reminders.dom.test.tsx` (new): the card shows only in the app, its words and buttons.
- Unit `tests/unit/android-shell.test.ts`: the permissions the package brings, the top-bar star.
- The test app is built by the GitHub check (S16 part 1); the check on a real phone with the app closed and after a restart is S16 part 2.

## 7. Files it may touch
- `src/core/reminders.ts`, `src/core/alerts.ts`, `src/native/**`, `src/screens/alerts/**`, `src/screens/programme/**`, `src/App.tsx`
- `capacitor.config.ts`, `android/app/src/main/res/drawable/**`
- `tests/unit/**`
- `docs/steps/S14-reminders/**`, `docs/decisions.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

About 17 files, all listed here.

## 8. Out of scope (held, for Mahdi to decide)
- The hour dhikr as a phone reminder: v23 showed it only with the app open; on the phone it would be about 15 a day (D-S14-1).
- On/off switches and the sound (D-S12-3).

## 5-line summary for Mahdi
1. Your phone now reminds you with the app closed: at each adhan, before a prayer's time ends, and at your own dhikr.
2. The night before Friday or a fasting day, a reminder too.
3. The next 8 days are set each time you open the app, and set again after the phone restarts.
4. A card in «الصلاة والتنبيهات» tells you if the phone may delay them, and opens the right setting.
5. The hour dhikr stays inside the app; on/off switches wait for your OK.
