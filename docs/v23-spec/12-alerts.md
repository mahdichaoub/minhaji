# 12. Alerts and reminders

Code: `alerts` L1610, `alHTML` L1621, `checkSlot` L1702, `chime` L1701, `askNotif` L2964, `toggleAdh` L2982, `doICS` L2323. All texts: copy from v23 (they quote hadith).

- **Alert kinds** (`l`: `d` danger red, `w` warning saffron): yesterday's missed prayers («لم تُسجَّل أمس: …. إن فاتتك فاقضها اليوم وجدّد التوبة، «إن الله يحب التوابين».»), low faith score (< 40 danger, < 60 warning, after 2 days), a drop of 15+ points week on week, a prayer not ticked **60 min** after its adhan («لم تسجّل صلاة … بعد، وقد أُذّن لها HH:MM. هل صلّيتها؟» + «سجّلها الآن»), eve of Friday, eve of a fasting day (Monday, Thursday, white days, Arafah, Ashura; none in Ramadan), and more (read L1610–1620).
- Where they show: Home card 1 (up to 4), the bell (all), «تقدّمي» last card (2). Style: a box with a 3 px coloured edge on the right, text 14 px.
- **Adhan**: when on (`cfg.rem.adhan`, per prayer `cfg.rem.ap`), at adhan time the app shows a notification (browser) and chime. Bells on Home's prayer card switch each prayer; switching the last one off turns adhan off and resets all to on.
- **Hour dhikr pop-up**: see 4.6.
- **Phone calendar**: «أضف إلى تقويم الهاتف (30 يوماً)» downloads an .ics with the 5 prayers and the dhikr reminders for 30 days.
