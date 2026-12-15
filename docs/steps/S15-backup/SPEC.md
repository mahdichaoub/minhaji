# S15 · Backup file and import of v23 data — SPEC v1

Status: building · Group: 8 (Android and your data) · Owner of the code: builder · Go from Mahdi: 15 Dec 2026 ("Build it"), on the plan posted 15 Dec 08:08 (one file, share menu, restore after date and days, one undo, v23 file read, 2 official packages).

v23 source (reference only): the backup card (1931–1933), `saveFile`, `doBackup`, the file check and `applyImport` (2305–2320), the saved state `S` (1475–1476).

## 1. Goal
Every piece of saved data goes into one file that you keep outside the phone, and comes back from it. A backup file saved in v23 is read into the new app, so your days, Quran, Nawawi, tasbih and programme carry over (pick 8).

## 2. Rules and behaviours it carries
- One JSON file, `manhaji-backup-<YYYY-MM-DD>.json`: `{ app: 'manhaji', format: 1, schemaVersion: 1, at, records }`, `records` = every saved record by its key, as saved. No secret, no account.
- In the Android app the file is written to the app's cache and handed to the phone's share menu (Drive, WhatsApp, mail…). In a browser it downloads, as in v23.
- «استرجع من ملف» picks a file. Over 8 MB, not JSON, or not the app's: refused with v23's words, nothing changes. Otherwise the card shows the file's date and its number of days, and says it replaces your data; «استرجع» or «إلغاء».
- Restore: the data in place is kept first as one undo copy (`backup.undo`, never in a backup file); then everything is replaced; if the phone is full half way, the data in place is put back. The app starts again on the new data. «تراجع عن آخر استرجاع» puts the data back once.
- v23 file `{ app: 'manhaj', v: 1, at, S }`: each v23 day is split into `day.`, `quran.day.`, `nawawi.day.` and `tasbih.`; `qpos`, `qlast`/`qla`/`qln`/`qlt`, `qk`, `qth`/`qred`/`qfs`/`cfg.kd` → `quran.*` and `opt.quran`; `nw`, `nwl` → `nawawi.*`; `tsbc` → `opt.tasbih` and the day's reset points; `hidden`, `custom`, `cfg.n`, `cfg.my` → `prog.v1`; `cfg.city`, `cfg.hoff`, `cfg.off`, `cfg.look` → `settings.v1` («داكن» = night, «Claude» = automatic).
- v23 parts with no screen yet (time plan `cfg.sleep`/`work`/`tgt`/`lbl`/`pcs`, `cfg.rem`, `cfg.qa`, `cfg.nw`, `coach`, `ord`, `dp`, `start`) are kept unchanged in one record, `v23.rest`.
- Each screen's loader checks what it reads, so a damaged entry never breaks a screen.
- R04 taps 48, R05 text 13, R06 contrast 4.5, R10 nothing cut at 360 × 560, RTL.

## 3. Screens
«برنامجي» › «الصلاة والتنبيهات»: one new last card, «نسختك الاحتياطية» (where v23 kept it). The phone's share menu.

## 4. Data it owns
The file layout above; `backup.undo` (the data before the last restore); `v23.rest`. Shape OK'd by Mahdi 15 Dec ("Build it").

## 5. Options
None.

## 6. Acceptance tests
- Unit `tests/unit/backup.test.ts` (new): the file holds every record and its name; read back the same; bad, too big, newer-format files and bad keys refused; restore replaces and keeps one undo; undo puts back; a full phone half way puts the data back; v23 file read: every loader gets v23's data, v23 colours, `v23.rest` kept.
- Unit `tests/unit/backup.dom.test.tsx` (new): the card's words in a browser and in the app; save; a closed share menu; a wrong file; v23 file's date and days; cancel; restore and undo.
- Unit `tests/unit/backup-file.test.ts` (new, phone stood in): cache file + share menu, closed menu, write failure, browser download.
- Unit `tests/unit/android-shell.test.ts`: the 2 packages are in the Android project and ask for no permission; the share menu can reach the cache.
- E2e `tests/e2e/programme.spec.ts`: the 5th settings card passes R04–R10 day and night, with pictures; download in the browser; a v23 file read after its date and days, restored, undo offered.

## 7. Files it may touch
- `src/storage/backup.ts`, `src/storage/store.ts`, `src/native/**`, `src/screens/programme/**`
- `package.json`, `package-lock.json`, `android/capacitor.settings.gradle`, `android/app/capacitor.build.gradle`
- `tests/unit/**`, `tests/e2e/programme.spec.ts`
- `docs/steps/S15-backup/**`, `docs/decisions.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

About 19 files, all listed here.

## 8. Out of scope
- Automatic backups, cloud sync and accounts (after the MVP).
- Screens for the v23 parts kept in `v23.rest`.

## 5-line summary for Mahdi
1. «احفظ نسخة في ملف» puts all your data in one file, named by the day.
2. On the phone the share menu opens, so you can keep it in Drive, WhatsApp or mail.
3. «استرجع من ملف» shows the file's date and days, then replaces your data; you can undo once.
4. A backup file from v23 is read the same way, so your days, Quran, Nawawi and tasbih carry over.
5. v23 parts with no screen yet are kept, not lost.
