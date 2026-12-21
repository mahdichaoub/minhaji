# src/tajwid/ — the tajwid course «دروس التجويد» (S33, D-TAJWID-2)

A stand-alone module: one folder, one door (`index.ts`). Nothing outside `src/tajwid/` imports any other file of it.

## What is in it
| Path | What |
|---|---|
| `source/` | the course «تعلَّم التجويد» (0BSD), copied byte for byte: `lessons/*.md`, `units.ts.txt`, `rules.ts.txt`, `LICENSE`, `NOTICE`, and `SOURCE.md` (repo, commit, sha256 of every file) |
| `data/course.json`, `data/summary.json` | written only by `tools/import-tajwid.mjs` from `source/` |
| `audio/` | `manifest.json` and the recitation clips (one Ogg per ayah, Aaqib Azeez, CC0). Zero clips works: the cards show no player |
| `logic.ts`, `progress.ts`, `audio.ts` | pure rules, the saved record `tajwid.v1`, the clip lookup |
| `Course.tsx`, `Cards.tsx`, `Blocks.tsx`, `Quiz.tsx`, `Paper.tsx`, `Player.tsx`, `Tile.tsx`, `Page.tsx`, `*.css` | the screens |

## Swap the source
Replace the files in `src/tajwid/source/` (and refresh `SOURCE.md`: commit and sha256 of every file), then run
`node tools/import-tajwid.mjs`. It rewrites `data/course.json` and `data/summary.json` and prints a report (phrases it could
not place in our mushaf, the Uthmani quotes inside the lesson text). A source in another format needs a new reader in the
tool that writes the same JSON. `node tools/import-tajwid.mjs --check` (part of `npm run content:check`) fails when anything drifts.
`node tools/import-tajwid.mjs --refs` lists the ayahs that need a clip.

## Audio clips
Add `audio/<surah><ayah>.ogg` (for example `002027.ogg`, mono Ogg Opus, about 32 kb/s, at most 250 KB each and 10 MB in all) and
its entry in `audio/manifest.json` (`file`, `url` of the Commons page, `sha256`, `seconds`). `content:check` verifies each one.

## Remove the feature
1. Delete `src/tajwid/`, `tools/import-tajwid.mjs`, `tests/unit/tajwid*` and `tests/e2e/tajwid*`.
2. In `package.json`, take `node tools/import-tajwid.mjs --check` out of the `content:check` script.
3. In `src/App.tsx` delete the one import and the one route line that use `tajwid`; in `src/screens/quran/Quran.tsx` the one import and the one line that renders the tile (D-TAJWID-MUSHAF-1: the entry is in the Mushaf's index since 21 Dec 2026).

The saved record `tajwid.v1` stays in the user's backup, unused and harmless.
