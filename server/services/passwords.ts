import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt) as (p: string, salt: string, len: number) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${(await scrypt(password, salt, 64)).toString('hex')}`;
}

const DUMMY = `${'0'.repeat(32)}:${'0'.repeat(128)}`;
/** Takes the same time whether or not the account exists. */
export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  const [salt, hex] = (stored?.includes(':') ? stored : DUMMY).split(':');
  const actual = await scrypt(password, salt, 64);
  const expected = Buffer.from(hex, 'hex');
  return Boolean(stored) && actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
