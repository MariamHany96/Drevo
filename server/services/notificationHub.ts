import crypto from 'node:crypto';
import type { Response } from 'express';
import { afterCommit, db } from '../db/client.ts';

export type RecipientRole = 'center_manager' | 'center_driver' | 'independent_driver' | 'student' | 'admin';
export interface NotificationPayload {
  recipientRole: RecipientRole;
  recipientId: string;
  requestId?: string;
  bookingId?: string;
  eventType: string;
  titleEn: string;
  titleAr: string;
  messageEn: string;
  messageAr: string;
}

interface Client { role: RecipientRole; recipientId: string; res: Response }
const clients = new Set<Client>();

/** Opens a live stream limited to one verified recipient. */
export function registerNotificationStream(res: Response, role: RecipientRole, recipientId: string) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  const client: Client = { role, recipientId, res };
  clients.add(client);
  res.write(`event: connected\ndata: {"ok":true}\n\n`);
  const beat = setInterval(() => { if (clients.has(client)) res.write(': ping\n\n'); else clearInterval(beat); }, 25_000);
  res.on('close', () => {
    clearInterval(beat);
    clients.delete(client);
  });
}
/** Ends the open streams of one recipient, for example when their account is suspended. */
export function closeStreamsFor(recipientId: string) {
  for (const c of clients) {
    if (c.recipientId !== recipientId) continue;
    clients.delete(c); // first, so nothing is written to a stream that has ended
    c.res.end();
  }
}
export function closeAllStreams() {
  for (const c of clients) c.res.end();
  clients.clear();
}

/** Only moments the person must act on, or that change their booking, are worth an SMS. */
const SMS_EVENTS = new Set(['drivers_proposed', 'booking_confirmed', 'booking_cancelled', 'payment_verified', 'next_session_declined', 'lesson_reminder']);

/**
 * Saves a notification in the current transaction. Push and SMS go to the outbox, so they are
 * sent only if the booking is really saved, and are retried when a provider is down.
 */
export async function pushNotification(p: NotificationPayload): Promise<string> {
  const id = `notif-${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();
  await db
    .prepare(`INSERT INTO partner_notifications (id, recipient_role, recipient_id, request_id, booking_id, event_type,
        title_en, title_ar, message_en, message_ar, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, p.recipientRole, p.recipientId, p.requestId ?? null, p.bookingId ?? null, p.eventType, p.titleEn, p.titleAr, p.messageEn, p.messageAr, createdAt);

  const outbox = db.prepare('INSERT INTO notification_outbox (channel, payload_json) VALUES (?, ?)');
  const isPerson = p.recipientRole === 'student' || p.recipientRole === 'center_driver' || p.recipientRole === 'independent_driver';
  if (isPerson) await outbox.run('push', JSON.stringify({ ...p, id }));
  if (p.recipientRole === 'student' && SMS_EVENTS.has(p.eventType)) {
    await outbox.run('sms', JSON.stringify({ studentId: p.recipientId, message: `Drevo: ${p.titleAr} - ${p.messageAr}`, purpose: p.eventType }));
  }

  const record = JSON.stringify({ ...p, id, isRead: false, createdAt });
  afterCommit(() => {
    for (const c of clients) {
      if (c.role === p.recipientRole && (c.role === 'admin' || c.recipientId === p.recipientId)) {
        c.res.write(`event: notification\ndata: ${record}\n\n`);
      }
    }
  });
  return id;
}
