# S37 · Simpler Home, one Settings place — SPEC

Status: built, waiting for Mahdi to try and merge · Mahdi's pick on 23 Dec 2026: "Simpler Home + one Settings place" (keeping today's 5 tabs and every saved choice) · Decisions D-HOME-3, D-SET-2 · Stands on S36 (PR 110)

## 1. Goal
Home shows what to do now without weight. Every setting has one place.

## 2. Parts
| # | What | Test |
|---|---|---|
| 1 | «تابع القراءة» on Home: one tap back to the last ayah; hidden until there is a last reading | home.dom, home e2e |
| 2 | «أعمال <الوقت>»: this time's acts only, «done من all» with a bar, the first 3 open acts, «عرض الكل», «▶ ابدأ». A simple act is ticked there and can be unticked; a list or a counted act opens | home-due.dom, home.dom, home e2e |
| 3 | The earlier times in one folded line, no red, no «فات وقته» on Home; opened, it lists each time and the full list | home-due.dom, home.dom, home e2e |
| 4 | One alert at most on the card (the first that needs you); the bell keeps them all | alerts.dom, alerts e2e |
| 5 | Prayers, Quran, hadith and dhikr cards stay in the deck, unchanged | home.dom, home e2e |
| 6 | «برنامجي» has 2 tabs; «الصلاة والتنبيهات» is a row that opens «الإعدادات»; `programme:salat` leads there too | one-settings.dom, programme-page.dom, programme e2e |
| 7 | Everything the old tab could change is in «الإعدادات», with the saved values | one-settings.dom, settings-page.dom, settings-phone.dom |

## 3. Data
No saved key or shape changes. No new library, no new Android permission, no Java change.

## 4. Out of scope
The five new tabs, French and English. «ما لم أنجزه» keeps its own words for past times.

## 5. Files it may touch
- `src/App.tsx`
- `src/build-info.ts`
- `src/core/settings-words.ts`
- `src/screens/home/**`
- `src/screens/programme/**`
- `src/screens/alerts/PhoneRemindersCard.tsx`
- `src/screens/calendar/Calendar.tsx`
- `src/screens/tasbih/Tasbih.tsx`
- `src/screens/today/Today.tsx`
- `tests/**`
- `docs/next-gen/**`
- `docs/decisions.md`
- `docs/plan.md`
- `docs/factory-log.md`
- `docs/steps/S37-simple-home/**`
