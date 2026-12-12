---
description: Tester runs every check and the scope check, and reports a short table. Usage: /test F12
argument-hint: F12
model: haiku
---
Use the **tester** agent, phase 2, for $ARGUMENTS: `npm run check:fast`, `npm run e2e` (if Chromium is installed), `node tools/scope-check.mjs $ARGUMENTS`. Report a table of results with only the first failing line of each failure.
