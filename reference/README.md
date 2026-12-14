# reference/v23 — read-only model

The live v23 app (Claude artifact, version 1797106539-a773, 12 Dec 2026), copied byte for byte.

It is **not** part of the new app and is never built or served. The team uses it only to see:
- **Behaviour:** what each screen and tap does.
- **Content:** Quran (`quran.json`, Hafs, 604 pages), 40 Nawawi (`nawawi.json`) and the adhkar texts inside `index.html`. Content is copied into `src/content/` as data and checked letter by letter.
- **Look:** the Nour design, corrected by `docs/audit-rules.md`.

Rules: never edit these files (`npm run reference:check` fails if a byte changes). `index.html` is about 470 KB: find a place with `grep -n`, then read a small range with `sed -n 'A,Bp'`.
