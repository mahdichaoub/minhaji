# Manhaji — Google Play release plan (D-PLAY-1)

Mahdi's picks (16 Dec 2026, 15:27, "Ok 25 I will pay later"): a personal developer account, the USD 25 fee paid by Mahdi himself, a 14-day closed test with 12 friends, the privacy page on his own site, the store in Arabic with French and English. The account, the fee, his identity check and every submission in Play Console are his to do; the team prepares everything else.

## Steps

| # | Who | Step | Ready? |
|---|---|---|---|
| 1 | Team | Test apps keep one test key, so new ones install over old ones (PR 51) | Merged |
| 2 | Team | Privacy page in Arabic, English and French (docs/play/privacy.html) | Ready, needs the contact email |
| 3 | Mahdi | Put the privacy page online on his site and keep its address | After step 2 |
| 4 | Mahdi | Create the personal Play developer account, pay USD 25, verify his identity and his Android phone in the Play Console app | When he is ready |
| 5 | Team, with Mahdi's OK | Release build: an Android App Bundle (.aab) signed with an upload key that Mahdi keeps; Google keeps the app's real key (Play App Signing) | Plan ready, needs his OK on where the upload key is kept |
| 6 | Team | Store graphics: feature graphic 1024x500 and 4 to 8 phone screenshots from the premium look | To make |
| 7 | Mahdi | Create the app in Play Console and paste the store texts, the privacy address and the form answers (docs/play/store-listing.md) | After step 4 |
| 8 | Mahdi | Closed test: upload the bundle, add the 12 friends' Gmail addresses, send them the join link | After steps 5 and 7 |
| 9 | Friends | Each one joins, installs and keeps the app for 14 days in a row | 14 days |
| 10 | Mahdi | Apply for production access, answering Play's questions about the test | After day 14 |
| 11 | Mahdi | Send the app for review, then publish | After Google says yes |

## The 14-day test

- At least 12 testers must stay opted in for 14 days in a row. Ask 15 to 20 people, so that one leaving does not restart the count.
- Each tester needs a Gmail address used on their Android phone.
- Ask them to open the app on most days and to send what they notice; Play asks about this feedback when applying for production.
- The team can publish an updated test build during the 14 days without restarting the count.
