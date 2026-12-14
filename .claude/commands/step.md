---
description: Run one step through the whole loop (SPEC → tests → build → check → review → PR). Usage: /step S04
argument-hint: S04
model: sonnet
---
Run step **$ARGUMENTS** through the Manhaji loop. You coordinate; the agents do the work. One step per conversation.

0. Read `CLAUDE.md`, `docs/index.md`, the `$ARGUMENTS` row of `docs/plan.md`, the last entry of `docs/factory-log.md`. If the step's group has no OK from Mahdi yet, or another step is mid-loop, stop and ask Mahdi.
1. `git switch main && git pull`, then `git switch -c step/$ARGUMENTS-<short-name>`. Never work on main.
2. **architect** agent: write `docs/steps/$ARGUMENTS-<name>/SPEC.md`. Commit the SPEC. (Mahdi OKs once per group, from the group's 5-line summary.)
3. **tester** agent, phase 1: write the failing tests. Commit.
4. **builder** agent: make them pass inside the SPEC's file list. If it reports stuck after 2 tries, call **architect** with the failure, then builder once more; still stuck → stop and tell Mahdi.
5. **content-checker** agent, only if religious text changed.
6. **tester** agent, phase 2: all checks, scope check, screen pictures, plan row and log. Commit.
7. **reviewer** agent (fresh context). CHANGES NEEDED → back to step 4 once; again → stop and tell Mahdi.
8. Push the branch and open a PR (Before / After / How, with the screen pictures). Never merge.
9. Tell Mahdi in English, short, with a table: what changed for him, checks passed, PR link, and that he looks at the pictures and merges.

Stop and ask Mahdi at any point the stop rule in `CLAUDE.md` hits. Near the usage limit: commit, push the branch, run /handoff, stop.
