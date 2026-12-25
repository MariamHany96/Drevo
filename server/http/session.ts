import crypto from 'node:crypto';
import type { Request } from 'express';
import { env } from '../config/env.ts';
import { db } from '../db/client.ts';

export type SubjectType = 'student' | 'instructor' | 'admin' | 'center_user' | 'phone';

/** Who is calling, taken only from a verified session token. Never from headers or the body. */
export interface Actor {
  type: SubjectType;
  id: string;
  name: string;
  phone?: string;
  centerId?: string;
  centerRole?: 'center_admin' | 'center_staff';
  instructor?: any;
  student?: any;
}

const DAY = 86_400_000;
const lifetimeMs = (type: SubjectType) =>
  type === 'student' || type === 'instructor'
    ? env.STUDENT_SESSION_DAYS * DAY
    : type === 'phone'
    ? 30 * 60_000
    : env.STAFF_SESSION_HOURS * 3_600_000;

export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

export async function createSession(type: SubjectType, id: string): Promise<{ token: string; expiresAt: string }> {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + lifetimeMs(type)).toISOString();
  await db
    .prepare('INSERT INTO auth_sessions (token_hash, subject_type, subject_id, expires_at) VALUES (?, ?, ?, ?)')
    .run(hashToken(token), type, id, expiresAt);
  return { token, expiresAt };
}

export function readBearer(req: Request): string | null {
  const match = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/i.exec(req.headers.authorization ?? '');
  return match ? match[1] : null;
}

export async function revokeSession(token: string) {
  await db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(hashToken(token));
}
export async function revokeAllSessions(type: SubjectType, id: string) {
  await db.prepare('DELETE FROM auth_sessions WHERE subject_type = ? AND subject_id = ?').run(type, id);
}

/** Resolves a token to a live account. Suspended or deleted accounts lose access at once. */
export async function resolveActor(token: string): Promise<Actor | null> {
  const row = await db
    .prepare('SELECT * FROM auth_sessions WHERE token_hash = ? AND expires_at > now()')
    .get(hashToken(token));
  if (!row) return null;

  let actor: Actor | null = null;
  if (row.subject_type === 'student') {
    const s = await db.prepare('SELECT * FROM students WHERE id = ? AND deleted_at IS NULL').get(row.subject_id);
    if (s) actor = { type: 'student', id: s.id, name: s.name, phone: s.phone, student: s };
  } else if (row.subject_type === 'instructor') {
    const i = await db
      .prepare("SELECT * FROM instructors WHERE id = ? AND deleted_at IS NULL AND status NOT IN ('deleted', 'suspended')")
      .get(row.subject_id);
    if (i) actor = { type: 'instructor', id: i.id, name: i.name, phone: i.phone, centerId: i.center_id ?? undefined, instructor: i };
  } else if (row.subject_type === 'admin') {
    const a = await db.prepare('SELECT * FROM admin_users WHERE id = ? AND active = 1').get(row.subject_id);
    if (a) actor = { type: 'admin', id: a.id, name: a.display_name };
  } else if (row.subject_type === 'center_user') {
    const u = await db.prepare("SELECT u.* FROM center_users u JOIN training_centers c ON c.id = u.center_id WHERE u.id = ? AND u.active = 1 AND c.status <> 'suspended'").get(row.subject_id);
    if (u) actor = { type: 'center_user', id: u.id, name: u.display_name, centerId: u.center_id, centerRole: u.role };
  } else if (row.subject_type === 'phone') {
    actor = { type: 'phone', id: row.subject_id, name: '', phone: row.subject_id };
  }
  if (!actor) return null;

  // Sliding expiry for app users, written at most once a day.
  if ((actor.type === 'student' || actor.type === 'instructor') && Date.now() - Date.parse(row.last_seen_at) > DAY) {
    await db
      .prepare('UPDATE auth_sessions SET last_seen_at = now(), expires_at = ? WHERE token_hash = ?')
      .run(new Date(Date.now() + lifetimeMs(actor.type)).toISOString(), row.token_hash);
  }
  return actor;
}

export async function audit(actor: Actor | null, action: string, targetType: string, targetId: string, details: object = {}) {
  await db
    .prepare('INSERT INTO audit_log (actor_type, actor_id, action, target_type, target_id, details_json) VALUES (?, ?, ?, ?, ?, ?)')
    .run(actor?.type ?? 'system', actor?.id ?? 'system', action, targetType, targetId, JSON.stringify(details));
}
