/**
 * Creates an administrator, or resets one.
 *   npm run admin:create -- --email you@example.com --name "Your name"
 * The password is read from the ADMIN_PASSWORD variable, or asked for on screen. It is never printed.
 */
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { closeDatabase, db } from '../db/client.ts';
import { migrateUp } from '../db/migrate.ts';
import { env } from '../config/env.ts';
import { revokeAllSessions } from '../http/session.ts';
import { hashPassword } from '../services/passwords.ts';
import { newTotpSecret } from '../services/totp.ts';

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
try {
  if (!env.isDeployed) await migrateUp();
  const email = String(arg('email') ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Add --email with a valid address.');
  let password = process.env.ADMIN_PASSWORD ?? '';
  if (!password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    password = await rl.question('New password (at least 12 characters): ');
    rl.close();
  }
  if (password.length < 12) throw new Error('The password must have at least 12 characters.');
  const secret = process.argv.includes('--no-2fa') && !env.isDeployed ? null : newTotpSecret();
  const row = await db
    .prepare(`INSERT INTO admin_users (id, email, password_hash, display_name, totp_secret) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (lower(email)) DO UPDATE SET password_hash = excluded.password_hash, display_name = excluded.display_name, totp_secret = excluded.totp_secret, active = 1 RETURNING id`)
    .get(`adm-${crypto.randomUUID()}`, email, await hashPassword(password), arg('name') ?? email, secret);
  await revokeAllSessions('admin', row.id);
  console.log(`Administrator ${email} is ready.`);
  if (secret) {
    console.log('Add this account to an authenticator app (Google Authenticator, 1Password, Authy). It is shown only once:');
    console.log(`  Key: ${secret}\n  Link: otpauth://totp/Drevo:${encodeURIComponent(email)}?secret=${secret}&issuer=Drevo`);
  }
} catch (err: any) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
