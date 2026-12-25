# Technical documentation

## Request path

`server/index.ts` starts the app → `server/app.ts` adds the request ID, security headers, allowed origins, rate limits, session and JSON size limit → a module in `server/modules/` handles the route → `server/services/` holds the rules → `server/db/client.ts` runs the SQL.

| Folder | Contents |
| --- | --- |
| `server/config` | Reads and checks all settings once. The server refuses to start in production if one is missing |
| `server/http` | Errors, log lines, access rules, sessions |
| `server/modules` | Routes: auth, people, instructors, centers, requests, bookings, money, packages, theory |
| `server/services` | Lessons, schedule, payments, ledger, push, SMS, WhatsApp, passwords, TOTP |
| `server/jobs/worker.ts` | Background jobs |
| `server/db/migrations` | Numbered SQL files, each with an `up` and a `down` |

The server runs TypeScript directly with Node: use `.ts` in imports, `import type` for types, and no enums.

## Roles

There is no default access: a route without a rule does not compile. The rules are in `server/http/router.ts`.

| Rule | Who |
| --- | --- |
| `public` | Anyone. The list is fixed by a test in `tests/access.test.ts` |
| `verifiedPhone` | Someone who proved a phone number but has no account yet |
| `signedIn` | Any account; the route then checks that the record is theirs |
| `student`, `admin` | That role |
| `instructorSelf` | The coach in the address, or an administrator |
| `centerStaff`, `centerAdmin` | Staff of that centre, or its manager |

Sessions are random tokens. Only a SHA-256 hash is stored, so a copy of the database does not open accounts. Students and coaches: 30 days. Staff: 12 hours. The mobile app keeps the token in the phone's secure storage.

## Booking

1. The app asks `GET /api/instructors/:id/open-times`. The answer uses the same rule that booking uses.
2. The student pays. For card and wallet the time is **held** for 10 minutes.
3. A verified payment turns the hold into a confirmed lesson and activates the package, in one transaction.
4. Later lessons use the package credit: `requested` → the coach confirms → `confirmed`.

```
held ──► confirmed ──► in_progress ──► completed
  │          │  └────► no_show (15 minutes after the start)
  │          └───────► cancelled / reschedule_requested ─► confirmed
requested ─► confirmed | cancelled | expired
```

Two layers prevent double booking: a lock on the coach and the student during booking, and a database constraint (`sessions_no_instructor_overlap`, `sessions_no_student_overlap`) that refuses overlapping times even if the code is wrong.

### Rules in force

| Rule | Value | Where |
| --- | --- | --- |
| Lessons per student per day | 1 | `server/services/lessons.ts` |
| Student cancels more than 6 hours before | Free, credit returned | `src/core/booking` |
| 2 to 6 hours before | 50% refund, 50% to the coach | same |
| Less than 2 hours before | Not possible in the app | same |
| Student no-show | Lesson counts, coach is paid | `server/services/lessons.ts` |
| Platform commission | 15% (`PLATFORM_COMMISSION_RATE`) | settings |
| Centre coaches | Paid by the centre, not by Drevo | `server/services/payments.ts` |

These came from the old app or were chosen as sensible defaults. Please confirm them ([REMAINING_TASKS.md](REMAINING_TASKS.md)).

## Money

- The server reads the price from the database. The app cannot send one.
- `payments`: one row per attempt, with a unique attempt key, so a double tap creates one payment.
- `payment_events`: one row per provider message, so a repeated message does nothing.
- A Paymob or Fawry message counts only if its signature, amount and currency are right.
- `escrow_ledger` can only be added to. A database trigger refuses changes and deletions.
- Payouts and refunds: an administrator transfers the money outside the app and records the reference.

## Data model

35 tables in `001_initial_schema.up.sql`, with comments. The main ones:

`students`, `instructors`, `training_centers`, `center_users`, `admin_users` · `packages` · `payments` → `package_passes` (a bought package) → `sessions` (lessons) → `lesson_events`, `instructor_ratings`, `booking_messages` · `center_booking_requests` · `escrow_ledger`, `refunds`, `bank_transfers`, `instructor_bank_accounts` · `auth_sessions`, `otp_challenges` · `notification_outbox`, `audit_log`, `legacy_records`.

`sessions.starts_at` and `ends_at` are the true times. `date` and `time_slot` are text for display. Lesson times are Cairo time wherever the server runs.

## Background jobs

| Job | Every | Work |
| --- | --- | --- |
| outbox | 5 s | Sends push messages, tries again after a failure |
| late-requests | 15 s | Escalates centre requests nobody answered |
| holds | 30 s | Frees unpaid holds and expired requests |
| payments | 60 s | Asks the provider about payments that got no message |
| reminders | 60 s | Lesson reminders, once each |
| cleanup | 1 h | Deletes old codes, sessions and lesson locations |

They run inside the web server, or alone with `npm run worker` and `RUN_WORKER=false` on the web servers. Database locks make it safe to run several.

## Errors and logs

Every error has the same shape. Unexpected errors show only a reference number; the details are in the server log under the same `requestId`.

```json
{ "success": false, "code": "SLOT_TAKEN", "error": "…", "errorAr": "…", "requestId": "…" }
```

Logs are one JSON line per request, without phone numbers, codes or tokens. One exception: on **staging** without an SMS provider, the sign-in code is printed in the log so testers can sign in. Production cannot start in that state.

## Web and mobile

- `src/core/store/AppContext.tsx` (web) and `apps/mobile/src/context/MobileAppContext.tsx` hold the shared state. They load only the signed-in person's data.
- Edit shared code in `src/core`, then run `npm run core:sync`. CI fails if the copies differ.
- `VITE_PREVIEW_FEATURES` / `EXPO_PUBLIC_PREVIEW_FEATURES` show unfinished ideas: Drevo Life, the centre sales demo and the business plan. Keep them off for real users.
- The administrator portal exists only on the web, where the authenticator code is required.

## Outside services

| Service | Files | Tested with a real account? |
| --- | --- | --- |
| Paymob | `services/paymentGateway.ts`, `modules/money.ts` | No. Signed messages are tested with made-up keys |
| Fawry | same | No. Same as above |
| SMS Misr, Twilio, VictoryLink | `services/smsProvider.ts` | No |
| WhatsApp (Twilio) | `services/whatsappProvider.ts` | No |
| Firebase web push, Expo push | `services/pushService.ts` | No |
| Google Maps | `src/shared/ui/MapComponent.tsx` | No key. The simple map works without one |
