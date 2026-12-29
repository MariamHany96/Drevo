# Drevo

Driving lessons in Egypt: students find a verified coach, pay for a package, book lessons and rate them. Coaches manage their schedule and earnings. Training centres offer their own coaches. Administrators check people and money.

**Status: ready for staging, not for real customers yet.** See [docs/IMPLEMENTATION_REPORT.md](docs/IMPLEMENTATION_REPORT.md) and [docs/REMAINING_TASKS.md](docs/REMAINING_TASKS.md).

## 1. Overview

| Part | Folder | What it is |
| --- | --- | --- |
| Server (API) | `server/` | Express + PostgreSQL. It decides prices, times, roles and money |
| Web app | `src/` | Student and coach app, centre portal (`/center`), administrator portal (`/admin`) |
| Mobile app | `apps/mobile/` | Expo / React Native app for students, coaches and centres |
| Shared code | `src/core/` | Types, API client and rules. Copied to the mobile app by `npm run core:sync` |

## 2. Features

- Sign-in by phone code; staff sign-in by password; authenticator code for administrators
- Coach search, real open times, booking, moving, cancelling, no-show, ratings with skill marks
- Payments by card, wallet, Fawry and InstaPay (test payments locally), refunds, coach payouts
- Training centre requests: a centre or coach accepts, proposes a time, the student pays
- Chat, notifications, reminders, reports, account deletion, Arabic and English

## 3. Technology

Node 22, Express 4, PostgreSQL (or the built-in PGlite for local work), React 19, Vite 8, Tailwind 4, Expo 58, TypeScript 6, Vitest 5.

## 4. Architecture

The apps talk only to the API. Every route names who may use it. Bookings and payments run in database transactions, and the database itself refuses overlapping lessons. Details: [docs/TECHNICAL_DOCUMENTATION.md](docs/TECHNICAL_DOCUMENTATION.md).

## 5. What you need

- Node.js **22.18 or newer** and npm
- For the mobile app: Expo Go is **not** enough; use a development build (Android Studio, Xcode or EAS)
- PostgreSQL 16 or newer for staging and production. Not needed locally

## 6. Install

```bash
npm ci
cd apps/mobile && npm ci && cd ../..
```

## 7. Settings

```bash
cp .env.example .env                          # server and web
cp apps/mobile/.env.example apps/mobile/.env  # mobile
```

An empty `.env` works for local development. Each setting is explained in the file.

## 8. Database

Local: nothing to do. The first start creates a database in `.data/postgres`. To add sample coaches and a centre, stop the server and run:

```bash
npm run db:seed-demo
npm run admin:create -- --email you@example.com --name "Your name" --no-2fa   # --no-2fa works only locally
```

To use your own PostgreSQL, set `DATABASE_URL` in `.env`.

> The built-in database can be opened by one program at a time. Stop `npm run dev` before running a `db:` or `admin:` command.

## 9. Migrations

```bash
npm run db:status     # what is applied
npm run db:migrate    # apply what is missing
npm run db:rollback   # undo the last one (can delete data)
```

See [docs/DATABASE_MIGRATION_GUIDE.md](docs/DATABASE_MIGRATION_GUIDE.md), also for importing an old `drivemate.db`.

## 10. Run the web app and the server

```bash
npm run dev
```

Open <http://localhost:3000>, `/center` or `/admin`. Student and coach codes are shown on screen locally, because no message is sent. The sample centre is `demo-center` / `demo-center-password`.

## 11. Run the mobile app

Install the root dependencies once, then start the server from the repository root:

```bash
npm ci
npm run dev
```

In another terminal, start Expo Go:

```bash
cd apps/mobile
npx expo start --go --lan
```

The app uses Expo's LAN host to reach the local server on port `3000`. Keep the phone and computer on the same Wi-Fi. For a different server or port, set `EXPO_PUBLIC_API_BASE_URL` in `apps/mobile/.env`. Store builds require the deployed server's HTTPS URL as an EAS environment variable.

## 12. Tests

```bash
npm run check                                   # everything: types, lint, tests, build
npm test                                        # 78 tests on the built-in database
TEST_DATABASE_URL=postgres://…/drevo_test npm test   # on a real, empty PostgreSQL
npm run smoke                                   # the real server starts and answers
```

## 13. Production build

```bash
npm run build      # web app into dist/
npm start          # with NODE_ENV=production and the required settings
```

## 14. Deployment

[docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) covers hosting, payments, SMS, push, backups and the app stores.

## 15. Known limitations

- Paymob, Fawry, SMS, WhatsApp and push have never been tried with real accounts
- The mobile app compiles and bundles, but was not run on a real phone in this work
- Photos are stored in the database, not in file storage
- Live updates work with one server; with more servers some live updates arrive only on refresh
- Payouts and refunds are transferred by a person, then recorded in the app
- Some screens are still very long files
# Drevo
