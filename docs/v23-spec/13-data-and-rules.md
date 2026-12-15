# 13. Data and day rules

Code: `S` L1475, `DEFCFG` L1458, `normCfg` L1478, `clock` L1525, `PT` L1503, `itemsOf` L1573, `units` L1579, `doneIn` L1583, `pctOf` L1586, `store`/`flush`, `doBackup` L2312.

## 13.1 Storage (browser `localStorage`)
| Key | Holds |
|---|---|
| `manhaj.v1` | everything, one JSON object `S` |
| `manhaj.tv` | the wird view: `list` or `cards` |
| `manhaj.oh` | saved order of rows (hold to reorder) |

`S = { d: {<day>: {<actId>: true | count, qpg: [pages read], qpk, nw_day, nwn, hz, hzs: {<slot>: n}, tsb: {<phrase>: n}}}, du: {<day>: changed-at}, dp: {<day>: %}, page, custom: [{id, lid, pid}], hidden: [actId], start, coach, su, cfg, qk: {b: '0…1' ×604, n, st}, nw: {r: [read]}, qpos: {s,a,pg}, qlast, qln, qla, qth, qred, qfs, nwl, tsbc: {dh, range, vib, goal, off}, … }`.

`cfg` defaults (`DEFCFG`): city marrakech; off (minutes per prayer) 0; sleep 22:30; work on 09:00–17:00 Mon–Fri; tgt din 60, ahl 90, sport 45, read 30, nafs 30, proj 90; rem {on, every 60, sound, adhan, ap all on}; look auto; my []; nw {on, pid isha}; kd 30 (khatma days); hoff 0; qa {on, mode per, tot 15, ps all 5, pn 3 each}.

## 13.2 The worship day and periods (`clock`, L1525)
- The day key `K` is the date of the **last Fajr**: before Fajr it is still yesterday.
- Current period `cur`: fajr from Fajr, dhuhr, asr, maghrib, isha from their adhan, **nawm 90 min after Isha**; before Fajr it is nawm.
- Prayer times: v23's calculation for the city (`PT`), plus the minute offsets; the hijri date with `hoff`.
- Night look: Maghrib → Fajr.

## 13.3 Counting
- Every period has items (`P`, the schedule); an item is a simple act, a counted act (`n`), a group (`list`, made of units) or a page act. `units(it)` gives what is counted; the day % is done units ÷ all units over all periods (`pctOf`).
- Hidden items don't count; library adhkar you added count in their period; your own adhkar appear in their period or at their hour.
- Friday items only on Friday, fasting items on Monday, Thursday, the white days (13–15 hijri) and special days, never in Ramadan (rules in `special` L2572 and the item filters in `itemsOf`).
- «باقي» numbers are units left; the hour dhikr is not counted in them.

## 13.4 Other rules
- Khatma target per day (`qkTarget`): ceil(pages left ÷ (kd − days since the khatma started)).
- Streak: section 6. Score: section 6.
- Backup file: the whole `S` as JSON; restore replaces everything after a confirm.
