import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, withTransaction, lock } from './client.ts';
import { env } from '../config/env.ts';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

interface Migration { version: string; name: string; up: string; down: string; checksum: string }

export function readMigrations(): Migration[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.up.sql'))
    .sort()
    .map((file) => {
      const base = file.replace('.up.sql', '');
      const up = fs.readFileSync(path.join(DIR, file), 'utf8').replace(/\r\n/g, '\n');
      const down = fs.readFileSync(path.join(DIR, `${base}.down.sql`), 'utf8');
      return { version: base.slice(0, 3), name: base, up, down, checksum: crypto.createHash('sha256').update(up).digest('hex') };
    });
}

/** Splits a script into statements, leaving quoted text and $$ bodies intact. */
export function splitStatements(sql: string): string[] {
  const out: string[] = [];
  let current = '';
  const token = /--[^\n]*|'(?:[^']|'')*'|\$\$[\s\S]*?\$\$|;|[^;'$-]+|[$'-]/g;
  for (const [part] of sql.matchAll(token)) {
    if (part === ';') {
      if (current.trim()) out.push(current.trim());
      current = '';
    } else if (!part.startsWith('--')) current += part;
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

async function ensureTable() {
  await db.prepare(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY, name TEXT NOT NULL, checksum TEXT NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`).run();
}

export async function appliedMigrations(): Promise<any[]> {
  await ensureTable();
  return db.prepare('SELECT version, name, checksum, applied_at FROM schema_migrations ORDER BY version').all();
}

/** Applies every pending migration, each in its own transaction. Safe to run repeatedly. */
export async function migrateUp(): Promise<string[]> {
  const done = new Map((await appliedMigrations()).map((r) => [r.version, r]));
  const ran: string[] = [];
  for (const m of readMigrations()) {
    const previous = done.get(m.version);
    if (previous) {
      if (previous.checksum !== m.checksum) {
        throw new Error(`Migration ${m.name} was edited after it was applied. Add a new migration instead.`);
      }
      continue;
    }
    await withTransaction(async () => {
      await lock('drevo-migrations');
      if (await db.prepare('SELECT 1 AS x FROM schema_migrations WHERE version = ?').get(m.version)) return;
      for (const statement of splitStatements(m.up)) await db.prepare(statement).run();
      await db.prepare('INSERT INTO schema_migrations (version, name, checksum) VALUES (?, ?, ?)').run(m.version, m.name, m.checksum);
      ran.push(m.name);
    });
  }
  return ran;
}

/** Reverts the latest migration. */
export async function migrateDown(allowDataLoss: boolean): Promise<string | null> {
  if (env.isDeployed && !allowDataLoss) {
    throw new Error('Rolling back can delete data. Take a backup, then repeat with --allow-data-loss.');
  }
  const last = (await appliedMigrations()).at(-1);
  if (!last) return null;
  const m = readMigrations().find((x) => x.version === last.version);
  if (!m) throw new Error(`Migration file for ${last.name} is missing.`);
  await withTransaction(async () => {
    for (const statement of splitStatements(m.down)) await db.prepare(statement).run();
    await db.prepare('DELETE FROM schema_migrations WHERE version = ?').run(m.version);
  });
  return m.name;
}
