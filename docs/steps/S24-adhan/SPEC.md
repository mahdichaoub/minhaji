# S24 · Adhan on/off for each prayer, and the sound — SPEC v1

Status: building · Group: match v23, item 1 of the 10 in Mahdi's 15 Dec brief · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 (brief at 16:29, "Add closed-app alerts" at 16:40, "Merge and go on" at 20:10)

Design source: `reference/v23/index.html` only (read with line ranges).

## 1. Goal
Each prayer's adhan alert can be turned on or off from Home, and the alert sound from the settings, exactly as v23.

## 2. Behaviours copied (v23 place → app)
| Behaviour | v23 | App |
|---|---|---|
| Home prayer panel: «أوقات الصلاة», done/5 · المسجد m/5, «التقويم ‹», a row per prayer (sky, name, label, time, ✓, bell), footer with sunrise | `ppHTML` 2972-2981, CSS 3273-3292 | `PrayersCard` in the Home deck |
| Row labels: done / done in the mosque / now / in how long / not logged | `ppHTML` | same words |
| Bell tap: flip one prayer; all off → only this one on; last one off → all off and reset | `toggleAdh` 2982-2986 | `core/adhan.ts` |
| Message after a tap, short buzz | `celebrate`, `buzz(10)` | `useCelebrate` (3.5 s, bottom bar) |
| No adhan pop-up for a prayer whose bell is off | `evToday` 2955 | `messagesOn(…, adhan)` |
| Closed-app reminders follow the same bells | (v23 had none) | `planReminders({ adhan })` |
| «التنبيهات»: «تنبيه عند الأذان» switch; «صوت التنبيه» switch | settings 1939-1946 | «الصلاة والتنبيهات» card |
| Sound off: no chime, vibration stays | `chime()` 1701 | `AlertToast` |

## 3. Rules that still hold
R03 (saved at once), R04 (48 px touch boxes around v23's 38 px circles), R05 (13 px text), R06, R10, R08 (tokens only).

## 4. Not in this step
The hour dhikr switches («تفعيل ذكر الساعة», «ذكر جديد كل») come in item 5. v23's browser-notification button has no place in the Android app (its phone reminders card does that job).

## 5. Checks
Unit: adhOn, toggleAdh (all cases), saved value cleaning, v23 backup import, in-app and closed-app filters, Home bells and message, settings switches, pop-up skipped. Phone sizes: bells tap and survive a reload; the prayers card and the settings card pass R04/R05/R06/R10, day and night.
