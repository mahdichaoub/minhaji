# Inventory: screens, routes, settings (main at a5bd3f3, 23 Dec 2026)

Routes are the page ids in `src/App.tsx` (`parsePage`, `renderPage`).

## Screens
| Screen | Route | Opens from | Holds |
|---|---|---|---|
| الرئيسية | `home` | bar, side menu | «الآن» card, next adhan, 4 shortcuts, resume reading, acts of the time now, earlier times (folded), 4 cards: prayers, Quran, hadith, dua (S37); bell, gear, adhan banner |
| ورد اليوم («مهامي») | `today`, `today:<time>`, `today:<time>:<act>` | bar, Home, alerts | list or cards by prayer time, hour dhikr, time plan, order by long press |
| ما لم أنجزه | `today:left` | Home, today | what is left today |
| Guided mode | `today:guide` | Home, today | one act after another |
| مكتبة الأذكار | `library` | bar, Home's dua card | search, categories, add to the programme |
| تقدّمي | `progress` | bar | score, steady days, week and month, alerts list |
| برنامجي | `programme`, `programme:time` | bar, settings | own dhikr and acts · sleep, work, day plan (`programme:salat` opens the settings, D-SET-2) |
| المصحف | `quran`, `quran:index`, `quran:<surah>:<ayah>`, `quran:page:<n>` | Home, side menu | index, khatma, reading, automatic reading, tafsir sheet, mark |
| دروس التجويد | `tajwid` | Mushaf index | course, by rule, by surah |
| الأربعون النووية | `nawawi`, `nawawi:<n>` | Home, side menu | list, cards, read marks |
| عدّاد التسبيح | `tasbih`, `tasbih:hour` | Home, today | counter, goals, hour dhikr |
| التقويم وأوقات الصلاة | `calendar` | Home, side menu | day, week, month, prayer times |
| الإعدادات | `settings`, `settings:<section>`, `settings:quran`, `settings:wird` | gear, side menu, banner | below |
| Over any page | | by themselves | adhan page, alert toast, location question, notification question, opening animation, error screen |
| Design file | `#gallery` | address only | for screen pictures |

## Settings
| Section | Route | Settings |
|---|---|---|
| الأذان | `settings:adhan` | all on or off, 5 bells, voice with play |
| التذكيرات | `settings:reminders` | sound, kinds of reminder, no reminders at night |
| هاتفك | `settings:phone` | phone permissions checklist, two tries, last adhan and alert |
| المكان والأوقات | `settings:place` | follow the location, city, hijri day, minutes per prayer |
| المظهر | `settings:look` | automatic, light, night; ways to the mushaf's and the wird's pages |
| النسخة الاحتياطية | `settings:backup` | save to a file, restore, undo the last restore; daily file on Android 10+ |
| حول التطبيق | `settings:about` | version, questions, privacy, credits |
| إعدادات المصحف | `settings:quran` | page colour, name of Allah in red, letter size, khatma days, reading speed, tafsir |
| الورد اليومي | `settings:wird` | list or cards, move on by itself, tasbih range, goal, vibration |

**One place (D-SET-2):** until S37, city, times, adhan, sounds, reminder kinds, look and backup were also a tab of «برنامجي».

## Saved records
`settings.v1`, `prog.v1`, `plan.v1`, `day.<date>`, `quran.*`, `nawawi.*`, `tasbih.*`, `opt.*`, `order.v1`, `order.hint`, `tajwid.v1`, `weather.v1` (not in backups), `ask.v1` (not in backups), `backup.undo`, `v23.rest`.
