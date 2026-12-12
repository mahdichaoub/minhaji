# The agent team and how a feature moves (rules v1)

## Roles
| Role | Model | File | Does | Never |
|---|---|---|---|---|
| Architect | Opus | `.claude/agents/architect.md` | SPEC (8 parts), file list, 5-line summary; unblocks the builder | Writes app code |
| Builder | Sonnet | `.claude/agents/builder.md` | Code inside the SPEC's file list, on the feature branch | Edits tests, other features, stored data, new libraries, main |
| Tester | Haiku | `.claude/agents/tester.md` | Failing tests first; runs checks; registry + log | Changes app code; weakens a test |
| Content checker | Haiku | `.claude/agents/content-checker.md` | Religious text letter by letter vs legacy; source + grading | Writes or decides religious text |
| Reviewer | Opus, fresh context | `.claude/agents/reviewer.md` | 8-point review, APPROVE / CHANGES NEEDED | Adds features; merges |
| Owner | Mahdi | — | OKs the SPEC summary, tries it on his phone, merges | — |

Fable 5.2 is not in the team; only with Mahdi's OK when Opus fails twice on the same problem.

## Commands (type in Claude Code)
| Command | What it does | Model |
|---|---|---|
| `/status` | Where the project stands | Haiku |
| `/feature F12` | The whole loop for one feature, stopping for Mahdi's OK | Sonnet coordinates, agents do the work |
| `/spec F12` · `/build F12` · `/test F12` · `/review F12` | One step of the loop | as the role |
| `/check` | All checks, failures only | Haiku |
| `/handoff` | Save, push branch, 5-line handoff | Haiku |

## The loop
1. Branch `feature/Fxx-name` from main. 2. Architect → SPEC → **Mahdi OKs the 5-line summary**. 3. Tester writes failing tests. 4. Builder makes them pass (2 failed fixes → architect). 5. Content checker if religious text. 6. Tester: all checks + scope check + log. 7. Reviewer. 8. PR. 9. **Mahdi tries it on his phone and merges.** 10. Tag `feature-Fxx`.

## Guards (automatic, in `.claude/settings.json`)
| Guard | Blocks |
|---|---|
| `.claude/hooks/guard.mjs` (runs before every edit, read and command) | Editing `legacy/`, `.env`, signing keys, the rulebook, the guard itself, CI files, the lock file · reading the big files whole · push to main, force push, `reset --hard`, deleting tags, `rm -rf`, `npm install <new package>` |
| `tools/scope-check.mjs Fxx` | Any changed file not in the SPEC's list; warns above 10 files |
| `npm run check` | Types, unit tests, data checks, guard tests, build, 30 must-keep tests at 2 phone sizes |
| GitHub branch rule (Mahdi sets it once) | Merging to main without a PR |

## Branches, versions, tags
- main always works and is the app. One short branch per feature: `feature/F12-missed-list`. Fixes: `fix/<what>`. Agent or rule changes: `agents/<what>`.
- Commit messages say what and why; one feature per PR.
- Tags: `feature-F12` per feature, `step-B` per step, `v1.0.0` per store upload. Rollback = go back to the last good tag.
- Rules version: CLAUDE.md, agent files and this page say "rules v1"; any change raises it, through a PR Mahdi OKs.
