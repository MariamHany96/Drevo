# Database migration guide

## The files

`server/db/migrations/NNN_name.up.sql` makes a change; `NNN_name.down.sql` undoes it. Applied ones are listed in `schema_migrations` with a checksum.

| Migration | Adds | Undoing it deletes |
| --- | --- | --- |
| `001_initial_schema` | All tables, foreign keys, checks, indexes, triggers | **Everything** |
| `002_reference_data` | Starting packages and platform settings | Those rows |
| `003_skill_scores` | Skill marks on lessons | The marks |

- Each migration runs in one transaction: it applies fully or not at all.
- An applied file must never be edited. The server refuses to continue if it was. Add a new file instead.
- Locally, migrations run at start. In staging and production the server **does not** change the database. It refuses to start until you run `npm run db:migrate`.

## New installation

```bash
createdb drevo
DATABASE_URL=postgres://… npm run db:migrate
DATABASE_URL=postgres://… npm run db:status
DATABASE_URL=postgres://… npm run admin:create -- --email you@example.com --name "Your name"
```

The first migration runs `CREATE EXTENSION btree_gist`. On most hosted databases the owner may do this. If not, ask the host to enable it.

## Every later release

1. `npm run db:backup`
2. Try the migration on staging with a restored copy of production.
3. `npm run db:migrate` on production, then deploy the new code.

## Undo

```bash
npm run db:rollback                          # local
npm run db:rollback -- --allow-data-loss     # staging or production, after a backup
```

In production, prefer a new migration that fixes the problem, or restoring a backup. A rollback deletes what the migration added.

## Bring in the old SQLite data

Older versions kept data in `drivemate.db`. The old file is opened read-only.

```bash
npm run db:import-sqlite -- path/to/drivemate.db --dry-run   # count only
npm run db:import-sqlite -- path/to/drivemate.db
```

| Old data | What happens |
| --- | --- |
| Students, coaches, centres, centre accounts, packages, settings, bank accounts | Copied |
| Coaches | Copied as **pending**, because the old app let anyone approve themselves. `--trust-coach-status` keeps the old status |
| Bank accounts | Copied as not verified |
| Bookings, payments, ledger, chats, notifications | Kept in `legacy_records` for reference. The old rows did not say reliably who owned them |
| Rows with an invalid phone or a duplicate | Kept in `legacy_records`, with the reason |
| Sign-in codes, sessions, device tokens, SMS logs | Not copied |

Read the report it prints. Running it again does not duplicate anything.

**What was tested:** the automated test, and one run on the small `drivemate.db` found inside your old design archive. From that file, 7 packages, 3 settings, 1 student and 1 centre were copied; 2 students and 1 coach were archived because their phone numbers were not valid. **No production database was available, so nothing has been run on real production data.**

Copying old paid packages into active credits needs a decision for each student. An administrator should do that from `legacy_records`.

## Backup and restore

```bash
DATABASE_URL=… BACKUP_DIR=/safe/place npm run db:backup
RESTORE_DATABASE_URL=postgres://…/drevo_restore npm run db:restore -- /safe/place/drevo-….dump
```

These need `pg_dump` of the same or a newer version than the server. Restore works only into an empty database, so it cannot overwrite a live one. Rehearse it once a month.
