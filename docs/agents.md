# The agent team and how a step moves (rules v2)

## Roles
| Role | Model | File | Does | Never |
|---|---|---|---|---|
| Architect | Opus | `.claude/agents/architect.md` | SPEC (8 parts), file list, 5-line summary; unblocks the builder | Writes app code |
| Builder | Sonnet | `.claude/agents/builder.md` | Code inside the SPEC's file list, on the step branch | Edits tests, `reference/`, stored-data shapes, new libraries, main |
| Tester | Haiku | `.claude/agents/tester.md` | Failing tests first; runs checks; screen pictures; plan row + log | Changes app code; weakens a test |
| Content checker | Haiku | `.claude/agents/content-checker.md` | Religious text letter by letter vs `reference/v23`; source + grade | Writes or decides religious text |
| Reviewer | Opus, fresh context | `.claude/agents/reviewer.md` | 9-point review, APPROVE / CHANGES NEEDED | Adds features; merges |
| Owner | Mahdi | — | OKs each group's 5-line summary, looks at screen pictures, merges | — |

Fable 5.2 is not in the team; only with Mahdi's OK when Opus fails twice on the same problem.

## Commands (type in Claude Code)
| Command | What it does | Model |
|---|---|---|
| `/status` | Where the project stands | Haiku |
| `/step S04` | The whole loop for one step | Sonnet coordinates, agents do the work |
| `/spec S04` · `/build S04` · `/test S04` · `/review S04` | One part of the loop | as the role |
| `/check` | All checks, failures only | Haiku |
| `/handoff` | Save, push branch, 5-line handoff | Haiku |

## The loop
1. **Mahdi OKs the group's 5-line summary** (once per group, `docs/plan.md`). 2. Branch `step/Sxx-name` from main. 3. Architect → SPEC. 4. Tester writes failing tests. 5. Builder makes them pass (2 failed fixes → architect). 6. Content checker if religious text. 7. Tester: all checks + scope check + screen pictures + log. 8. Reviewer. 9. PR. 10. **Mahdi looks at the pictures and merges.** 11. Tag `group-N` when a group is merged.

## Guards (automatic)
| Guard | Blocks |
|---|---|
| `.claude/hooks/guard.mjs` (runs before every edit, read and command) | Editing `reference/`, `.env`, signing keys, `CLAUDE.md`, `docs/audit-rules.md`, the guard itself, CI files, the lock file · reading the big reference files whole · push to main, force push, `reset --hard`, deleting tags, `rm -rf`, `npm install <new package>` |
| `tools/scope-check.mjs Sxx` | Any changed file not in the SPEC's list; warns above 15 files |
| `tools/reference-check.mjs` | Any change to `reference/v23` (fingerprints) |
| `npm run check` | Types, unit and screen tests, guard tests, reference check, build, Playwright at 3 phone sizes |
| GitHub Actions (`.github/workflows/check.yml`) | Runs `npm run check` on every PR and on main |
| GitHub branch rule (Mahdi sets it once) | Merging to main without a PR |

## Branches, versions, tags
- main always works. One short branch per step: `step/S05-daily-worship`. Fixes: `fix/<what>`. Agent or rule changes: `agents/<what>`.
- Commit messages say what and why; one step per PR.
- Tags: `group-N` per merged group, `v1.0.0` per store upload. Rollback = go back to the last good tag.
- Rules version: CLAUDE.md, agent files and this page say "rules v2"; any change raises it, through a PR Mahdi OKs.
