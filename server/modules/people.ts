import crypto from 'node:crypto';
import { db, withTransaction } from '../db/client.ts';
import { access, type Api } from '../http/router.ts';
import { badRequest, conflict, forbidden, notFound } from '../http/errors.ts';
import { audit, hashToken, readBearer, resolveActor } from '../http/session.ts';
import { bookingParties, isParty, mailbox } from '../services/access.ts';
import { createRefund, passById, syncPass } from '../services/lessons.ts';
import { pushNotification, registerNotificationStream } from '../services/notificationHub.ts';
import { registerDeviceToken, sendPush, unregisterDeviceToken } from '../services/pushService.ts';
import { sanitizePlainText } from '../../src/core/validation/egyptianValidation.ts';
import { mapStudent } from './auth.ts';

const mapNote = (r: any) => ({ id: r.id, recipientRole: r.recipient_role, recipientId: r.recipient_id, requestId: r.request_id ?? undefined, bookingId: r.booking_id ?? r.request_id ?? undefined, eventType: r.event_type, titleEn: r.title_en, titleAr: r.title_ar, messageEn: r.message_en, messageAr: r.message_ar, isRead: Boolean(r.is_read), createdAt: r.created_at });
const tickets = new Map<string, { role: any; id: string; until: number; session: string }>();

export function registerPeopleRoutes(api: Api) {
  // ---- Notifications: always the caller's own mailbox
  api.get('/api/notifications', access.signedIn, async (req, res) => {
    const m = mailbox(req.actor!);
    res.json((await db.prepare('SELECT * FROM partner_notifications WHERE recipient_role = ? AND recipient_id = ? ORDER BY created_at DESC LIMIT 50').all(m.role, m.id)).map(mapNote));
  });
  api.post('/api/notifications/:id/read', access.signedIn, async (req, res) => {
    const m = mailbox(req.actor!);
    await db.prepare('UPDATE partner_notifications SET is_read = 1 WHERE id = ? AND recipient_role = ? AND recipient_id = ?').run(req.params.id, m.role, m.id);
    res.json({ success: true });
  });
  api.post('/api/notifications/mark-all-read', access.signedIn, async (req, res) => {
    const m = mailbox(req.actor!);
    await db.prepare('UPDATE partner_notifications SET is_read = 1 WHERE is_read = 0 AND recipient_role = ? AND recipient_id = ?').run(m.role, m.id);
    res.json({ success: true });
  });
  /** A browser stream cannot send the sign-in header, so it uses a ticket that works once, for one minute. */
  api.post('/api/notifications/stream-ticket', access.signedIn, (req, res) => {
    for (const [k, t] of tickets) if (t.until < Date.now()) tickets.delete(k);
    const ticket = crypto.randomBytes(24).toString('base64url');
    tickets.set(hashToken(ticket), { ...mailbox(req.actor!), until: Date.now() + 60_000, session: readBearer(req)! });
    res.json({ ticket });
  });
  api.get('/api/notifications/stream', access.public, async (req, res) => {
    const k = hashToken(String(req.query.ticket ?? ''));
    const t = tickets.get(k);
    tickets.delete(k);
    // The session is checked again: it may have ended after the ticket was given out.
    if (!t || t.until < Date.now() || !(await resolveActor(t.session))) throw forbidden();
    registerNotificationStream(res, t.role, t.id);
  });
  api.post('/api/push/register-token', access.signedIn, async (req, res) => {
    const a = req.actor!;
    if (a.type !== 'student' && a.type !== 'instructor') throw forbidden();
    await registerDeviceToken({ userId: a.id, role: a.type, platform: req.body?.platform, token: req.body?.token, deviceName: req.body?.deviceName, language: req.body?.language });
    res.json({ success: true });
  });
  api.delete('/api/push/unregister-token', access.signedIn, async (req, res) => {
    await unregisterDeviceToken(req.actor!.id, String(req.body?.token ?? ''));
    res.json({ success: true });
  });
  /** Sends a test push to the caller's own devices only. */
  api.post('/api/push/test', access.signedIn, async (req, res) => {
    const a = req.actor!;
    if (a.type !== 'student' && a.type !== 'instructor') throw forbidden();
    const sent = await sendPush({ userId: a.id, role: a.type, titleEn: 'Drevo test', titleAr: 'تجربة دريفو', bodyEn: 'Notifications work on this device.', bodyAr: 'الإشعارات تعمل على هذا الجهاز.', data: { eventType: 'test' } });
    res.json({ success: sent > 0, dispatched: sent });
  });

  // ---- Chat
  api.get('/api/messages/:bookingId', access.signedIn, async (req, res) => {
    const p = await bookingParties(req.params.bookingId);
    if (!p) return res.json([]);
    if (!isParty(req.actor!, p)) throw forbidden();
    const rows = await db.prepare('SELECT * FROM (SELECT * FROM booking_messages WHERE booking_id = ? ORDER BY created_at DESC LIMIT 200) m ORDER BY created_at').all(req.params.bookingId);
    res.json(rows.map((r) => ({ id: r.id, bookingId: r.booking_id, senderRole: r.sender_role, senderName: r.sender_name, mine: r.sender_id === req.actor!.id, messageText: r.message_text, messageType: r.message_type, meetingPointName: r.meeting_point_name, lat: r.lat, lng: r.lng, status: r.status, createdAt: r.created_at })));
  });
  api.post('/api/messages/:bookingId', access.signedIn, async (req, res) => {
    const a = req.actor!, bookingId = req.params.bookingId;
    const p = await bookingParties(bookingId);
    if (!p) throw notFound('This booking does not exist.', 'هذا الحجز غير موجود.');
    if (!isParty(a, p)) throw forbidden();
    const text = sanitizePlainText(String(req.body?.messageText ?? ''), 1000);
    const place = req.body?.meetingPointName ? sanitizePlainText(String(req.body.meetingPointName), 200) : null;
    if (!text && !place) throw badRequest('Write a message first.', 'اكتب رسالة أولاً.');
    const lat = Number(req.body?.lat), lng = Number(req.body?.lng);
    const pin = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && req.body?.lat !== null;
    // The sender's name and role come from the session.
    const role = a.type === 'student' ? 'student' : a.type === 'center_user' ? 'center_manager' : a.type === 'admin' ? 'admin' : a.instructor?.provider_type === 'center_driver' ? 'center_driver' : 'instructor';
    const shownName = a.type === 'center_user' ? 'Booking Coordinator' : a.name;
    const id = `msg-${crypto.randomUUID()}`, createdAt = new Date().toISOString();
    const type = pin ? 'location' : place ? 'meeting_point' : 'text';
    await db.prepare('INSERT INTO booking_messages (id, booking_id, sender_role, sender_id, sender_name, message_text, message_type, meeting_point_name, lat, lng, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, bookingId, role, a.id, shownName, text, typeof req.body?.messageType === 'string' ? req.body.messageType.slice(0, 30) : type, place, pin ? lat : null, pin ? lng : null, createdAt);
    const preview = (text || place || '').slice(0, 110);
    const base = { bookingId, eventType: 'chat_message', titleEn: `New message from ${shownName}`, titleAr: `رسالة جديدة من ${a.type === 'center_user' ? 'منسق التدريب' : a.name}`, messageEn: preview, messageAr: preview };
    if (a.type !== 'student') await pushNotification({ ...base, recipientRole: 'student', recipientId: p.studentId });
    else if (p.instructorId && req.body?.recipientRole !== 'center_manager') {
      const d = await db.prepare('SELECT provider_type FROM instructors WHERE id = ?').get(p.instructorId);
      await pushNotification({ ...base, recipientRole: d?.provider_type === 'center_driver' ? 'center_driver' : 'independent_driver', recipientId: p.instructorId });
    } else if (p.centerId) await pushNotification({ ...base, recipientRole: 'center_manager', recipientId: p.centerId });
    res.json({ success: true, id, bookingId, senderRole: role, senderName: shownName, mine: true, messageText: text, messageType: type, meetingPointName: place ?? undefined, lat: pin ? lat : undefined, lng: pin ? lng : undefined, status: 'delivered', createdAt });
  });

  // ---- Ratings: one per completed lesson, by the student who took it
  api.get('/api/instructors/:id/ratings', access.public, async (req, res) => {
    const rows = await db.prepare('SELECT * FROM instructor_ratings WHERE instructor_id = ? ORDER BY created_at DESC LIMIT 100').all(req.params.id);
    const agg = await db.prepare('SELECT COUNT(*) AS n, COALESCE(AVG(rating), 0) AS avg FROM instructor_ratings WHERE instructor_id = ?').get(req.params.id);
    res.json({ instructorId: req.params.id, averageRating: Number(Number(agg.avg).toFixed(2)), reviewsCount: agg.n, reviews: rows.map((r) => ({ id: r.id, sessionNumber: r.session_number ?? undefined, instructorId: r.instructor_id, studentName: String(r.student_name).split(' ')[0], rating: r.rating, tags: JSON.parse(r.tags_json), comment: r.comment, createdAt: r.created_at })) });
  });
  api.post('/api/instructors/:id/ratings', access.student, async (req, res) => {
    const a = req.actor!, b = req.body ?? {};
    const rating = Number(b.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest('Choose 1 to 5 stars.', 'اختر من نجمة إلى ٥ نجوم.');
    const l = b.packagePassId && b.sessionNumber
      ? await db.prepare("SELECT * FROM sessions WHERE package_pass_id = ? AND session_number = ? AND status = 'completed'").get(String(b.packagePassId), Number(b.sessionNumber))
      : await db.prepare('SELECT * FROM sessions WHERE id = ?').get(String(b.sessionId ?? ''));
    if (!l || l.student_id !== a.id || l.instructor_id !== req.params.id || l.status !== 'completed') throw conflict('LESSON_NOT_COMPLETED', 'You can rate a lesson after it is completed.', 'يمكنك تقييم الحصة بعد إتمامها.');
    const out = await withTransaction(async () => {
      const tags = Array.isArray(b.tags) ? b.tags.slice(0, 10).map((t: any) => sanitizePlainText(String(t), 60)) : [];
      await db.prepare(`INSERT INTO instructor_ratings (id, session_id, session_number, package_pass_id, instructor_id, student_id, student_name, rating, tags_json, comment) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (session_id) DO UPDATE SET rating = excluded.rating, tags_json = excluded.tags_json, comment = excluded.comment`)
        .run(`rev-${crypto.randomUUID()}`, l.id, l.session_number, l.package_pass_id, l.instructor_id, a.id, a.name, rating, JSON.stringify(tags), sanitizePlainText(String(b.comment ?? ''), 600));
      const agg = await db.prepare('UPDATE instructors SET rating = x.avg, reviews_count = x.n FROM (SELECT ROUND(AVG(rating), 2)::float8 AS avg, COUNT(*)::int AS n FROM instructor_ratings WHERE instructor_id = ?) x WHERE id = ? RETURNING rating, reviews_count').get(l.instructor_id, l.instructor_id);
      if (l.package_pass_id) await syncPass(l.package_pass_id);
      return agg;
    });
    res.json({ success: true, sessionId: l.id, sessionNumber: l.session_number, packagePassId: l.package_pass_id, newAverageRating: out.rating, newReviewsCount: out.reviews_count });
  });

  // ---- Safety
  /** Saves an alert for the operations team. The answer says exactly that and never claims that help is on its way. */
  api.post('/api/emergency/sos', access.student, async (req, res) => {
    const a = req.actor!, b = req.body ?? {};
    const lat = Number(b.lat), lng = Number(b.lng);
    const located = b.lat !== undefined && b.lat !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const l = await db.prepare("SELECT instructor_id, instructor_name FROM sessions WHERE student_id = ? AND status IN ('confirmed','in_progress') AND starts_at < now() + interval '2 hours' AND ends_at > now() - interval '2 hours' ORDER BY starts_at LIMIT 1").get(a.id);
    const id = `sos-${crypto.randomUUID()}`;
    await db.prepare('INSERT INTO emergency_sos_dispatches (id, student_id, student_name, student_phone, instructor_id, instructor_name, lat, lng, accuracy_meters, location_address, location_address_ar, emergency_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, a.id, a.name, a.phone, l?.instructor_id ?? null, l?.instructor_name ?? null, located ? lat : null, located ? lng : null, Number(b.accuracyMeters) || null, String(b.locationAddress ?? '').slice(0, 300), String(b.locationAddressAr ?? '').slice(0, 300), String(b.emergencyType ?? 'safety_panic').slice(0, 40));
    await pushNotification({ recipientRole: 'admin', recipientId: 'admin', bookingId: id, eventType: 'sos', titleEn: `SOS from ${a.name}`, titleAr: `نداء طوارئ من ${a.name}`, messageEn: `${a.phone}${located ? ` · ${lat.toFixed(5)}, ${lng.toFixed(5)}` : ' · location not available'}`, messageAr: `${a.phone}${located ? ` · ${lat.toFixed(5)}, ${lng.toFixed(5)}` : ' · الموقع غير متاح'}` });
    res.json({ success: true, id, status: 'recorded', locationSaved: located, messageEn: 'Your alert was saved for the Drevo team. If you are in danger, call the police on 122 or an ambulance on 123 now.', messageAr: 'تم حفظ بلاغك لدى فريق دريفو. إذا كنت في خطر اتصل الآن بالشرطة ١٢٢ أو الإسعاف ١٢٣.', dispatchedAt: new Date().toISOString() });
  });
  api.get('/api/emergency/sos', access.admin, async (_req, res) => {
    res.json((await db.prepare('SELECT * FROM emergency_sos_dispatches ORDER BY created_at DESC LIMIT 100').all()).map((r) => ({ id: r.id, studentId: r.student_id, studentName: r.student_name, studentPhone: r.student_phone, instructorId: r.instructor_id, instructorName: r.instructor_name, lat: r.lat, lng: r.lng, accuracyMeters: r.accuracy_meters, locationAddress: r.location_address, locationAddressAr: r.location_address_ar, emergencyType: r.emergency_type, status: r.status, createdAt: r.created_at })));
  });
  api.put('/api/emergency/sos/:id/resolve', access.signedIn, async (req, res) => {
    const a = req.actor!;
    const r = await db.prepare("UPDATE emergency_sos_dispatches SET status = 'resolved' WHERE id = ? AND (student_id = ? OR ?::int = 1)").run(req.params.id, a.id, a.type === 'admin' ? 1 : 0);
    if (!r.changes) throw notFound();
    res.json({ success: true, id: req.params.id, status: 'resolved', messageEn: 'Alert closed.', messageAr: 'تم إغلاق البلاغ.' });
  });

  /** Report a person, a message or a problem with a lesson. Lesson problems open a dispute. */
  api.post('/api/reports', access.signedIn, async (req, res) => {
    const a = req.actor!, b = req.body ?? {};
    const reason = sanitizePlainText(String(b.reason ?? ''), 1000);
    if (reason.length < 5) throw badRequest('Tell us what happened.', 'اكتب لنا ما حدث.');
    const id = `rep-${crypto.randomUUID()}`;
    const l = b.sessionId ? await db.prepare('SELECT * FROM sessions WHERE id = ?').get(String(b.sessionId)) : null;
    if (l && !isParty(a, { studentId: l.student_id, instructorId: l.instructor_id, centerId: l.center_id })) throw forbidden();
    await withTransaction(async () => {
      await db.prepare('INSERT INTO user_reports (id, reporter_type, reporter_id, target_type, target_id, reason) VALUES (?, ?, ?, ?, ?, ?)').run(id, a.type, a.id, l ? 'lesson' : String(b.targetType ?? 'other').slice(0, 30), l?.id ?? String(b.targetId ?? '').slice(0, 100), reason);
      if (l && a.type === 'student' && !(await db.prepare("SELECT 1 AS x FROM disputes WHERE session_id = ? AND status = 'pending_review'").get(l.id))) {
        await db.prepare('INSERT INTO disputes (id, session_id, student_name, instructor_name, lesson_date, dispute_reason, dispute_reason_ar, evidence_summary, evidence_summary_ar, amount_egp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(`dsp-${crypto.randomUUID()}`, l.id, l.student_name, l.instructor_name, `${l.date} ${l.time_slot}`, reason, reason, `Lesson status: ${l.status}`, `حالة الحصة: ${l.status}`, l.gross_egp);
      }
      await pushNotification({ recipientRole: 'admin', recipientId: 'admin', bookingId: id, eventType: 'report', titleEn: `New report from ${a.name}`, titleAr: `بلاغ جديد من ${a.name}`, messageEn: reason.slice(0, 160), messageAr: reason.slice(0, 160) });
    });
    res.status(201).json({ success: true, id, messageEn: 'Thank you. Our team will review your report.', messageAr: 'شكراً لك. سيراجع فريقنا بلاغك.' });
  });

  // ---- Administrator
  api.get('/api/students', access.admin, async (_req, res) => {
    res.json((await db.prepare('SELECT * FROM students WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 500').all()).map(mapStudent));
  });
  api.get('/api/admin/reports', access.admin, async (_req, res) => {
    res.json((await db.prepare('SELECT * FROM user_reports ORDER BY created_at DESC LIMIT 200').all()).map((r) => ({ id: r.id, reporterType: r.reporter_type, reporterId: r.reporter_id, targetType: r.target_type, targetId: r.target_id, reason: r.reason, status: r.status, createdAt: r.created_at })));
  });
  api.get('/api/admin/packages-sold', access.admin, async (_req, res) => {
    res.json(await db.prepare("SELECT p.id, p.status, s.name AS \"studentName\", p.instructor_name AS \"instructorName\", p.package_title AS \"packageTitle\", p.total_sessions AS \"totalSessions\", p.completed_sessions AS \"completedSessions\", p.remaining_sessions AS \"remainingSessions\", p.total_paid_egp AS \"totalPaidEgp\", p.created_at AS \"createdAt\" FROM package_passes p JOIN students s ON s.id = p.student_id WHERE p.status <> 'pending_payment' ORDER BY p.created_at DESC LIMIT 300").all());
  });
  api.get('/api/admin/audit-log', access.admin, async (_req, res) => {
    res.json(await db.prepare('SELECT actor_type AS "actorType", actor_id AS "actorId", action, target_type AS "targetType", target_id AS "targetId", created_at AS "createdAt" FROM audit_log ORDER BY id DESC LIMIT 200').all());
  });
  api.get('/api/cancellations', access.signedIn, async (req, res) => {
    const a = req.actor!;
    if (a.type !== 'admin' && a.type !== 'instructor') throw forbidden();
    const rows = await db.prepare(`SELECT * FROM rejections WHERE ${a.type === 'admin' ? 'TRUE' : 'instructor_id = ?'} ORDER BY timestamp DESC LIMIT 200`).all(...(a.type === 'admin' ? [] : [a.id]));
    res.json(rows.map((r) => ({ id: r.id, instructorId: r.instructor_id, instructorName: r.instructor_name, studentId: r.student_id, studentName: r.student_name, sessionId: r.session_id, reasonCategory: r.reason_category, reasonDescription: r.reason_description, reasonDescriptionAr: r.reason_description_ar, timestamp: r.timestamp, penaltyAppliedEgp: r.penalty_applied_egp, studentCompensationEgp: r.student_compensation_egp, proofDocumentUrl: r.proof_document_url, adminReviewed: Boolean(r.admin_reviewed), reallocatedInstructorName: r.reallocated_instructor_name })));
  });
  api.post('/api/cancellations/:id/review', access.admin, async (req, res) => {
    const action = req.body?.action;
    if (!['uphold_fine', 'waive_fine'].includes(action)) throw badRequest('Choose uphold or waive.');
    await withTransaction(async () => {
      const r = await db.prepare('SELECT * FROM rejections WHERE id = ? AND admin_reviewed = 0 FOR UPDATE').get(req.params.id);
      if (!r) throw conflict('ALREADY_REVIEWED', 'This record was already reviewed.', 'تمت مراجعة هذا السجل بالفعل.');
      if (action === 'waive_fine') {
        await db.prepare('UPDATE instructors SET penalty_fines_total_egp = GREATEST(0, penalty_fines_total_egp - ?) WHERE id = ?').run(r.penalty_applied_egp, r.instructor_id);
        await db.prepare('UPDATE rejections SET penalty_applied_egp = 0, admin_reviewed = 1 WHERE id = ?').run(r.id);
      } else await db.prepare('UPDATE rejections SET admin_reviewed = 1 WHERE id = ?').run(r.id);
      await audit(req.actor!, `fine.${action}`, 'rejection', r.id, { amount: r.penalty_applied_egp });
    });
    res.json({ success: true, id: req.params.id, action });
  });
  api.get('/api/disputes', access.admin, async (_req, res) => {
    res.json((await db.prepare('SELECT * FROM disputes ORDER BY created_at DESC LIMIT 200').all()).map((d) => ({ id: d.id, sessionId: d.session_id, studentName: d.student_name, instructorName: d.instructor_name, lessonDate: d.lesson_date, disputeReason: d.dispute_reason, disputeReasonAr: d.dispute_reason_ar, gpsProximityDistanceMeters: d.gps_proximity_distance_meters, allowedDistanceMeters: d.allowed_distance_meters, status: d.status, evidenceSummary: d.evidence_summary, evidenceSummaryAr: d.evidence_summary_ar, amountEgp: d.amount_egp })));
  });
  api.post('/api/disputes/:id/resolve', access.admin, async (req, res) => {
    const refund = req.body?.action === 'refund';
    if (!refund && req.body?.action !== 'dismiss') throw badRequest('Choose refund or dismiss.');
    const status = refund ? 'resolved_refunded' : 'resolved_dismissed';
    await withTransaction(async () => {
      const d = await db.prepare("SELECT * FROM disputes WHERE id = ? AND status = 'pending_review' FOR UPDATE").get(req.params.id);
      if (!d) throw conflict('ALREADY_REVIEWED', 'This dispute was already closed.', 'تم إغلاق هذا النزاع بالفعل.');
      await db.prepare('UPDATE disputes SET status = ? WHERE id = ?').run(status, d.id);
      const l = await db.prepare('SELECT * FROM sessions WHERE id = ?').get(d.session_id);
      if (refund && l?.package_pass_id) await createRefund(await passById(l.package_pass_id), l, d.amount_egp, 'Dispute decided for the student', 'قرار النزاع لصالح المتدرب');
      await audit(req.actor!, `dispute.${req.body.action}`, 'dispute', d.id, { amount: d.amount_egp });
    });
    res.json({ success: true, id: req.params.id, status });
  });

  api.get('/api/platform-settings', access.public, async (_req, res) => res.json(await settings()));
  api.put('/api/platform-settings', access.admin, async (req, res) => {
    const { pricingDisplayMode, centerSlaSeconds } = req.body ?? {};
    const set = db.prepare('INSERT INTO platform_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now()');
    if (pricingDisplayMode !== undefined) {
      if (!['package_value', 'center_value'].includes(pricingDisplayMode)) throw badRequest('Unknown pricing mode.');
      await set.run('pricing_display_mode', pricingDisplayMode);
    }
    if (centerSlaSeconds !== undefined) {
      const n = Math.round(Number(centerSlaSeconds));
      if (!(n >= 30 && n <= 86_400)) throw badRequest('The answer time must be between 30 seconds and 24 hours.');
      await set.run('center_sla_seconds', String(n));
    }
    await audit(req.actor!, 'settings.update', 'settings', 'platform', req.body);
    res.json({ success: true, ...(await settings()) });
  });
  api.get('/api/stats', access.admin, async (_req, res) => {
    const r = await db.prepare(`SELECT (SELECT COUNT(*) FROM students WHERE deleted_at IS NULL) AS "activeLearners",
        (SELECT COALESCE(SUM(amount_egp),0) FROM payments WHERE gateway_status IN ('paid','verified_in_escrow')) AS "grossVolumeEgp",
        (SELECT COALESCE(SUM(penalty_applied_egp),0) FROM rejections) AS "totalFinesEgp", (SELECT COALESCE(SUM(student_compensation_egp),0) FROM rejections) AS "totalCompensationsEgp",
        (SELECT COALESCE(SUM(commission_egp),0) FROM sessions WHERE settled_at IS NOT NULL) AS "commissionEgp",
        (SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'cancelled') / NULLIF(COUNT(*), 0), 1) FROM sessions WHERE status NOT IN ('held','expired')) AS rate`).get();
    // Pass rate and rescue time are not measured anywhere, so they are reported as unknown.
    res.json({ ...r, rate: undefined, cancellationRateFleet: `${r.rate ?? 0}%`, moroorPassRate: null, avgRescueMins: null });
  });
  /** Delivery health for operators. Phone numbers are masked and no message text is stored. */
  api.get('/api/admin/delivery', access.admin, async (_req, res) => {
    res.json({
      sms: await db.prepare('SELECT phone_masked AS "phone", purpose, provider, status, error_message AS "error", created_at AS "createdAt" FROM sms_outbound_logs ORDER BY created_at DESC LIMIT 50').all(),
      waiting: (await db.prepare("SELECT COUNT(*) AS n FROM notification_outbox WHERE status = 'pending'").get()).n,
      failed: (await db.prepare("SELECT COUNT(*) AS n FROM notification_outbox WHERE status = 'failed'").get()).n,
    });
  });
}
async function settings() {
  const m = new Map((await db.prepare('SELECT key, value FROM platform_settings').all()).map((r) => [r.key, r.value]));
  return { pricingDisplayMode: m.get('pricing_display_mode') === 'package_value' ? 'package_value' : 'center_value', centerSlaSeconds: Number(m.get('center_sla_seconds')) || 120 };
}
