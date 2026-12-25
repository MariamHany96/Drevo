# Implementation report

Finding numbers (F, B, D, S, P, X) are those of the earlier technical assessment.

**Status words.** *Tested*: covered by an automated test or a journey in the browser. *Implemented*: the code is written, type-checked and built, but not tried in its real place, usually a phone. *Partial*, *Not started*, *Needs your input*: as they say.

## A. Fixed

### Sign-in, access and private data

| Issue | Original problem | Solution and files | Result |
| --- | --- | --- | --- |
| S1 | A header `x-actor-role: admin` gave administrator rights | Real sessions and an access rule on every route. `server/http/session.ts`, `router.ts` | Tested |
| S2 | One request erased all data | Route and button removed | Tested |
| S3 | Anyone could download students, payments, chats and 20 raw tables | Raw routes removed; each person gets only their own rows. All of `server/modules` | Tested |
| S4 | National ID and licence numbers were public | Public pages contain only public fields. `instructors.ts`, `centers.ts` | Tested |
| S5 | Anyone could read or replace bank details | Owner only; an administrator checks them; the sample account is gone. `money.ts` | Tested |
| S6 | The phone set the price; missing settings meant "paid" | Price from the database; the server will not start live without keys. `payments.ts`, `env.ts` | Tested |
| S7, S9 | Codes readable in a public log; `123456` opened any account | Log removed, codes stored as hashes, no master code. `auth.ts` | Tested |
| S8 | Anyone could approve or delete coaches | Administrator only; new coaches wait for approval | Tested |
| S10 | Unlimited guesses | Limits per phone and address, lock after five wrong tries | Tested |
| S11 | Card number and CVV went to your server | Card form removed; Paymob's own page takes the card | Tested, without a real account |
| S12 | The signature check was skipped if the secret was missing | Always checked | Tested |
| S13 | Payouts without sign-in, marked completed at once | Request → approve → recorded reference | Tested |
| S14 | One student's alert went to up to five others | Goes to that account only. `pushService.ts` | Implemented |
| S16 | Any `.run.app` site was allowed; no security headers | Listed addresses only; security headers. `app.ts` | Tested |
| S17 | Weak random codes | `crypto.randomInt` | Tested |
| S18 | A personal email was a built-in administrator | Firestore is not used any more; rules file removed | Needs your input: change the rules in the live Firebase project |
| S19 | Users could change the server address | Set at build time only | Implemented |

### Booking and money

| Issue | Original problem | Solution and files | Result |
| --- | --- | --- | --- |
| B1, B11 | Each checkout replaced the previous customer's lesson; numbers collided | Unique IDs, no replacing | Tested |
| B2, D1 | Double booking was possible | Locks and a database rule against overlaps. `lessons.ts`, migration `001` | Tested, at the same moment too |
| B3, B4 | A Paymob confirmation created no lesson; a repeat paid twice; the amount was not compared | One transaction, once per message, amount and currency checked. `payments.ts` | Tested |
| B5 | Completing a lesson twice paid twice | Status steps enforced, settled once | Tested |
| B6, B7, B8 | Commission taken twice; whole package paid for lesson 1; always 580 EGP | One calculation from the real price; parts add up exactly | Tested |
| B9 | Booking several lessons always failed | Rewritten: all are saved or none | Tested |
| B10 | Actions fell back to any student's newest package | The package must belong to the caller | Tested |
| B12, D5 | Times depended on the server and were text | Real timestamps in Cairo time | Tested |
| D7 | Anyone could write the ledger | Only the server adds rows; the database refuses changes | Tested |

### Server and database

| Issue | Original problem | Solution and files | Result |
| --- | --- | --- | --- |
| B13 | Internal errors shown to users | One error format with a reference number. `app.ts` | Tested |
| B14 | Invented dashboard figures | Real counts or nothing | Tested |
| B15 | One timer in the web server | Six jobs that several servers can share. `jobs/worker.ts` | Tested |
| D2, D3, D8, D10 | No foreign keys, owners, checks or indexes | All added in migration `001` | Tested |
| D6 | `INSERT OR REPLACE` deleted old rows | Removed everywhere | Tested |
| D9 | No migration history or undo | Numbered migrations with checksums. `db/migrate.ts` | Tested |
| P2, P3 | Whole tables loaded to find a phone; blocking calls | Indexed lookups, asynchronous database and password hashing | Tested |
| X10 | Demo data inside the database file | Separate command that refuses to run when deployed | Tested |

### Apps

| Issue | Original problem | Solution | Result |
| --- | --- | --- | --- |
| F1, F2 | Everyone paid and booked as student `std-101` | The session decides who you are | Tested on the web and server; implemented on mobile |
| F3 | Every phone downloaded everyone's data | Only your own is requested | Same |
| F4 | Screens showed success before the server agreed | They wait for the answer | Same |
| F5 | Face ID passed without any biometrics | The app stays locked if the check fails | Implemented |
| F6 | SOS sent invented coordinates | Sends the real position or says it has none; shows 122 and 123 | Web tested; mobile implemented |
| F7 | Push never registered; wrong channel | Registration and channel fixed | Implemented |
| F10 | 31 type errors | 0 | Tested |
| F15 | Unused camera and background location | Removed | Implemented |
| X1, X2, X9 | Clean installs failed; two lock files | One working npm lock file per project | Tested |
| X3 | No tests | 78 tests | Tested |
| X6, X7 | Guides described another app | Rewritten | – |
| X8 | 19.6 MB archive and other files were public | Demo files are left out of normal builds; reference files moved to `design/` | Tested |

Found and fixed while testing, not in the earlier assessment:

- Booking screens offered times the server would refuse. They now ask the server.
- After one card payment, the next one could fail with "InstaPay reference already used".
- The finance page counted part-refunded money as still held.
- New students had finished videos, an 83% exam score and mastered skills they never earned.
- Sample videos, stock portraits of strangers, invented biographies and a 4.9 rating were shown as real coaches' own.
- SOS dialled an unverified number. Claims about the Central Bank, escrow protection and a hotline had no basis.
- Choosing an SMS provider by name without its keys was accepted if another provider had keys.

## B. Improved

- The web app's first download is about a quarter of the old size; portals load only when opened
- Large pictures in both apps reduced from 13.5 MB to 2.8 MB
- Errors, empty lists and loading states on the main journeys, in both languages
- Windows close with Escape and keep the keyboard focus; zoom is allowed; 481 mobile buttons now announce themselves as buttons
- Unused code, packages and duplicated files removed

## C. Added

- PostgreSQL with a built-in version for local work, migrations, import of old data, backup and restore scripts
- Administrator accounts with an authenticator code, and an audit log
- Finance page: confirm InstaPay transfers, check bank accounts, record payouts and refunds
- Open times, holds, expiry, reminders, no-show, skill marks, problem reports, account deletion
- Settings check at start, health addresses, structured logs, Docker files, GitHub checks, `npm run smoke`

## D. Not finished

| Item | Status | Why, and what is needed |
| --- | --- | --- |
| Live Paymob, Fawry, SMS, WhatsApp, push, maps (3.5, 3.7) | Needs your input | Business accounts and keys. Then follow [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md), parts 4 and 5 |
| Mobile app on real phones (4.2) | Needs your input | A preview build and a few phones |
| D11 backups | Partial | Scripts work; the daily schedule depends on your host |
| P4, S15 photos | Partial | Upload size is limited, but photos are still text in the database. Needs file storage (S3 or similar) before many coaches join |
| P5 several servers | Partial | Jobs are safe on several servers; live updates are not shared between them. Run one server for the pilot |
| D4 data as JSON | Partial | Credits and free times are now worked out from lessons under a lock. A centre's proposed coaches are still JSON |
| P1 long lists | Partial | Money, chat and admin lists are capped. Coach and centre lists still return every row; add pages above about 200 coaches |
| P7, P8 | Partial | Pictures reduced; packages are still fetched more than once |
| F11 accessibility | Partial | Buttons are announced; many icon-only buttons on mobile still need names |
| F8, F9 very large files (2.7) | Not started | Splitting a 6,600-line screen without tests on a phone would risk the journeys you asked to keep. Do it after the device tests |
| F12 long mobile lists, F14 links from notifications | Not started | Same reason. Expo Router belongs to that step |
| F13 offline | Partial | Failed requests are shown and can be repeated. Offline booking was not added on purpose: a time saved offline may already be taken |
| B16 alerts | Partial | Logs and request numbers exist; alerts depend on your host |
| S20 | Partial | 8 mobile packages (2 high) come from Expo's build tools and `react-native-svg`. The only offered fix is a breaking downgrade. Update with the next Expo release |
| X4, X5 names | Needs your input | `app.drivemate.egypt` is in use now. Internal names still contain "drivemate"; renaming stored keys would lose users' saved settings |
| 1.7 rescue, garage, cars | Implemented | Hidden behind the preview setting, not deleted |
| 5.5 legal texts | Needs your input | Privacy policy, terms, refund rules |

**Not adopted:** SQLite for production (PostgreSQL is needed for the overlap rule and for backups), Firestore for live data (it would copy personal data to a second place), and an administrator screen on mobile (an authenticator code and a large screen suit the web).

### Files removed or moved

Replaced by new code: `server.ts`, `server/db.ts`, `server/partnerRoutes.ts`, `server/services/fcmService.ts`, `server/services/centerAuth.ts`, `public/firebase-messaging-sw.js`, `src/services/bookingEngine.ts`, `apps/mobile/src/services/{firestore,location}.ts`, `apps/mobile/src/screens/portals/AdminPortalScreen.tsx`, `STORE_DEPLOYMENT_GUIDE.md`.

Not used by any screen, or only pretended to work: `src/types.ts`; `src/features/learn/{SessionProximityTracker,TheoreticalAcademyView,CurriculumProgressTracker,StudentCenterBookingSection,MobileAvailabilityFilter}.tsx`; `src/features/admin/AdminDashboardView.tsx`; `src/features/onboarding/{DocumentCaptureScanner,CenterOnboardingFlow,RoleSelectionScreen,FaceIdModal}.tsx`; `SessionProximityTracker` and `FaceIdModal` in mobile; `scripts/generateCenterDeck.ts`.

Old settings: root `app.json`, `eas.json`, `metadata.json`, `bun.lock`, `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `firestore.rules.test.ts`, `security_spec.md`.

Left out for safety: `Drevo-Student-App-Redesign.zip`. It was an older copy of the whole project with keys and a database that held student rows. Only its `REDESIGN_NOTES.md` was kept, in `design/`. Your original ZIP still has the archive.

Moved to `design/`: `Drevo-Prototype.html` and the pictures from `public/assets/aistudio`.

## E. Testing results

78 of 78 automated tests pass on the built-in database, PostgreSQL 16 and PostgreSQL 19. Details, and what was not tested: [TESTING_REPORT.md](TESTING_REPORT.md).

## F. Production readiness: **Ready for Staging**

The server, database and web app can go to a staging address now, with test payments. It is not ready for production review, because no real payment, message or phone has been tried, and the legal texts are missing.

## G. Next steps

1. Replace the old keys and take old servers offline
2. Put this version in a new repository and on staging
3. Try the mobile app on real phones
4. Open the Paymob and SMS accounts and test them on staging
5. Decide the open business rules in [REMAINING_TASKS.md](REMAINING_TASKS.md)
