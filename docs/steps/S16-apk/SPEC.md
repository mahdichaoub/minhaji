# S16 · Test APK built on GitHub; final check against R01–R21 — SPEC v1 (part 1: the APK build)

Status: building · Group: 9 · Go from Mahdi: 15 Dec 2026 ("Merge and add", answering "merge the Android shell (PR 19) and add an APK build to the GitHub checks")

## 1. Goal
Every GitHub check also builds the test app (a debug APK) and keeps it for 30 days, so Mahdi can install it on his phone. Part 2 of S16 (the final check against R01–R21 on the installed app) comes after S14 and S15.

## 2. Rules and behaviours it carries
- Debug build only, signed with the throwaway debug key Android makes on the runner: no secret, no signing key in the repo, nothing sent to Play.
- The build is a separate job, `android`, beside `check`; it does not change the existing checks.
- Java 21 (what Capacitor 8's Android build needs), Node 22 as before.

## 3. Screens
None.

## 4. Data it owns
None.

## 5. Options
None.

## 6. Acceptance tests
- The `android` job is green on this PR and its artifact `manhaji-test-app` holds `app-debug.apk`.
- The first compile of the S13 Android code (the back button) is this job.

## 7. Files it may touch
- `.github/workflows/check.yml`
- `docs/steps/S16-apk/**`, `docs/decisions.md`, `docs/index.md`, `docs/plan.md`, `docs/factory-log.md`

## 8. Out of scope
- A signed release build, the signing key and Play Console: after the MVP, Mahdi's.
- Part 2: the final R01–R21 check on the phone.

## 5-line summary for Mahdi
1. Every GitHub check now also builds the test app for your phone.
2. It is kept for 30 days on GitHub, under the check's page.
3. It is a test build: no store, no signing key, nothing secret.
4. Your phone will ask you to allow installing it, as for any app not from Play.
5. The final check on your phone comes after reminders (S14) and backup (S15).
