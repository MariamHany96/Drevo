import { db } from '../db/client.ts';
import { access, type Api } from '../http/router.ts';
import { badRequest, conflict, forbidden, HttpError, notFound } from '../http/errors.ts';
import { audit } from '../http/session.ts';
import {
  assertParty, assertTrainer, cancelByCoach, cancelByStudent, changeLessonStatus, coachById, coachRole, lessonById, mapLesson, mapPass, passById, requestLessons, rescheduleByStudent,
} from '../services/lessons.ts';
import { mapLedger } from '../services/ledger.ts';
import { pushNotification } from '../services/notificationHub.ts';
import { applyBookings, loadBusy, openTimesFor, slotText } from '../services/schedule.ts';
import { formatDateToIsoDay } from '../../src/core/booking/bookingEngine.ts';
import { validateSafeMediaUrl } from '../validation/accountValidation.ts';
import { mapRequestRow, sanitizeRequestForRole } from './centerShared.ts';

export function registerBookingRoutes(api: Api) {
  api.get('/api/package-pass', access.signedIn, async (req, res) => {
    if (req.actor!.type !== 'student') return res.json(null);
    res.json(mapPass(await db.prepare("SELECT * FROM package_passes WHERE student_id = ? AND status IN ('active','completed') ORDER BY (status = 'active') DESC, activated_at DESC LIMIT 1").get(req.actor!.id)));
  });
  api.get('/api/package-passes', access.student, async (req, res) => {
    res.json((await db.prepare("SELECT * FROM package_passes WHERE student_id = ? AND status <> 'pending_payment' ORDER BY created_at DESC").all(req.actor!.id)).map(mapPass));
  });

  /** The caller's own lessons, newest first. */
  api.get('/api/sessions', access.signedIn, async (req, res) => {
    const a = req.actor!;
    const cond = a.type === 'student' ? 'student_id = ?' : a.type === 'instructor' ? 'instructor_id = ?' : a.type === 'center_user' ? 'center_id = ?' : 'TRUE';
    const limit = Math.min(200, Math.max(1, Math.trunc(Number(req.query.limit)) || 100));
    const offset = Math.max(0, Math.trunc(Number(req.query.offset)) || 0);
    const rows = await db.prepare(`SELECT * FROM sessions WHERE ${cond} AND status NOT IN ('held','expired') ORDER BY starts_at DESC NULLS LAST LIMIT ${limit} OFFSET ${offset}`)
      .all(...(a.type === 'admin' ? [] : [a.type === 'center_user' ? a.centerId : a.id]));
    res.json(rows.map(mapLesson));
  });
  api.get('/api/sessions/:id/history', access.signedIn, async (req, res) => {
    const l = await lessonById(req.params.id);
    if (!l) throw notFound();
    assertParty(req.actor!, l);
    res.json(await db.prepare('SELECT from_status AS "from", to_status AS "to", actor_type AS "by", note, created_at AS "at" FROM lesson_events WHERE session_id = ? ORDER BY id').all(l.id));
  });

  api.get('/api/instructors/:id/availability-check', access.public, async (req, res) => {
    const i = await coachById(req.params.id);
    if (!i || i.deleted_at) throw notFound('Instructor not found', 'المدرب غير موجود.');
    const busy = await loadBusy([i.id]);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      instructorId: i.id, workingHours: JSON.parse(i.working_hours_json), availableSlots: applyBookings(i, busy.get(i.id)),
      // Times only: nobody else's name, place or lesson id.
      bookedSessions: (busy.get(i.id) ?? []).map((b, n) => {
        const s = new Date(b.starts), day = formatDateToIsoDay(s);
        return { id: `busy-${n}`, date: day, dayKey: day, timeSlot: slotText(s, new Date(b.ends)), pickupLocation: '', status: 'confirmed' };
      }),
      blockedSlots: [],
    });
  });

  /** The times a student may pick on one day. Screens show exactly this list. */
  api.get('/api/instructors/:id/open-times', access.public, async (req, res) => {
    const i = await coachById(req.params.id);
    if (!i || i.deleted_at || i.status !== 'active') throw notFound('Instructor not found', 'المدرب غير موجود.');
    const day = String(req.query.date ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw badRequest('Choose a valid date.', 'اختر تاريخاً صحيحاً.');
    const asked = Math.trunc(Number(req.query.duration));
    const duration = [30, 45, 60, 90, 120].includes(asked) ? asked : Number(i.session_duration_minutes) || 120;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ date: day, times: await openTimesFor(i, day, duration) });
  });

  api.get('/api/next-slot-requests', access.signedIn, async (req, res) => {
    const a = req.actor!;
    if (a.type === 'student') throw forbidden();
    const cond = a.type === 'instructor' ? 'instructor_id = ?' : a.type === 'center_user' ? 'center_id = ?' : 'TRUE';
    const rows = await db.prepare(`SELECT * FROM sessions WHERE status IN ('requested','reschedule_requested') AND ${cond} ORDER BY starts_at LIMIT 200`).all(...(a.type === 'admin' ? [] : [a.type === 'instructor' ? a.id : a.centerId]));
    res.json(rows.map((s) => ({ ...mapLesson(s), ...(s.status === 'reschedule_requested' ? { date: s.reschedule_new_date, timeSlot: s.reschedule_new_time } : {}) })));
  });

  api.post('/api/bookings/schedule-next', access.student, async (req, res) => {
    const b = req.body ?? {};
    const passId = String(b.packagePassId ?? '') || (await db.prepare("SELECT id FROM package_passes WHERE student_id = ? AND status = 'active' ORDER BY activated_at DESC LIMIT 1").get(req.actor!.id))?.id || '';
    const { lessons, pass } = await requestLessons(req.actor!, passId, [{ sessionNumber: b.sessionNumber, date: b.date, isoDate: b.isoDate, timeSlot: b.timeSlot, pickupLocation: b.pickupLocation, pickupLocationAr: b.pickupLocationAr }]);
    const l = lessons[0];
    res.json({
      success: true, sessionId: l.id, sessionNumber: l.session_number, status: 'requested', scheduledDate: l.date, scheduledTime: l.time_slot, sessions: JSON.parse(pass.sessions_json), packagePass: mapPass(pass),
      messageEn: `Lesson #${l.session_number} is requested for ${l.date} (${l.time_slot}). The coach will confirm it.`, messageAr: `تم طلب الحصة #${l.session_number} يوم ${l.date} (${l.time_slot}). سيؤكدها المدرب.`,
    });
  });

  api.post('/api/bookings/atomic-package', access.student, async (req, res) => {
    const slots = Array.isArray(req.body?.slots) ? req.body.slots : [];
    const { lessons, pass } = await requestLessons(req.actor!, String(req.body?.packagePassId ?? ''), slots.map((s: any) => ({ sessionNumber: s?.sessionNumber, date: s?.date, timeSlot: s?.time, pickupLocation: s?.pickupLocation })));
    const ledger = await db.prepare(`SELECT * FROM escrow_ledger WHERE session_id IN (${lessons.map(() => '?').join(',')})`).all(...lessons.map((l) => l.id));
    res.json({ success: true, bookedSessions: JSON.parse(pass.sessions_json), ledgerEntries: ledger.map(mapLedger), packagePass: mapPass(pass), messageEn: `${lessons.length} lesson(s) requested. The coach will confirm them.`, messageAr: `تم طلب ${lessons.length} حصة. سيؤكدها المدرب.` });
  });

  api.post('/api/bookings/respond-next-slot', access.signedIn, async (req, res) => {
    const { packagePassId, sessionNumber, sessionId, action, reason } = req.body ?? {};
    if (!['confirm', 'decline'].includes(action)) throw badRequest('Choose confirm or decline.', 'اختر تأكيد أو اعتذار.');
    const l = sessionId ? await lessonById(String(sessionId))
      : await db.prepare("SELECT * FROM sessions WHERE package_pass_id = ? AND session_number = ? AND status IN ('requested','reschedule_requested')").get(String(packagePassId ?? ''), Number(sessionNumber) || 0);
    if (!l) throw notFound('This request is no longer waiting.', 'هذا الطلب لم يعد بانتظار الرد.');
    const r = await changeLessonStatus(req.actor!, l.id, action === 'confirm' ? 'confirmed' : 'cancelled', { reason: typeof reason === 'string' ? reason : undefined });
    res.json({ success: true, status: action === 'confirm' ? 'confirmed' : 'pending_booking', sessions: r.pass ? JSON.parse(r.pass.sessions_json) : [], messageEn: action === 'confirm' ? 'Lesson confirmed.' : 'Request declined. The student has been told.', messageAr: action === 'confirm' ? 'تم تأكيد الحصة.' : 'تم الاعتذار وإبلاغ المتدرب.' });
  });

  api.post('/api/sessions/:id/student-cancel', access.student, async (req, res) => {
    const { policy, pass } = await cancelByStudent(req.actor!, req.params.id, String(req.body?.reason || 'Cancelled by student'));
    res.json({ success: true, policy, creditRestored: policy.cancelCreditRestored, refundRequestedEgp: policy.cancelWalletRefundEgp, walletRefundEgp: policy.cancelWalletRefundEgp, coachCompensationEgp: policy.coachCompensationEgp, packagePass: mapPass(pass) });
  });
  api.post('/api/sessions/:id/student-reschedule', access.student, async (req, res) => {
    const { policy, pass, time } = await rescheduleByStudent(req.actor!, req.params.id, req.body?.newDate, req.body?.newTime, req.body?.isoDate);
    res.json({ success: true, policy, scheduledDate: time.date, scheduledTime: time.timeSlot, packagePass: mapPass(pass) });
  });
  api.post('/api/sessions/:id/update-status', access.signedIn, async (req, res) => {
    const r = await changeLessonStatus(req.actor!, req.params.id, String(req.body?.status ?? ''), { notes: typeof req.body?.coachNotes === 'string' ? req.body.coachNotes : undefined, skillScores: req.body?.skillScores });
    res.json({ success: true, id: req.params.id, status: r.lesson.status, session: mapLesson(r.lesson) });
  });
  api.post('/api/sessions/cancel-reject', access.signedIn, async (req, res) => {
    const r = req.body?.record ?? req.body ?? {};
    const media = validateSafeMediaUrl(r.proofDocumentUrl, '');
    if (!media.valid) throw badRequest(media.errorEn!, media.errorAr);
    const out = await cancelByCoach(req.actor!, String(r.sessionId ?? ''), String(r.reasonCategory ?? ''), String(r.reasonDescription ?? ''), media.value || null);
    res.json({ success: true, rejectionId: out.recordId, penaltyAppliedEgp: out.penaltyAppliedEgp, studentCompensationEgp: out.studentCompensationEgp });
  });

  /** The centre records a finished lesson. Same rules as the coach: one real lesson, near its end time. */
  api.post('/api/center-requests/:id/complete-session', access.signedIn, async (req, res) => {
    const r = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(req.params.id);
    if (!r) throw notFound('Booking request not found', 'طلب الحجز غير موجود.');
    const l = await db.prepare("SELECT * FROM sessions WHERE request_id = ? AND status IN ('confirmed','in_progress') ORDER BY starts_at LIMIT 1").get(r.id);
    if (!l) throw conflict('NO_LESSON', 'There is no confirmed lesson to complete.', 'لا توجد حصة مؤكدة لإتمامها.');
    assertTrainer(req.actor!, l);
    await changeLessonStatus(req.actor!, l.id, 'completed', { notes: typeof req.body?.notes === 'string' ? req.body.notes : undefined, skillScores: req.body?.skillScores });
    res.json({ success: true, request: await mapRequestRow(await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(r.id)) });
  });

  /** The student picks one of the offered coaches and times. Nothing is booked until checkout. */
  api.post('/api/center-requests/:id/select-driver', access.student, async (req, res) => {
    const r = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(req.params.id);
    if (!r || r.student_id !== req.actor!.id) throw notFound('Booking request not found', 'طلب الحجز غير موجود.');
    if (r.status !== 'driver_proposed') throw conflict('REQUEST_NOT_READY', 'This request is not waiting for your choice.', 'هذا الطلب ليس بانتظار اختيارك.');
    const { driverId, slotId, date, timeSlot } = req.body ?? {};
    const d = (JSON.parse(r.proposed_drivers_json) as any[]).find((x) => x.driverId === driverId);
    const slot = d?.confirmedSlots?.find((s: any) => (slotId && s.slotId === slotId) || (s.date === date && s.timeSlot === timeSlot));
    if (!slot) throw conflict('SLOT_NOT_OFFERED', 'Choose one of the offered coaches and times.', 'اختر أحد المدربين والمواعيد المعروضة.');
    res.json({
      success: true, requiresPayment: true, messageEn: 'Pay to confirm this lesson.', messageAr: 'ادفع لتأكيد هذه الحصة.',
      checkout: { requestId: r.id, driverId, driverName: d.driverName, slotId: slot.slotId, date: slot.date, timeSlot: slot.timeSlot, amountEgp: r.amount_egp, packageId: r.package_id, packageTitle: r.package_title, packageTitleAr: r.package_title_ar },
      request: sanitizeRequestForRole(await mapRequestRow(r), 'student'),
    });
  });

  /** Cancels a request before payment. Paid lessons are cancelled one by one, under the lesson rules. */
  api.post('/api/center-requests/:id/status', access.signedIn, async (req, res) => {
    const a = req.actor!;
    const r = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(req.params.id);
    if (!r) throw notFound('Booking request not found', 'طلب الحجز غير موجود.');
    const mine = a.type === 'admin' || (a.type === 'student' && r.student_id === a.id) || (a.type === 'center_user' && r.center_id === a.centerId);
    if (!mine) throw forbidden();
    const { status, reason } = req.body ?? {};
    if (status === 'completed') {
      if (r.status !== 'completed') throw new HttpError(409, 'LESSONS_REMAINING', `Only ${r.completed_sessions} of ${r.total_sessions} lessons are completed.`, `اكتملت ${r.completed_sessions} من ${r.total_sessions} حصة فقط.`, { completedSessions: r.completed_sessions, totalSessions: r.total_sessions });
    } else if (status === 'cancelled') {
      const done = await db.prepare("UPDATE center_booking_requests SET status = 'cancelled', rejection_reason = ?, cancelled_by = ?, updated_at = now() WHERE (id = ? OR (broadcast_group_id IS NOT NULL AND broadcast_group_id = ? AND ? = 'student')) AND status IN ('pending','accepted','awaiting_driver_selection','driver_proposed')")
        .run(String(reason ?? '').slice(0, 500) || null, a.type, r.id, r.broadcast_group_id, a.type);
      if (!done.changes) throw conflict('PAID_BOOKING', 'This booking is paid. Cancel its lessons one by one instead.', 'هذا الحجز مدفوع. ألغِ حصصه واحدة تلو الأخرى.');
      if (r.center_id && a.type === 'student') await pushNotification({ recipientRole: 'center_manager', recipientId: r.center_id, requestId: r.id, eventType: 'booking_cancelled', titleEn: `Request cancelled: ${r.student_name}`, titleAr: `إلغاء الطلب: ${r.student_name}`, messageEn: String(reason ?? 'Cancelled by the student.').slice(0, 200), messageAr: String(reason ?? 'ألغى المتدرب الطلب.').slice(0, 200) });
      if (a.type === 'center_user') await pushNotification({ recipientRole: 'student', recipientId: r.student_id, requestId: r.id, eventType: 'request_rejected', titleEn: 'Your request was cancelled', titleAr: 'تم إلغاء طلبك', messageEn: 'The training partner cannot take it. You can send a new request.', messageAr: 'شريك التدريب غير متاح. يمكنك إرسال طلب جديد.' });
      if (a.type === 'admin') await audit(a, 'request.cancel', 'request', r.id);
    } else throw badRequest('Unknown status.', 'حالة غير معروفة.');
    res.json({ success: true, request: sanitizeRequestForRole(await mapRequestRow(await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(r.id)), a.type) });
  });

  api.get('/api/ledger', access.signedIn, async (req, res) => {
    const a = req.actor!;
    if (a.type === 'center_user') throw forbidden();
    const cond = a.type === 'student' ? 'student_id = ?' : a.type === 'instructor' ? 'instructor_id = ?' : 'TRUE';
    res.json((await db.prepare(`SELECT * FROM escrow_ledger WHERE ${cond} ORDER BY timestamp DESC LIMIT 300`).all(...(a.type === 'admin' ? [] : [a.id]))).map(mapLedger));
  });
  api.get('/api/ledger/:passId', access.signedIn, async (req, res) => {
    const a = req.actor!, p = await passById(req.params.passId);
    if (!p) return res.json([]);
    if (!(a.type === 'admin' || p.student_id === a.id || p.instructor_id === a.id)) throw forbidden();
    res.json((await db.prepare('SELECT * FROM escrow_ledger WHERE package_pass_id = ? ORDER BY timestamp DESC').all(p.id)).map(mapLedger));
  });

  /** Location is shared only by the student, only for their own lesson, and only around lesson time. */
  api.post('/api/sessions/:id/live-location', access.student, async (req, res) => {
    const l = await lessonById(req.params.id);
    if (!l || l.student_id !== req.actor!.id) throw notFound('Lesson not found.', 'الحصة غير موجودة.');
    const on = req.body?.sharingEnabled !== false;
    if (!on) {
      await db.prepare('UPDATE sessions SET live_location_sharing = 0, student_lat = NULL, student_lng = NULL WHERE id = ?').run(l.id);
      return res.json({ success: true, sessionId: l.id, sharingEnabled: false });
    }
    const lat = Number(req.body?.lat), lng = Number(req.body?.lng);
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) throw badRequest('A valid location is required.', 'يلزم موقع صحيح.');
    if (!['confirmed', 'in_progress', 'reschedule_requested'].includes(l.status) || Date.parse(l.starts_at) - Date.now() > 3 * 3_600_000 || Date.now() > Date.parse(l.ends_at) + 3_600_000) {
      throw conflict('NOT_LESSON_TIME', 'You can share your location from 3 hours before the lesson until it ends.', 'يمكنك مشاركة موقعك من ٣ ساعات قبل الحصة وحتى انتهائها.');
    }
    await db.prepare('UPDATE sessions SET student_lat = ?, student_lng = ?, student_location_updated_at = now(), live_location_sharing = 1 WHERE id = ?').run(lat, lng, l.id);
    if (!l.live_location_sharing) await pushNotification({ recipientRole: coachRole(l), recipientId: l.instructor_id, requestId: l.request_id ?? undefined, bookingId: l.id, eventType: 'live_location_shared', titleEn: `${l.student_name} shared a live location`, titleAr: `شارك ${l.student_name} موقعه المباشر`, messageEn: 'Open the lesson to see the pickup point.', messageAr: 'افتح الحصة لرؤية نقطة الالتقاء.' });
    res.json({ success: true, sessionId: l.id, lat, lng, sharingEnabled: true, updatedAt: new Date().toISOString(), mapUrl: `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=16/${lat.toFixed(6)}/${lng.toFixed(6)}` });
  });
}
