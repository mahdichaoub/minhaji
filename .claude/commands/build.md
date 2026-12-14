---
description: Tester writes failing tests, then builder implements an approved SPEC. Usage: /build S04
argument-hint: S04
---
Only if `docs/steps/$ARGUMENTS-*/SPEC.md` exists and Mahdi approved it: use the **tester** agent (phase 1: failing tests), then the **builder** agent. Follow the escalation rule (2 failed fixes → architect). Stop when the tests pass and report.
