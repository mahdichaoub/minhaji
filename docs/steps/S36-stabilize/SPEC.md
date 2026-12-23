# S36 · Stabilize — SPEC

Status: built, waiting for Mahdi to try and merge · Asked by Mahdi 23 Dec 2026 (Master Product Plan 2027, section 13: first cycle, stabilization, no new features) · Decisions D-SAFE-1, D-SAFE-2

## 1. Goal
Saved progress is never hidden, lost in silence or written over at launch. Two small display rules (R05, R10) hold again.

## 2. Parts
| # | What | Test |
|---|---|---|
| 1 | A full phone storage still opens on what was saved; a save that fails says so (Home, its bells, «ورد اليوم») | safe-start.dom, stabilize e2e |
| 2 | With no storage at all, a change stays while the app is open and is reported as not saved | safe-start.dom |
| 3 | The phone's safe copy (D-KEEP-1) and the day's backup file are never written before the copy was read; a late copy is merged and the app opens again | safe-start.dom |
| 4 | Home's date never loses the month at 360 px; «رتّب البرنامج» is 48 px tall with 13 px text | stabilize e2e |
| 5 | Inventory of screens, settings and routes: `docs/next-gen/inventory.md` | |

## 3. Data
No saved key or shape changes. No new library, no new Android permission, no Java change.

## 4. Out of scope
The new Home, the single Settings place and the five tabs (proposal, waiting for Mahdi's choice). The date of the last automatic backup (needs a new saved field: rule 11).

## 5. Files it may touch
- `src/App.tsx`
- `src/storage/**`
- `src/native/keep.ts`
- `src/screens/home/**`
- `src/screens/today/**`
- `tests/**`
- `docs/next-gen/**`
- `docs/decisions.md`
