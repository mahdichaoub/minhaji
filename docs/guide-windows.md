# Running the Manhaji agent team on your Windows PC

You talk to Claude Code in plain English. It runs the team (architect, builder, tester, content checker, reviewer) and stops when it needs your OK.

## 1. One-time setup (about 20 minutes)
| Step | What to do |
|---|---|
| 1 | Install **Git for Windows** and **Node.js 22 or newer** (your setup scripts already do this). |
| 2 | Install Claude Code: open PowerShell and run `npm install -g @anthropic-ai/claude-code`, then sign in with `claude` once. |
| 3 | Get the project: `cd $HOME` then `git clone https://github.com/mahdichaoub/minhaji` then `cd minhaji` |
| 4 | Install the project tools: `npm ci` |
| 5 | Install the test browser: `npm run e2e:setup` |
| 6 | Check everything: `npm run check`. It should end with all tests passed. If not, start Claude Code and type `/check`. |
| 7 | On GitHub, turn on the checks: minhaji → Settings → Actions → General → "Allow all actions and reusable workflows" → Save. Checks that GitHub refused before this switch ("startup failure") are not tried again and often show no Re-run button; they run on the next push to that pull request. |
| 8 | On GitHub, protect main: minhaji → Settings → Branches → Add rule → name `main` → tick "Require a pull request before merging" → Save. |

## 2. Every working session
| You type (in PowerShell, inside `minhaji`) | What happens |
|---|---|
| `git pull` | Get the latest version |
| `claude` | Start Claude Code in the project |
| `/status` | A short table: where things stand, what is next |
| `/step S04` | The team takes step S04 through the whole loop |
| `/handoff` | Before you stop: work is saved and a 5-line note is written |

Use `/clear` between two steps, so the next one starts fresh and costs less.

## 3. Your 3 decisions per group
1. **The plan.** Before a group starts, Claude shows its 5-line summary and asks for your OK. Reply yes, or say what to change.
2. **The pictures.** Each PR shows screen pictures at 3 phone sizes. At tries 1 and 2 you also open it in your phone's browser: run `npm run dev -- --host`, then open the address it shows (Network) on your phone, on the same Wi-Fi. At try 3 you install the test app.
3. **Merge.** On GitHub, open the PR and press **Merge**. When a whole group is merged, tell Claude "tag group 3".

## 4. What the team can never do (blocked automatically)
Edit the v23 model in `reference/` · touch secrets or signing keys · push to main or rewrite history · add a new library · delete with rm -rf · read the huge files whole · change the rules or the guard without a PR you approve.

## 5. If something goes wrong
| Problem | Do this |
|---|---|
| A check fails | Type `/check`; Claude explains the first failure in plain words. |
| The builder is stuck | It hands over to the architect after 2 tries; if still stuck, it asks you. |
| Usage limit near | Type `/handoff`; continue tomorrow with `/status`. |
| A step broke something | On GitHub, revert the PR, or tell Claude "go back to tag group-2". |
