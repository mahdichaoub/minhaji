# Manhaji — Google Play store listing (draft, D-PLAY-1)

Main language: Arabic. Translations: French, English. Limits from Play Console: name 30, short description 80, full description 4000 characters. A unit test (tests/unit/play-pack.test.ts) checks these limits.

## Arabic (main)

**Name:** منهاجي الإيماني

**Short description:** ورد يومي منظّم: الصلوات، الأذكار، المصحف، التسبيح والأربعون النووية

**Full description:**

منهاجي الإيماني يرتّب يومك حول الصلاة، في مكان واحد وبهدوء.

• ورد اليوم: مهام كل صلاة مرتّبة على أوقاتها، تضع علامة «تمّ» وتتابع تقدّمك.
• أوقات الصلاة لمدينتك، تتبع موقعك تلقائياً إن سمحت، مع تنبيه الأذان لكل صلاة.
• المصحف كاملاً للقراءة، مع علامة الحفظ وخطة ختمة على عدد الأيام الذي تختاره.
• مكتبة الأذكار مع فضلها ومصادرها.
• الأربعون النووية: حديث كل يوم.
• عدّاد التسبيح مع هدف يومي واهتزاز اختياري.
• التقويم الهجري، وبرنامج وقتك اليومي، وصفحة تقدّمك.
• مظهر نهاري وليلي يتبدّل وحده مع الوقت.

يعمل دون إنترنت ودون حساب. كل ما تحفظه يبقى على هاتفك، ولا إعلانات فيه. تُرسل منطقتك التقريبية فقط، لصورة الطقس.

## French

**Nom :** Manhaji – programme de foi

**Description courte :** Votre wird quotidien : prières, adhkar, Coran, tasbih et les 40 hadiths

**Description complète :**

Manhaji organise votre journée autour de la prière, au même endroit et en toute sérénité.

• Wird du jour : les tâches de chaque prière, à leur heure, à cocher pour suivre vos progrès.
• Heures de prière de votre ville, qui suivent votre position si vous l'autorisez, avec un rappel d'adhan pour chaque prière.
• Le Coran complet à lire, avec marque-page et plan de khatma sur le nombre de jours de votre choix.
• Bibliothèque d'adhkar avec leurs mérites et leurs sources.
• Les 40 hadiths de Nawawi : un hadith par jour.
• Compteur de tasbih avec objectif quotidien et vibration au choix.
• Calendrier hégirien, programme de votre journée et page de progression.
• Thème jour et nuit qui change tout seul avec l'heure.

Fonctionne sans Internet, sans compte et sans publicité. Ce que vous enregistrez reste sur votre téléphone ; seule votre zone approximative est envoyée, pour l'image de la météo.

L'application est en arabe.

## English

**Name:** Manhaji – daily faith plan

**Short description:** Your daily wird: prayers, adhkar, Quran, tasbih and the Forty Hadith

**Full description:**

Manhaji arranges your day around prayer, in one calm place.

• Today's wird: each prayer's tasks at their times, ticked off as you go, with your progress.
• Prayer times for your city, following your location if you allow it, with an adhan reminder for each prayer.
• The full Quran to read, with a bookmark and a khatma plan over the number of days you choose.
• A library of adhkar with their virtues and sources.
• Nawawi's Forty Hadith: one hadith a day.
• A tasbih counter with a daily goal and optional vibration.
• Hijri calendar, your daily time plan and a progress page.
• Day and night looks that change by themselves with the time.

Works offline with no account and no ads. What you save stays on your phone; only your rough area is sent, for the weather picture.

The app is in Arabic.

## Other Play Console answers (draft)

| Question | Answer |
|---|---|
| App or game | App |
| Free or paid | Free |
| Category | Lifestyle (Play has no Religion category) |
| Ads | No ads |
| App access | All of the app works without signing in |
| Data safety: data collected | Approximate location (the city or place rounded to about 10 km), for app functionality: the weather picture on Home (D-WEATHER-1). Not linked to the user, no account. The exact place stays on the phone |
| Data safety: data shared | Approximate location, with the weather service MET Norway (api.met.no) |
| Data safety: encrypted in transit | Yes (https) |
| Data safety: users can ask to delete data | Removing the app deletes everything |
| Foreground service declaration | Type: media playback. Use: plays the adhan recording at each prayer time, started by the user's own adhan setting, stopped by «إيقاف» or when the adhan ends. Play asks for a short video of the adhan playing |
| Full-screen intent declaration | The adhan page is an alarm the user sets (an adhan at each prayer they choose). Play may not grant it by default; the app then asks the user once to allow it in the phone's settings, and without it shows a banner instead |
| Content rating | Answer "No" to violence, sexual content, language, drugs, gambling; expected result: Everyone / PEGI 3 |
| Target age | 13 and over (avoids the Families programme rules; the app is still fine for children with a parent) |
| Contact email (shown on the store) | mahdichaoub1@gmail.com |
| Privacy policy link | The web address of docs/play/privacy.html once it is put online |
| Store graphics | Icon 512 px: docs/store/icon-512.png. Feature graphic 1024x500: docs/store/feature-graphic-1024x500.png. 6 phone screenshots 1080x1920, made from the real app on every check (tests/e2e/store-pictures.spec.ts) |
