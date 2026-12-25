#!/usr/bin/env bash
# Saves the database to one compressed file. Needs pg_dump of the same or a newer major version than the server.
#   DATABASE_URL=postgres://... BACKUP_DIR=/backups npm run db:backup
# Set BACKUP_KEEP_DAYS to delete older files made by this script (default 14, 0 keeps all).
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL}"
dir="${BACKUP_DIR:-./backups}"; keep="${BACKUP_KEEP_DAYS:-14}"
umask 077; mkdir -p "$dir"
file="$dir/drevo-$(date -u +%Y%m%dT%H%M%SZ).dump"
pg_dump --format=custom --no-owner --no-privileges --file="$file.part" "$DATABASE_URL"
pg_restore --list "$file.part" >/dev/null   # an unreadable file is not a backup
mv "$file.part" "$file"
[ "$keep" -gt 0 ] && find "$dir" -name 'drevo-*.dump' -mtime "+$keep" -delete
echo "Saved $file ($(du -h "$file" | cut -f1)). Copy it to another place: a backup on the same machine is not enough."
