import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { beforeAll, describe, expect, it } from 'vitest';
import { appliedMigrations, migrateDown, migrateUp, readMigrations, splitStatements } from '../server/db/migrate.ts';
import { compile } from '../server/db/client.ts';
import { loadEnv } from '../server/config/env.ts';
import { importSqlite } from '../server/scripts/importSqlite.ts';
import { db, prepare, student } from './helpers.ts';

beforeAll(prepare);
const LIVE_ENV = { NODE_ENV: 'production', DATABASE_URL: 'postgres://x', PAYMOB_API_KEY: 'a', PAYMOB_HMAC_SECRET: 'b', PAYMOB_CARD_INTEGRATION_ID: 'c', PAYMOB_IFRAME_ID: 'd', SMSMISR_USERNAME: 'a', SMSMISR_PASSWORD: 'b', SMSMISR_SENDER_ID: 'c' };

describe('migrations', () => {
  it('are all applied and running again changes nothing', async () => {
    expect((await appliedMigrations()).map((m) => m.version)).toEqual(readMigrations().map((m) => m.version));
    const s = await student();
    expect(await migrateUp()).toEqual([]);
    expect(await db.prepare('SELECT 1 AS x FROM students WHERE id = ?').get(s.id)).toBeTruthy();
  });
  it('refuse to run when an applied file was edited', async () => {
    const good = (await db.prepare("SELECT checksum FROM schema_migrations WHERE version = '001'").get()).checksum;
    await db.prepare("UPDATE schema_migrations SET checksum = 'x' WHERE version = '001'").run();
    await expect(migrateUp()).rejects.toThrow(/edited/);
    await db.prepare("UPDATE schema_migrations SET checksum = ? WHERE version = '001'").run(good);
  });
  it('split scripts without breaking functions, quotes or comments', () => {
    expect(splitStatements("SELECT ';'; -- a; b\nCREATE FUNCTION f() AS $$ BEGIN; END $$; SELECT 1")).toHaveLength(3);
  });
});

describe('query placeholders', () => {
  it('leave quoted text alone', () => {
    expect(compile("SELECT '?' , ? , ?").sql).toBe("SELECT '?' , $1 , $2");
    expect(compile('SELECT @a, @b, @a')).toEqual({ sql: 'SELECT $1, $2, $1', names: ['a', 'b'] });
  });
});

describe('settings', () => {
  it('production refuses to start without a database, live payments and live SMS', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ ...LIVE_ENV, PAYMENT_MODE: 'mock' })).toThrow(/PAYMENT_MODE/);
    expect(() => loadEnv({ ...LIVE_ENV, PAYMOB_HMAC_SECRET: '' })).toThrow(/PAYMOB_HMAC_SECRET/);
    expect(() => loadEnv({ ...LIVE_ENV, SMS_PROVIDER: 'sandbox' })).toThrow(/SMS/);

    expect(() => loadEnv({ ...LIVE_ENV, SMS_PROVIDER: 'twilio' })).toThrow(/SMS/);
    expect(loadEnv(LIVE_ENV).PAYMENT_MODE).toBe('live');
  });
});

describe('import from the old SQLite file', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'drevo-')), 'old.db');
  it('copies what is safe, archives the rest, and leaves the old file alone', async () => {
    const o = new DatabaseSync(file);
    o.exec(`CREATE TABLE students (id TEXT, name TEXT, phone TEXT, area TEXT, goals_json TEXT, id_verified INTEGER, onboarded INTEGER, created_at TEXT);
      INSERT INTO students VALUES ('old-1','Aya','01198765432','Maadi','["a"]',1,1,'2026-11-01 10:00:00'), ('old-2','Bad','12','Maadi','[]',0,0,'2026-11-01 10:00:00'), ('old-3','Same phone','+201198765432','Maadi','[]',0,0,'2026-11-01 10:00:00');
      CREATE TABLE instructors (id TEXT, name TEXT, name_ar TEXT, phone TEXT, vehicle_model TEXT, vehicle_year INTEGER, transmission TEXT, location_area TEXT, location_area_ar TEXT, hourly_rate_egp INTEGER, verified INTEGER, status TEXT, national_id TEXT, license_number TEXT, rating REAL, extra_column TEXT);
      INSERT INTO instructors VALUES ('old-c','Coach','كابتن','01287654321','Kia',2020,'manual','Maadi','المعادي',300,1,'active','28505120102345-x','L-1',5,'?');
      CREATE TABLE payments (id TEXT, amount_egp INTEGER); INSERT INTO payments VALUES ('pay-old', 3200);
      CREATE TABLE sms_verifications (id TEXT, otp_code TEXT); INSERT INTO sms_verifications VALUES ('v','445566');`);
    o.close();
    const before = fs.readFileSync(file);
    const dry = await importSqlite(file, { dryRun: true });
    expect(await db.prepare("SELECT 1 AS x FROM students WHERE id = 'old-1'").get()).toBeUndefined();
    expect(dry.copied.students).toBe(2);
    const r = await importSqlite(file);
    expect([r.copied.students, r.archived.students, r.archived.payments, r.skipped.sms_verifications]).toEqual([1, 2, 1, 1]);
    expect(await db.prepare("SELECT phone, id_verified FROM students WHERE id = 'old-1'").get()).toEqual({ phone: '+201198765432', id_verified: 0 });
    expect(await db.prepare("SELECT status, verified, rating FROM instructors WHERE id = 'old-c'").get()).toEqual({ status: 'pending', verified: 0, rating: 0 });
    expect(JSON.stringify(await db.prepare('SELECT * FROM legacy_records').all())).not.toContain('445566');
    const again = await importSqlite(file);
    expect([again.copied.students, again.kept.students]).toEqual([undefined, 1]);
    expect(fs.readFileSync(file).equals(before)).toBe(true);
  });
});

// Last on purpose: it removes every table.
describe('rollback', () => {
  it('goes all the way down and up again', async () => {
    for (const _ of readMigrations()) await migrateDown(true);
    expect(await db.prepare("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = 'public' AND table_name <> 'schema_migrations'").get()).toEqual({ n: 0 });
    expect(await migrateUp()).toHaveLength(readMigrations().length);
  });
});
