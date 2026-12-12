<!-- Copy of the Claude Doc "Manhaji build rulebook" (rev 13, approved by Mahdi 12 Dec 2026). Change only through a reviewed PR with Mahdi's OK. -->

# Manhaji build rulebook

2026-12-12 · mahdi chaoub

## How this rulebook works

These rules sit on top of Mahdi's 12 Dec start brief, the kit's CLAUDE.md and the v2 plan: they add the team, the feature loop, usage and version rules, and they keep everything those files already say. Nothing is built until Mahdi approves this rulebook and the decisions at the end.

| When two sources disagree, this wins | Order |
|---|---|
| Mahdi's latest message | 1 |
| features-must-keep list | 2 |
| Kit CLAUDE.md | 3 |
| This rulebook | 4 |
| Older docs (v2 plan, Android setup, MVP spec) | 5 |

Where it lives: once the repo exists, this rulebook is saved as docs/rulebook.md. No agent reads it whole: each agent file copies only its own part (see Saving usage).

Build order (Mahdi's 12 Dec brief): plain HTML/CSS + TypeScript, no framework for now.

- Step A, design: done (Nour design and icons, v18 refined to v23).
- Step B, split: move the ~440 KB index.html into TypeScript modules, one feature at a time, while the old file keeps running the rest. Tests come first, and the app behaves exactly as before.
- Step C, Android shell: Capacitor around the result, working offline, with local notifications.
- Steps D to F: accounts and cloud data (Supabase), AI with a free quota plus credits, then the closed test and store release.

## The team

Five roles, three models: the expensive model only thinks and checks, the mid model builds, the cheap model runs and compares. These are the brief's three agents (architect, builder, tester); the content checker is a second tester file and the reviewer is the architect in a fresh conversation.

| Role | Model | Does | Never |
|---|---|---|---|
| Architect | Opus 5.5 | Writes each feature's SPEC, its file list and task order | Writes app code |
| Builder | Sonnet 5.5 | Code + tests inside one feature folder, on its own branch | Touches another feature, shared core, stored data or a new library without the architect's OK; merges to main |
| Tester | Haiku 5.5 | Runs the checks, phone-size screenshots, click-every-button pass; updates the board and log | Changes app code; weakens or deletes a test |
| Content checker | Haiku 5.5 | Compares every dhikr, hadith and Quran text letter by letter with the legacy files; checks source and grading are filled | Writes or "improves" religious text; decides a grading |
| Reviewer | Opus 5.5, fresh conversation | Checks the change against the SPEC, the must-keep list and the data rules; approves the merge | Adds features during review |
| Owner (Mahdi) | — | Approves specs, tests on his phone, approves releases, pays Play | — |

Price per million tokens (in / out): Haiku 5.5 $0.10 / $0.50 · Sonnet 5.5 $2 / $10 · Opus 5.5 $4 / $20 · Fable 5.2 $8 / $40. On a Claude subscription the same order roughly sets how fast the usage limit fills.

Fable 5.2 stays out of the team: it costs twice Opus. It is called only when Opus fails twice on the same problem, with Mahdi's OK.

Escalation: builder stuck after 2 tries on the same error → architect. Architect unsure, or the task hits a stop rule → Mahdi.

Each role is a file in .claude/agents/ naming its model, the folders it may edit and its part of this rulebook.

## Feature by feature

Every part of the app is a feature with its own folder, its own one-page SPEC and its own on/off switch, and only one feature moves through the loop per conversation. The brief's steps B to F are the big milestones; features are the pieces inside them. In Step B a feature moves out of the old file into its own folder, with its tests written before the move.

The registry (docs/features.md) is the list of all features and the team's board. Starting list, taken from v23:

| Id | Feature | Must keep | Step |
|---|---|---|---|
| F01 | App shell, Nour design, left pull-out menu, Home bar | Yes | B, first |
| F02 | Safe storage, backup, import of manhaj.v1 | Yes | B, first |
| F03 | Prayer times, calendar, Moroccan offsets | Yes | B |
| F04 | Home deck, alerts, eve reminders | Yes | B |
| F05 | Tasks: vertical list, Friday and fasting items | Yes | B |
| F06 | Guided mode «ابدأ», auto-advance, card flip | Yes | B |
| F07 | Tasbih, hour-dhikr counter 100 per hour | Yes | B |
| F08 | Quran mushaf, bookmarks, khatma | Yes | B |
| F09 | 40 Nawawi | Yes | B |
| F10 | تقدّمي progress, Iman score | Yes | B |
| F11 | برنامجي programme, own adhkar, library | Yes | B |
| F12 | «ما لم أنجزه اليوم» list | Yes | B |
| F13 | Phone notifications (adhan, adhkar, hourly) | New | C |
| F14 | Coach reader + AI coach | Yes, needs server | Reader B, AI E |
| F15 | Optional account and cloud sync | New | D |
| F16 | AI free quota + credits (Google Play Billing) | New | E |

A SPEC holds 8 short parts: goal in one line · must-keep items it carries · screens · data keys it owns and their version · options and their switches · acceptance tests · files it may touch · what is out of scope.

The loop, one feature at a time:

- Mahdi picks the next feature from the registry, or the architect proposes one.
- Architect writes the SPEC; Mahdi approves a 5-line summary.
- Builder opens a branch for that feature and builds it with its tests, inside its folder only.
- Content checker compares any religious text with the legacy files.
- Tester runs every check and writes a short report.
- Reviewer approves, the branch joins main, the version is tagged.
- Mahdi tries the build on his phone.
- The switch goes on, the registry says Done, the log gets one entry.

Done means all of these: checks green · one test per must-keep item in the feature · text check passed · works at 360×645 and 360×560, right-to-left, offline · reviewer approved · Mahdi tried it on his phone.

Adding an option later (a new dhikr set, a setting, a new card):

- It gets its own switch, off by default, and its own short section in that feature's SPEC with its tests.
- It changes only its feature's folder. Features talk to each other only through the shared core, never through each other's insides.
- If it needs the shared core or stored data to change, that is a separate task the architect approves first.

## Saving usage

An agent reads only what its current step needs: a short map, one SPEC, and the exact lines of code named in it.

| Rule | Why it saves |
|---|---|
| Every conversation reads 4 things only: CLAUDE.md (under 60 lines), docs/index.md (one-page map), the current feature's SPEC, the last log entry | No agent reads the whole rulebook, the whole plan or the whole app |
| Never open legacy/index.html whole: use the line ranges in docs/legacy-map.md | The old file is about 470 KB |
| Quran and hadith files are loaded by scripts, never pasted into a conversation | The Quran file alone is 604 pages |
| One feature per conversation; clear the conversation between features | Old context is paid for again on every message |
| The SPEC lists the files to open; the builder opens no others | No exploring the whole project |
| Opus only writes SPECs and reviews; Sonnet builds; Haiku tests, compares and logs | Most of the work runs on the cheapest model that can do it |
| Test tools print a short pass/fail summary; agents read only the failures | Long test logs are the biggest silent cost |
| After 2 failed fixes on the same error, stop and hand it to the architect | Stops expensive loops |
| Near the usage limit: finish the step, save to the branch, write a 5-line handoff, stop | Nothing is lost when a session ends |

Stop and ask Mahdi (kit rule 14, kept and widened) when a task touches more than about 10 files, payments, sign-in, deleting user data, a must-keep feature, a new library or the shape of stored data, or when the SPEC is unclear.

## Version safety

One place holds the truth, main always works, and every finished step can be brought back with one command.

| Topic | Rule |
|---|---|
| One source of truth | From the day the repo starts, the private GitHub repo's main branch is the app. Rules, SPECs and agent files live there too, never in chat copies or old zips. |
| The Claude artifact | Frozen at v23 as the reference. No new features there. An urgent fix there is also written into the registry so the repo gets it. Only one chat may publish to it. |
| The kit's legacy folder | It holds v22. Before phase 0, swap in the live v23 files and redo the legacy map (the kit already asks for this). |
| Netlify copy | Either retired, or updated only from builds of the repo (decision). |
| Branches | One short-lived branch per feature, made from the latest main, merged back as soon as it is done. Only one builder works in a feature folder at a time. |
| Working in parallel | Two features at once only when their file lists do not overlap; the architect checks this. |
| Tags | feature-F05 per finished feature, phase-N per phase (kit rule), v1.0.0 per store upload. Every upload raises the build number by 1. |
| Rollback | Code: go back to the last good tag. Store: stop the rollout and upload the last good build with a higher build number. |
| Stored data | Every stored key carries a version number. A change of shape needs a migration and a test with a real old export of Mahdi's data. A migration never deletes data and makes a backup first. |
| Rule changes | CLAUDE.md, agent files and this rulebook change only through a reviewed change with Mahdi's OK, and carry a version number at the top. |

## Management

Status lives in two files in the repo, Mahdi approves at 8 fixed points, and nothing on the must-keep list ever leaves the app.

Where status lives

- docs/features.md: the registry and board, one row per feature with its stage (idea, SPEC, building, testing, on phone, done).
- docs/factory-log.md: one entry per finished feature or phase: what, why, tests, how to roll back (kit rule).
- Mahdi gets a short table in Duet after each feature, in English.

What Mahdi approves, and when

| Point | When |
|---|---|
| This rulebook and the decisions below | Before anything starts |
| Each feature's SPEC (5-line summary) | Before building it |
| Each feature on his phone | Before its switch goes on |
| Any new library | Before it is added |
| Any change to stored data | Before the migration runs |
| Any rule change | Before it is saved |
| Each store upload | Before upload |
| Anything paid (Play fee, credit prices) | Always his own decision |

Must-keep list (from the handoff; each item gets its own test and can never be dropped):

- Left pull-out menu on every page except Home, and over full-screen screens; Home keeps its horizontal bar
- Home alerts; eve reminders before Friday and fasting days
- Vertical task list; Friday items; fasting only Monday, Thursday and the 13th–15th hijri, never in Ramadan or on feast days
- Adhkar never duplicated
- Guided mode «ابدأ»; auto-advance; card flip
- Coach reader, full screen
- Hour dhikr: counter of 100 per hour, also a tasbih category
- «ما لم أنجزه اليوم» list
- Whole Quran offline with bookmarks; 40 Nawawi
- Nour design

Google Play steps Mahdi owns (as his docs say):

- Create the Play Console developer account and pay the one-time $25 himself, with identity check.
- Gather 12 testers with Android phones and Google accounts.
- Run the closed test: 12 testers stay in for 14 days in a row.
- Apply for production access.
- Submit the store listing, privacy policy link, data safety form and content rating. The team drafts them; Mahdi submits.
- Keep the app's signing key backed up outside the repo; it is never saved in the code (the kit's ignore list already blocks it).

Setup Mahdi owns (from his brief):

- Before Step B: run the Windows setup scripts (Node 24+, JDK 21, Android Studio, Git).
- Before Steps D and E: open a Supabase account and an Anthropic API account.
- Before Step F: the Play Console account and the 12 testers above.

## Conflicts between the existing docs

Eleven points disagree across the docs; the rulebook takes the newest word unless it is marked as a decision.

| Topic | Docs say | Rulebook uses |
|---|---|---|
| How to build | Android setup (10 Dec): wrap the HTML. Kit (12 Dec): rebuild in React. v2 plan (11 Dec): move piece by piece, no framework | Start brief (12 Dec): plain HTML/CSS + TypeScript, Step B then C. The kit CLAUDE.md stack line says React and is rewritten before phase 0 |
| Navigation | Early brief: "permanent bottom bar", "Bar dima kayna". Handoff: pull-out menu on every page except Home | Pull-out menu on every page except Home (decided) |
| Scrolling | MVP spec v7: no vertical scrolling, cards only. Later: vertical task list, scrolling inside cards | Later versions |
| Test screen size | v2 plan: 360×690. Kit and start brief: 360×645 and 360×560 | Kit |
| Icons | Early brief: Lucide icons. Kit and v2 plan: one icon file icons.svg | Kit |
| Colours | Early brief: "Quiet Marrakech Courtyard". 11 Dec: Nour picked | Nour (decided) |
| 5th tab | Early brief: المصحف. Live app: المكتبة, Quran opens full screen | Live app |
| Reply language | Older docs: Darija. Kit: Darija or English. Mahdi on 12 Dec: English for coding | English |
| Legacy version | Kit holds v22; live app is v23 | Swap in v23 before phase 0 |
| Size of a work unit | Kit: one phase per conversation | One feature per conversation, steps as milestones |
| Text checks | Android setup and kit: the tester also checks hadith sources | A separate content checker; new text goes to a person |

## Decisions for Mahdi

Six choices are open; the first two block the start of Step B.

| # | Decision | Recommended |
|---|---|---|
| 1 | Approve this rulebook | Yes, with changes you note |
| 2 | Build tool: Vite (proposed in your brief) | Yes: quick to set up and works with Vitest |
| 3 | Freeze the Claude artifact at v23 once the repo starts | Yes |
| 4 | Netlify copy: retire it, or update it only from repo builds | Retire it once the store app is out |
| 5 | Who signs off new religious text marked "needs review" | You, or a scholar you name |
| 6 | Allow Fable 5.2 as a fallback when Opus is stuck | Only with your OK each time |

Already settled by your brief: no framework, code on GitHub, Claude Code on your PC, Nour design, AI free quota plus credits through Play Billing, optional account, pull-out menu on every page except Home.

