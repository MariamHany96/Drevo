import crypto from 'node:crypto';
import fs from 'node:fs';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { env } from '../config/env.ts';
import { db } from '../db/client.ts';
import { badRequest } from '../http/errors.ts';

let ready: boolean | null = null;
function firebaseReady(): boolean {
  if (ready !== null) return ready;
  try {
    const raw = env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (raw) {
      const account = JSON.parse(raw.startsWith('{') ? raw : fs.readFileSync(raw, 'utf8'));
      if (!getApps().length) initializeApp({ credential: cert(account), projectId: env.FIREBASE_PROJECT_ID || account.project_id });
      ready = true;
    } else if (env.GOOGLE_APPLICATION_CREDENTIALS) {
      if (!getApps().length) initializeApp({ credential: applicationDefault(), projectId: env.FIREBASE_PROJECT_ID || undefined });
      ready = true;
    } else ready = false;
  } catch (err: any) {
    console.error('[push] Firebase could not start:', err.message);
    ready = false;
  }
  return ready;
}
export const isWebPushConfigured = firebaseReady;
const isExpoToken = (t: string) => /^Expo(nent)?PushToken\[[^\]]+\]$/.test(t);

export async function registerDeviceToken(p: { userId: string; role: 'student' | 'instructor'; platform: unknown; token: unknown; deviceName?: unknown; language?: unknown }) {
  const token = String(p.token ?? '').trim();
  if (token.length < 20 || token.length > 4096) throw badRequest('A valid device token is required.');
  const platform = ['android', 'ios', 'web'].includes(String(p.platform)) ? String(p.platform) : 'android';
  // A phone that changes hands moves to the new account.
  await db
    .prepare(`INSERT INTO fcm_device_tokens (id, user_id, role, platform, token, device_name, language) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (token) DO UPDATE SET user_id = excluded.user_id, role = excluded.role, platform = excluded.platform,
        device_name = excluded.device_name, language = excluded.language, is_active = 1, updated_at = now()`)
    .run(`dev-${crypto.randomUUID()}`, p.userId, p.role, platform, token, String(p.deviceName ?? '').slice(0, 80), p.language === 'ar' ? 'ar' : 'en');
}
export async function unregisterDeviceToken(userId: string, token: string) {
  await db.prepare('UPDATE fcm_device_tokens SET is_active = 0, updated_at = now() WHERE token = ? AND user_id = ?').run(token, userId);
}

const disable = (token: string) => db.prepare('UPDATE fcm_device_tokens SET is_active = 0, updated_at = now() WHERE token = ?').run(token);

/** Sends to every active device of one person. Throws when a provider fails, so the worker retries. */
export async function sendPush(p: { userId: string; role: 'student' | 'instructor'; titleEn: string; titleAr: string; bodyEn: string; bodyAr: string; data: Record<string, string> }): Promise<number> {
  const devices = await db.prepare('SELECT token, language FROM fcm_device_tokens WHERE user_id = ? AND role = ? AND is_active = 1').all(p.userId, p.role);
  let sent = 0;
  const text = (d: any) => (d.language === 'ar' ? { title: p.titleAr, body: p.bodyAr } : { title: p.titleEn, body: p.bodyEn });

  const expo = devices.filter((d) => isExpoToken(d.token));
  if (expo.length) {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      signal: AbortSignal.timeout(15_000),
      headers: { 'Content-Type': 'application/json', ...(env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${env.EXPO_ACCESS_TOKEN}` } : {}) },
      body: JSON.stringify(expo.map((d) => ({ to: d.token, ...text(d), data: p.data, sound: 'default', priority: 'high', channelId: 'drevo_lessons' }))),
    });
    if (!res.ok) throw new Error(`Expo push returned HTTP ${res.status}`);
    const tickets = ((await res.json()) as any).data ?? [];
    for (const [i, t] of tickets.entries()) {
      if (t.status === 'ok') sent++;
      else if (t.details?.error === 'DeviceNotRegistered') await disable(expo[i].token);
    }
  }
  if (firebaseReady()) {
    for (const d of devices.filter((x) => !isExpoToken(x.token))) {
      try {
        await getMessaging().send({ token: d.token, notification: text(d), data: p.data });
        sent++;
      } catch (err: any) {
        if (/not-registered|invalid-registration/.test(err?.code ?? '')) await disable(d.token);
        else throw err;
      }
    }
  }
  return sent;
}
