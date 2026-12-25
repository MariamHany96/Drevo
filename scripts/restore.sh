#!/usr/bin/env bash
# Restores a backup into an EMPTY database. It refuses to touch a database that already has Drevo tables.
#   RESTORE_DATABASE_URL=postgres://.../drevo_restore npm run db:restore -- backups/drevo-....dump
set -euo pipefail
: "${RESTORE_DATABASE_URL:?Set RESTORE_DATABASE_URL to a new, empty database}"
file="${1:?Give the backup file}"
n=$(psql "$RESTORE_DATABASE_URL" -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'")
if [ "$n" != "0" ]; then echo "That database is not empty ($n tables). Nothing was changed." >&2; exit 1; fi
pg_restore --no-owner --no-privileges --exit-on-error --single-transaction --dbname="$RESTORE_DATABASE_URL" "$file"
psql "$RESTORE_DATABASE_URL" -Atc "SELECT 'Restored. Students: ' || (SELECT count(*) FROM students) || ', lessons: ' || (SELECT count(*) FROM sessions) || ', payments: ' || (SELECT count(*) FROM payments) || ', schema version: ' || (SELECT max(version) FROM schema_migrations)"
