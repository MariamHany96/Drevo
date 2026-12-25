import { env } from '../config/env.ts';
import { db, withTransaction } from '../db/client.ts';
import { log } from '../http/logger.ts';
import { escalateCenterRequestToWhatsapp } from '../modules/centerShared.ts';
import { readPaymob } from '../modules/money.ts';
import { logLessonEvent, syncPass, tellStudent } from '../services/lessons.ts';
import { pushNotification } from '../services/notificationHub.ts';
import { inquirePaymobOrder } from '../services/paymentGateway.ts';
import { applyProviderEvent, closePayment } from '../services/payments.ts';
import { sendPush } from '../services/pushService.ts';
import { dispatchSms } from '../services/smsProvider.ts';

/** Frees times held by unpaid checkouts, and lesson requests nobody answered. */
export async function expireHolds() {
  const due = await db.prepare("SELECT id FROM sessions WHERE status IN ('held','requested') AND hold_expires_at < now() LIMIT 100").all();
  for (const { id } of due) {
    await withTransaction(async () => {
      const l = await db.prepare("SELECT * FROM sessions WHERE id = ? AND status IN ('held','requested') AND hold_expires_at < now() FOR UPDATE").get(id);
      if (!l) return;
      await db.prepare("UPDATE sessions SET status = 'expired', updated_at = now() WHERE id = ?").run(id);
      await logLessonEvent(id, l.status, 'expired', null);
      if (l.status === 'requested') {
        await syncPass(l.package_pass_id);
        await tellStudent(l, 'next_session_declined', ['Please choose another lesson time', 'يرجى اختيار موعد آخر للحصة', `The coach did not confirm ${l.date} (${l.time_slot}). Your credit is back.`, `لم يؤكد المدرب موعد ${l.date} (${l.time_slot}). عاد رصيد الحصة.`]);
      }
    });
  }
  // A new time nobody answered: the original confirmed time stays.
  const stale = await db.prepare("SELECT * FROM sessions WHERE status = 'reschedule_requested' AND (updated_at < now() - interval '24 hours' OR starts_at < now() + interval '2 hours') LIMIT 100").all();
  for (const l of stale) {
    await withTransaction(async () => {
      const r = await db.prepare("UPDATE sessions SET status = 'confirmed', reschedule_status = 'expired', updated_at = now() WHERE id = ? AND status = 'reschedule_requested'").run(l.id);
      if (!r.changes) return;
      await logLessonEvent(l.id, 'reschedule_requested', 'confirmed', null, 'No answer to the new time');
      if (l.package_pass_id) await syncPass(l.package_pass_id);
      await tellStudent(l, 'next_session_declined', ['Your original lesson time stays', 'يبقى موعد حصتك الأصلي', `${l.date} (${l.time_slot}).`, `${l.date} (${l.time_slot}).`]);
    });
  }
  return due.length + stale.length;
}

/** Checks late card and wallet orders with Paymob before closing them, so a lost notification never loses a payment. */
export async function reconcilePayments() {
  const due = await db.prepare(`SELECT * FROM payments WHERE gateway_status IN ('pending','pending_gateway','awaiting_fawry_cash') AND expires_at < now() ORDER BY expires_at LIMIT 20`).all();
  for (const p of due) {
    try {
      if (p.gateway_mode === 'live_paymob') {
        const t = await inquirePaymobOrder(p.id);
        if (t?.id) {
          const e = readPaymob(t);
          if (e.paid) { await applyProviderEvent({ ...e, paymentId: p.id }); continue; }
        }
      }
      await closePayment(p.id, 'expired');
    } catch (err: any) {
      // Provider unreachable: leave the order open and ask again on the next round.
      log('warn', 'payment_check_failed', { paymentId: p.id, message: err.message });
    }
  }
  return due.length;
}

export async function sendReminders() {
  let n = 0;
  for (const [col, hours, en, ar] of [['reminder_24h_at', 24, 'tomorrow', 'غداً'], ['reminder_2h_at', 2, 'soon', 'قريباً']] as const) {
    const rows = await db.prepare(`SELECT * FROM sessions WHERE status = 'confirmed' AND ${col} IS NULL AND starts_at > now() AND starts_at < now() + interval '${hours} hours' LIMIT 200`).all();
    for (const l of rows) {
      await withTransaction(async () => {
        const mine = await db.prepare(`UPDATE sessions SET ${col} = now() WHERE id = ? AND ${col} IS NULL`).run(l.id);
        // Booked at short notice: the 2-hour reminder is enough.
        if (!mine.changes || (hours === 24 && Date.parse(l.starts_at) - Date.now() < 3 * 3_600_000)) return;
        const t = { bookingId: l.id, eventType: 'lesson_reminder', titleEn: `Your lesson is ${en}`, titleAr: `حصتك ${ar}`, messageEn: `${l.date} (${l.time_slot}) · ${l.pickup_location}`, messageAr: `${l.date} (${l.time_slot}) · ${l.pickup_location_ar}` };
        await pushNotification({ ...t, recipientRole: 'student', recipientId: l.student_id });
        await pushNotification({ ...t, recipientRole: l.provider_type === 'training_center' ? 'center_driver' : 'independent_driver', recipientId: l.instructor_id });
        n++;
      });
    }
  }
  return n;
}

export async function escalateLateRequests() {
  const rows = await db.prepare("SELECT * FROM center_booking_requests WHERE status = 'pending' AND provider_type = 'training_center' AND whatsapp_escalated_at IS NULL AND sla_deadline_at < now() LIMIT 20").all();
  for (const r of rows) {
    // Marked first, so two workers never message the same centre twice.
    const mine = await db.prepare('UPDATE center_booking_requests SET whatsapp_escalated_at = now() WHERE id = ? AND whatsapp_escalated_at IS NULL').run(r.id);
    if (mine.changes) await escalateCenterRequestToWhatsapp(r, 'auto_sla');
  }
  return rows.length;
}

/** Sends waiting push and SMS messages. Failures are retried with growing delays, then marked failed. */
export async function drainOutbox(limit = 50) {
  let handled = 0;
  while (handled < limit) {
    const row = await withTransaction(async () => {
      const r = await db.prepare("SELECT * FROM notification_outbox WHERE status = 'pending' AND next_attempt_at <= now() ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED").get();
      // Reserved for two minutes while it is being sent.
      if (r) await db.prepare("UPDATE notification_outbox SET attempts = attempts + 1, next_attempt_at = now() + interval '2 minutes' WHERE id = ?").run(r.id);
      return r;
    });
    if (!row) break;
    handled++;
    const p = JSON.parse(row.payload_json);
    try {
      if (row.channel === 'push') {
        await sendPush({ userId: p.recipientId, role: p.recipientRole === 'student' ? 'student' : 'instructor', titleEn: p.titleEn, titleAr: p.titleAr, bodyEn: p.messageEn, bodyAr: p.messageAr, data: { notificationId: p.id, requestId: p.requestId ?? '', bookingId: p.bookingId ?? '', eventType: p.eventType } });
      } else {
        const s = await db.prepare('SELECT phone FROM students WHERE id = ? AND deleted_at IS NULL').get(p.studentId);
        if (s) {
          const r = await dispatchSms({ phone: s.phone, message: p.message, purpose: 'general' });
          if (!r.success) throw new Error(r.error ?? 'SMS failed');
        }
      }
      await db.prepare("UPDATE notification_outbox SET status = 'sent', last_error = NULL WHERE id = ?").run(row.id);
    } catch (err: any) {
      const attempts = row.attempts + 1;
      await db.prepare(`UPDATE notification_outbox SET status = ?, last_error = ?, next_attempt_at = now() + ? * interval '1 minute' WHERE id = ?`).run(attempts >= 5 ? 'failed' : 'pending', String(err.message).slice(0, 300), 2 ** attempts, row.id);
    }
  }
  return handled;
}

export async function cleanUp() {
  await db.prepare('DELETE FROM auth_sessions WHERE expires_at < now()').run();
  await db.prepare("DELETE FROM otp_challenges WHERE created_at < now() - interval '1 day'").run();
  await db.prepare("DELETE FROM notification_outbox WHERE status = 'sent' AND created_at < now() - interval '14 days'").run();
  // Lesson locations are personal data and have no use after the lesson.
  await db.prepare("UPDATE sessions SET student_lat = NULL, student_lng = NULL, live_location_sharing = 0 WHERE live_location_sharing = 1 AND ends_at < now() - interval '1 hour'").run();
}

const JOBS: Array<[string, number, () => Promise<unknown>]> = [
  ['outbox', 5_000, drainOutbox as () => Promise<unknown>],
  ['holds', 30_000, expireHolds],
  ['late-requests', 15_000, escalateLateRequests],
  ['payments', 60_000, reconcilePayments],
  ['reminders', 60_000, sendReminders],
  ['cleanup', 3_600_000, cleanUp],
];

/** Every job is safe to run on several servers at once. */
export function startWorker(): () => Promise<void> {
  const running = new Set<Promise<unknown>>();
  const timers = JOBS.map(([name, every, job]) => {
    let busy = false;
    return setInterval(() => {
      if (busy) return;
      busy = true;
      const run = job().catch((err) => log('error', 'job_failed', { job: name, message: err.message })).finally(() => { busy = false; running.delete(run); });
      running.add(run);
    }, every);
  });
  log('info', 'worker_started', { env: env.APP_ENV });
  return async () => {
    timers.forEach(clearInterval);
    await Promise.allSettled([...running]);
  };
}
