/**
 * Copies an old Drevo SQLite file into PostgreSQL. The old file is opened read-only and never changed.
 *   npm run db:import-sqlite -- path/to/drivemate.db [--dry-run] [--trust-coach-status]
 * It can be run again: rows that already exist are left as they are.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { closeDatabase, db } from '../db/client.ts';
import { migrateUp } from '../db/migrate.ts';
import { normalizeEgyptianMobile } from '../../src/core/validation/egyptianValidation.ts';

export interface ImportReport { copied: Record<string, number>; kept: Record<string, number>; archived: Record<string, number>; skipped: Record<string, number>; notes: string[] }

/** Tables whose rows can be copied safely, parents first. */
const COPY = ['platform_settings', 'packages', 'students', 'training_centers', 'center_users', 'instructors', 'center_packages', 'instructor_package_assignments', 'instructor_bank_accounts'];
/** Sign-in codes, sessions, device tokens and message logs. They are secrets or useless after the move. */
const DROP = new Set(['sms_verifications', 'center_sessions', 'fcm_device_tokens', 'fcm_delivery_logs', 'sms_outbound_logs', 'sqlite_sequence']);

const iso = (v: any) => (typeof v === 'string' && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(v) ? `${v.replace(' ', 'T')}Z` : v);

function adapt(table: string, row: any, trustCoaches: boolean): any {
  const r = { ...row };
  for (const k of Object.keys(r)) {
    if (/_at$/.test(k)) r[k] = iso(r[k]) || undefined;
    if (/_json$/.test(k) && typeof r[k] === 'string') { try { JSON.parse(r[k]); } catch { delete r[k]; } }
    if (r[k] === null || r[k] === undefined) delete r[k];
  }
  if (table === 'students' || table === 'instructors') {
    const m = normalizeEgyptianMobile(String(r.phone ?? ''));
    if (!m.valid) throw new Error('phone number is not valid');
    r.phone = m.e164;
  }
  if (table === 'students') r.id_verified = 0;
  if (table === 'instructors') {
    // The old app let coaches approve and rate themselves, so an administrator checks them again.
    if (!trustCoaches) { r.verified = 0; if (r.status !== 'suspended') r.status = 'pending'; }
    r.provider_type = r.center_id ? 'center_driver' : 'independent';
    Object.assign(r, { rating: 0, reviews_count: 0, completed_lessons: 0, pass_rate: 0, match_score: 0, cancellation_rate: 0, penalty_fines_total_egp: 0, rejection_count_30d: 0 });
  }
  if (table === 'instructor_bank_accounts') r.is_verified = 0;
  if (table === 'training_centers' && r.status === 'needs_docs') r.status = 'docs_requested';
  return r;
}

export async function importSqlite(file: string, opts: { dryRun?: boolean; trustCoaches?: boolean } = {}): Promise<ImportReport> {
  const old = new DatabaseSync(file, { readOnly: true });
  const report: ImportReport = { copied: {}, kept: {}, archived: {}, skipped: {}, notes: [] };
  const add = (b: Record<string, number>, t: string) => { b[t] = (b[t] ?? 0) + 1; };
  const tables = (old.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as any[]).map((t) => t.name as string);
  const archive = async (t: string, row: any, note: string) => {
    add(report.archived, t);
    if (opts.dryRun) return;
    const id = String(row.id ?? row.slot_key ?? row.key ?? row.instructor_id ?? crypto.createHash('sha256').update(JSON.stringify(row)).digest('hex'));
    const clean = { ...row, password_hash: undefined };
    await db.prepare('INSERT INTO legacy_records (source_table, source_id, record_json, note) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').run(t, id, JSON.stringify(clean), note);
  };

  for (const t of COPY.filter((x) => tables.includes(x))) {
    const cols = new Set((await db.prepare("SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ?").all(t)).map((c) => c.c));
    for (const row of old.prepare(`SELECT * FROM ${t}`).all() as any[]) {
      try {
        const r = adapt(t, row, Boolean(opts.trustCoaches));
        const keys = Object.keys(r).filter((k) => cols.has(k));
        if (opts.dryRun) { add(report.copied, t); continue; }
        // The old catalogue and settings replace the starting ones; people and centres are only added.
        const key = t === 'platform_settings' ? 'key' : 'id';
        const onConflict = t === 'packages' || t === 'platform_settings' ? `(${key}) DO UPDATE SET ${keys.filter((k) => k !== key).map((k) => `${k} = excluded.${k}`).join(', ')}` : 'DO NOTHING';
        const res = await db.prepare(`INSERT INTO ${t} (${keys.join(', ')}) VALUES (${keys.map((k) => `@${k}`).join(', ')}) ON CONFLICT ${onConflict}`).run(r);
        if (res.changes) add(report.copied, t);
        else {
          const same = await db.prepare(`SELECT 1 AS x FROM ${t} WHERE ${t === 'instructor_bank_accounts' ? 'instructor_id' : key} = ?`).get(r[t === 'instructor_bank_accounts' ? 'instructor_id' : key]);
          if (same) add(report.kept, t);
          else await archive(t, row, 'Another record already uses the same phone, ID or username.');
        }
      } catch (err: any) {
        report.notes.push(`${t} ${row.id ?? row.instructor_id ?? row.key}: ${err.message}`);
        await archive(t, row, `Could not be copied: ${String(err.message).slice(0, 200)}`);
      }
    }
  }
  for (const t of tables.filter((x) => !COPY.includes(x))) {
    const rows = old.prepare(`SELECT * FROM "${t}"`).all() as any[];
    if (DROP.has(t)) { if (rows.length) report.skipped[t] = rows.length; continue; }
    // Old bookings, payments and ledger rows had no reliable owner, so they are kept for reference only.
    for (const row of rows) await archive(t, row, 'Kept for reference. The old record has no reliable owner.');
  }
  old.close();
  return report;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop()!)) {
  const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
  try {
    if (!file || !fs.existsSync(file)) throw new Error('Give the path of the old SQLite file.');
    await migrateUp();
    const r = await importSqlite(file, { dryRun: process.argv.includes('--dry-run'), trustCoaches: process.argv.includes('--trust-coach-status') });
    console.log(JSON.stringify(r, null, 2));
  } catch (err: any) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
