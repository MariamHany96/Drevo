# Testing report

Everything under "Run" was really executed on 23–24 December 2026 in a Linux workspace with Node 22. Everything under "Not run" was not.

## Run

| Check | Command | Result |
| --- | --- | --- |
| Clean install, server and web | `npm ci` | Works. The original failed |
| Clean install, mobile | `npm ci` in `apps/mobile` | Works. The original failed |
| Types: server and web | `npm run typecheck` | 0 errors |
| Types: mobile | `npm run typecheck` in `apps/mobile` | 0 errors. The original had 31 |
| Lint: server, web, tests | `npm run lint` | 0 problems |
| Shared code identical in both apps | `npm run core:check` | Same |
| Automated tests, built-in database | `npm test` | **78 of 78 passed** |
| Automated tests, PostgreSQL 16.16 | `TEST_DATABASE_URL=… npm test` | **78 of 78 passed** |
| Automated tests, PostgreSQL 19 | same | **78 of 78 passed** |
| Server starts and answers | `npm run smoke` | Passed |
| Web production build | `npm run build` | Passed. First download 200 KB compressed, 681 KB raw. It was 2.63 MB raw |
| Android bundle | `npx expo export --platform android` | Passed, 6.3 MB |
| Known package vulnerabilities | `npm audit` | Server and web: 0 (was 4). Mobile: 8 (was 19) |
| Staging mode, production packages only, PostgreSQL 16 | by hand | Refuses to start without settings or migrations; then serves the app, the centre portal and the admin portal with no browser errors under the security headers |
| Backup and restore | `scripts/backup.sh`, `scripts/restore.sh` | Coach, centre, package and code rows identical after the restore; a database that is not empty is refused |
| Import of a real old `drivemate.db` | `npm run db:import-sqlite`, twice | 12 rows copied, 40 archived, nothing duplicated |

The tests were also tested: removing the payout lock, the repeated-message protection and part of the activation each made a test fail.

## Journeys tried in a real browser, on PostgreSQL

Phone-size web app, sample coaches, test payments.

- Student: register with a code, book and pay, ask to move a lesson, cancel and get the credit back, book the next lesson, rate, report a problem, payment history
- Coach: accept a new time, confirm, start, complete with skill marks, add a bank account, ask for a payout
- Administrator: sign in with an authenticator code, open every page, verify the bank account, approve and record the payout
- Centre: student sends a request → centre accepts → proposes a coach and time → student pays → the lesson appears
- Main student screens in Arabic, right to left

These found real mistakes that are now fixed: invented free times, hidden buttons in windows, a payment reference that blocked the next payment, a wrong finance total, invented learning progress and sample videos shown as a coach's own.

## What the 78 tests cover

| File | Tests | Covers |
| --- | --- | --- |
| `tests/booking.test.ts` | 28 | Two people booking one time, holds, credits, cancelling, moving, no-show, ratings, reminders, open times, centre requests |
| `tests/payments.test.ts` | 19 | Server prices, double taps, provider signatures, wrong amounts, late and repeated messages, InstaPay, payouts, refunds, finance totals |
| `tests/auth.test.ts` | 13 | Codes, limits, locks, coach approval, administrator second factor, account deletion |
| `tests/access.test.ts` | 11 | Every route against visitors and wrong roles, other people's data, private details, safe errors |
| `tests/migrations.test.ts` | 7 | Up, down, edited files, production settings, old data import |

## Not run

| What | Why | How to test it |
| --- | --- | --- |
| Paymob and Fawry with real or provider test accounts | No accounts | [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md), part 4 |
| Real SMS, WhatsApp, web push, mobile push | No accounts | Part 5 |
| Mobile app on a phone or emulator | No device here. It compiles and bundles, but nobody has tapped through it | Preview APK, then the journeys above |
| iOS build | Needs a Mac or EAS | `eas build --platform ios` |
| Building the Docker image, running the GitHub checks | Base images and GitHub were not reachable. The compose file was checked for syntax only | `docker compose up --build`; push to GitHub |
| Google Maps, YouTube playback | No key; no access to YouTube | Set the key and look |
| Load test | Not done | 100 users searching and booking on staging |
| Independent security test | Must be someone else | Before launch |
| Screen-reader test | Not done | VoiceOver and TalkBack on the main journey |
