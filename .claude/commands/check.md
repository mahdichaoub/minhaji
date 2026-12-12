---
description: Run all project checks locally and summarise only failures.
model: haiku
---
Run `npm run check:fast`. If it passes and Chromium is installed (`npx playwright --version` works and a browser is present), run `npm run e2e`. Report a table: check · pass/fail · first failing line. Do not paste full logs. Do not fix anything unless asked.
