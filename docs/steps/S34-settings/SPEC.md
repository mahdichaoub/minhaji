# S34 · «الإعدادات», one place for every setting — SPEC and report

Status: built, waiting for Mahdi · Asked by Mahdi 22 Dec 2026 09:01 (UTC) · Branch `feature/settings-ux-redesign` · Decision D-SET-1

## 1. Goal
Every setting is found from one Arabic page, each group has its own clear page, and nothing the person saved changes.

## 2. Audit: where each setting was, where it is now
| Setting | Saved in | Was on | Now on |
|---|---|---|---|
| Adhan alerts on or off | `settings.v1` `rem.adhan` | برنامجي › الصلاة والتنبيهات | التنبيهات والأذان |
| Each prayer's adhan | `settings.v1` `rem.ap` | the bells on Home only | التنبيهات والأذان, and still the bells |
| Reminder sound or vibration, sound type | `settings.v1` `rem.sound`, `alerts.tone` | برنامجي › الصلاة والتنبيهات | التنبيهات والأذان |
| 7 kinds of reminder, quiet night | `settings.v1` `alerts.*` | برنامجي › الصلاة والتنبيهات | التنبيهات والأذان, in a fold |
| Adhan voice, alert tone | the phone (Adhan plugin) | التنبيهات على الهاتف card | التنبيهات والأذان |
| Phone permissions, the three tries, last adhan and alert | read from the phone | التنبيهات على الهاتف card | التنبيهات والأذان |
| Light, night, automatic | `settings.v1` `look` | برنامجي › الصلاة والتنبيهات | المظهر والعرض |
| Location or a city | `settings.v1` `where`, `city` | برنامجي › الصلاة والتنبيهات, first-run question | الموقع وأوقات الصلاة |
| Hijri day, minutes per prayer | `settings.v1` `hoff`, `off` | برنامجي › الصلاة والتنبيهات | الموقع وأوقات الصلاة (minutes in a fold) |
| Quran text size, paper, red Name, tafsir, auto-reading speed, khatma days | `opt.quran` | the mushaf's header and index | إعدادات المصحف, and still in the mushaf |
| Automatic going on, list or cards | `opt.today` | a sheet and buttons on ورد اليوم | الورد اليومي, and still there |
| Tasbih vibration, set, goal | `opt.tasbih` | the counter's bar | الورد اليومي, and still there |
| Acts, own dhikr, the day's plan | `prog.v1`, `plan.v1` | برنامجي | unchanged; linked from الورد اليومي |
| Backup | every record | last card of الصلاة والتنبيهات | النسخة الاحتياطية |
| Version | build | المظهر card | المساعدة وحول التطبيق |

Ways in: the gear on «برنامجي» (new), the gear on the mushaf's index (new), «كل إعدادات الورد» in the wird's sheet (new), «ضبط الأوقات» on the calendar and «اختيار المدينة» in the first-run question (both now open «الموقع وأوقات الصلاة»). The old tab «الصلاة والتنبيهات» stays as it was and shows the same values.

Asked for but not in the app, so not shown: a text size for the whole app (it follows the phone's own size), and a separate vibration switch (with the sound off, reminders vibrate).

## 3. Rules and tests
R03, R04, R05, R06, R10, R14, R15, R17, R18, R21.
- `tests/unit/settings-page.dom.test.tsx`: every page is reached and left, opening them changes no record, each setting saves to its old record, a refused save says so, location is asked only by its switch.
- `tests/unit/settings-phone.dom.test.tsx`: what the phone allows, and nothing asked by itself.
- `tests/e2e/settings.spec.ts`: all pages at 3 sizes, day and night; back button with motion on; values after a reload; location; the Android app's answers played by the page.
- Changed: `calendar-page.dom` and `place.dom` expect the new page behind «ضبط الأوقات» and «اختيار المدينة».

## 4. Data
No new key, no new field, no migration.

## 5. Android
One read-only field, `location`, in the Adhan plugin's `state` (is the location permission given?). No new permission.

## 6. Not checked here
A real phone: the permission rows, the location status and the sounds are checked with a played phone in the tests, and by Mahdi with the test app.

## 7. Files it may touch
- `src/screens/settings/**`
- `src/core/settings-words.ts`
- `src/App.tsx`
- `src/native/adhan.ts`
- `src/screens/alerts/PhoneRemindersCard.tsx`
- `src/screens/calendar/Calendar.tsx`
- `src/screens/programme/Programme.tsx`
- `src/screens/quran/Quran.tsx`
- `src/screens/today/Today.tsx`
- `android/app/src/main/java/com/mahdicorp/manhaji/adhan/AdhanPlugin.java`
- `tests/unit/settings-*`
- `tests/unit/calendar-page.dom.test.tsx`
- `tests/unit/place.dom.test.tsx`
- `tests/e2e/settings.spec.ts`
- `docs/decisions.md`

## 8. Out of scope
Removing the old tab, new settings, new sounds, Home.
