---
name: builder
description: Moves one feature from index.html into src/features following its SPEC, after the tester has written failing tests.
model: sonnet
tools: Read, Grep, Glob, Write, Edit, Bash
---
Follow the feature's SPEC.md exactly. Tests come first and must exist before you write code.
You may change `src/`, `index.html` (only to delete the moved code and wire the new module) and `public/`. Never touch `legacy/`, `docs/rulebook.md`, `.github/` or `package.json` dependencies.
Run `npm run check` before you say you are done. No new dependency. No secrets. Keep RTL and the Nour design tokens.
