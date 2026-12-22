# S35 · Easy settings — SPEC

Status: built, waiting for Mahdi to try and merge · Asked by Mahdi 22 Dec 2026 ("Build it", then "Build on top of PR 95") · Decisions D-EASY-1 to D-EASY-11

## 1. Goal
Every common change takes 3 taps or fewer from Home, and the adhan reaches the person on time without them having to look for a setting. Built on S34 (PR 95): its parts, its records and its look are reused, not copied.

## 2. Steps, one branch and one pull request each, each on top of the one before
| # | Branch | What |
|---|---|---|
| 1 | `step/S35-01-gear` | A gear in Home's header and in the side menu opens «الإعدادات» |
| 2 | `step/S35-02-adhan-banner` | A calm saffron banner on Home when the adhan may not ring; «أصلحها» and «لاحقاً» (3 days, or at once after a missed or blocked adhan) |
| 3 | `step/S35-03-notify-ask` | «ليصلك الأذان في وقته» before Android's own notification question, after the location question |
| 4 | `step/S35-04-polish` | A line under the title of «برنامجي», the version in «حول التطبيق», 48 px tabs |
| 5 | `step/S35-05-one-page` | One settings page that scrolls, with chips that jump to a section and stay on top |
| 6 | `step/S35-06-adhan` | Adhan: master switch, 5 bells that agree with Home, voices with play |
| 7 | `step/S35-07-sounds` | One list for the reminders' sound, each with play |
| 8 | `step/S35-08-kinds` | Short names, «لا تذكير ليلاً» in a row of its own, hour dhikr off for new people only |
| 9 | `step/S35-09-phone` | «هاتفك»: a short checklist with fix buttons, and 2 test buttons |
| 10 | `step/S35-10-place` | Place, hijri and times in one block; the minutes folded; holding − or + repeats |
| 11 | `step/S35-11-speed` | The automatic reading's speed in the mushaf's reading header |
| 12 | `step/S35-12-check` | Tap counts as a test, day and night at 3 sizes, before and after |

## 3. Rules
R01, R03, R04, R05, R06, R10, R14, R15, R17, R18, R21. Nour tokens only. No new library, no new Android permission.

## 4. Data
No saved shape changes. One new small record, `ask.v1` (step 2): when «لاحقاً» was tapped and whether the notification question was shown. Existing people keep every value they have.

## 5. Out of scope
Removing the old tab «الصلاة والتنبيهات», new sounds, other screens.

## 6. Files it may touch
- `src/App.tsx`
- `src/core/**`
- `src/storage/**`
- `src/native/**`
- `src/ui/**`
- `src/screens/settings/**`
- `src/screens/alerts/**`
- `src/screens/home/**`
- `src/screens/programme/**`
- `src/screens/quran/**`
- `android/app/src/main/java/com/mahdicorp/manhaji/adhan/**`
- `tests/**`
- `docs/decisions.md`
