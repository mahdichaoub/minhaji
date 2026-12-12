---
description: Run one feature through the whole loop (SPEC → tests → build → check → review → PR). Usage: /feature F12
argument-hint: F12
model: sonnet
---
Run feature **$ARGUMENTS** through the Manhaji loop. You coordinate; the agents do the work. One feature per conversation.

0. Read `CLAUDE.md`, `docs/index.md`, the `$ARGUMENTS` row of `docs/features.md`, the last entry of `docs/factory-log.md`. If another feature is mid-loop (stage building/testing), stop and ask Mahdi.
1. `git switch main && git pull`, then `git switch -c feature/$ARGUMENTS-<short-name>`. Never work on main.
2. **architect** agent: write `src/features/$ARGUMENTS-<name>/SPEC.md`.
   → **STOP.** Show Mahdi the 5-line summary and ask: "OK to build $ARGUMENTS?" Wait for his yes. Commit the SPEC.
3. **tester** agent, phase 1: write the failing tests. Commit.
4. **builder** agent: make them pass inside the SPEC's file list. If it reports stuck after 2 tries, call **architect** with the failure, then builder once more; still stuck → stop and tell Mahdi.
5. **content-checker** agent, only if religious text changed.
6. **tester** agent, phase 2: all checks + scope check + registry and log. Commit.
7. **reviewer** agent (fresh context). CHANGES NEEDED → back to step 4 once; again → stop and tell Mahdi.
8. Push the branch and open a PR (Before / After / How). Never merge.
9. Tell Mahdi in English, short, with a table: what changed for him (nothing, in Step B), checks passed, PR link, and that he should try it on his phone before merging.

Stop and ask Mahdi at any point the stop rule in `CLAUDE.md` hits. Near the usage limit: commit, push the branch, run /handoff, stop.
