# S38 · Bring the data back after a reinstall — SPEC

Status: built, waiting for Mahdi · His words, 23 Dec 2026: "take a back up … save it in the phone or Google drive … when he update or reinstall … upload the data again" · Decision D-BRING-1 · Stands on S37 (PR 111)

## 1. Goal
Removing the app, or a new phone, no longer means losing ticks and the Quran place.

## 2. Parts
| # | What | Test |
|---|---|---|
| 1 | Nothing saved on the phone: «هل لديك نسخة من بياناتك؟» comes first, then the location question; never with saved records, never in a browser | bring-back.dom, bring-back e2e |
| 2 | Pick a file (Documents/Manhaji or Google Drive), see its date and days, «استرجع», the app starts again on it | bring-back.dom, bring-back e2e |
| 3 | A wrong file or a full phone says so and changes nothing | bring-back.dom |
| 4 | The day's file is written again each time the app is left after a change, also with Quran reading only | keep |
| 5 | Only the file this install made is written over | keep (source check); to try on a phone |

## 3. Data
No saved key or shape changes. No new library, no new Android permission. One small note of the app's own (name and address of its last file) in Android's preferences.

## 4. Out of scope
Saving to Google Drive by itself: waits for Mahdi's choice.

## 5. Files it may touch
- `src/App.tsx`
- `src/native/keep.ts`
- `src/storage/backup.ts`
- `src/screens/bring-back/**`
- `src/screens/programme/BackupCard.tsx`
- `android/app/src/main/java/com/mahdicorp/manhaji/KeepPlugin.java`
- `tests/**`
- `docs/decisions.md`
- `docs/plan.md`
- `docs/factory-log.md`
- `docs/steps/S38-bring-back/**`
