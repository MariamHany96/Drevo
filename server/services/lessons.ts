import { INITIAL_SKILLS } from '../../src/core/data/seedCatalog.ts';
import crypto from 'node:crypto';
import { db, isOverlapViolation, isUniqueViolation, lock, withTransaction } from '../db/client.ts';
import { env } from '../config/env.ts';
import { badRequest, conflict, forbidden, notFound } from '../http/errors.ts';
import type { Actor } from '../http/session.ts';
import { REJECTION_REASONS_POLICY } from '../../src/core/booking/rejectionPolicy.ts';
import { evaluateLessonChangePolicy } from '../../src/core/booking/cancellationPolicy.ts';
import { formatDateToIsoDay } from '../../src/core/booking/bookingEngine.ts';
import { sessionDurationToHours } from '../../src/core/booking/sessionDuration.ts';
import { addLedgerEntry } from './ledger.ts';
import { pushNotification } from './notificationHub.ts';
import { assertSlotFree, assertStudentFree, slotText, slotTaken, type LessonTime } from './schedule.ts';

export const passById = (id: string) => db.prepare('SELECT * FROM package_passes WHERE id = ?').get(id);
export const lessonById = (id: string) => db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
export const coachById = (id: string) => db.prepare('SELECT * FROM instructors WHERE id = ?').get(id);
export const coachRole = (row: any) => (row.provider_type === 'training_center' || row.provider_type === 'center_driver' ? 'center_driver' : 'independent_driver') as 'center_driver' | 'independent_driver';

/** Order matters: always the coach first, then the student, so two bookings can never wait on each other. */
export async function lockPeople(instructorId: string, studentId: string) {
  await lock(`coach:${instructorId}`);
  await lock(`student:${studentId}`);
}

/** Each lesson's part of the package price. The last lesson takes the rounding difference, so the parts always add up. */
export function lessonMoney(pass: any, sessionNumber: number) {
  const share = Math.floor(pass.total_paid_egp / pass.total_sessions);
  const gross = sessionNumber === pass.total_sessions ? pass.total_paid_egp - share * (pass.total_sessions - 1) : share;
  const commission = Math.round(gross * pass.commission_fraction);
  return { gross, commission, earnings: gross - commission };
}

export async function logLessonEvent(sessionId: string, from: string | null, to: string, actor: Actor | null, note = '') {
  await db
    .prepare('INSERT INTO lesson_events (session_id, from_status, to_status, actor_type, actor_id, note) VALUES (?, ?, ?, ?, ?, ?)')
    .run(sessionId, from, to, actor?.type ?? 'system', actor?.id ?? null, note.slice(0, 500));
}

/** Turns the database's own overlap refusal into a clear answer. */
export async function guardSlot<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (err) {
    if (isOverlapViolation(err)) throw slotTaken();
    if (isUniqueViolation(err)) throw conflict('ALREADY_DONE', 'This was already done. Refresh to see the latest state.', 'تم تنفيذ هذا الإجراء بالفعل. حدّث الصفحة لرؤية آخر حالة.');
    throw err;
  }
}

export interface Pickup { en: string; ar: string; lat: number | null; lng: number | null; point?: any }

export async function insertLesson(p: {
  pass: any; student: any; instructor: any; sessionNumber: number; time: LessonTime; status: 'held' | 'requested' | 'confirmed';
  holdExpiresAt?: string | null; pickup: Pickup; requestId?: string | null; actor: Actor | null;
}): Promise<string> {
  const id = `les-${crypto.randomUUID()}`;
  const money = lessonMoney(p.pass, p.sessionNumber);
  const center = p.instructor.provider_type === 'center_driver' && p.instructor.center_id
    ? await db.prepare('SELECT id, name FROM training_centers WHERE id = ?').get(p.instructor.center_id)
    : null;
  await db
    .prepare(`INSERT INTO sessions (id, package_pass_id, session_number, request_id, student_id, student_name, student_phone, instructor_id, instructor_name,
        instructor_avatar, date, time_slot, starts_at, ends_at, duration_minutes, status, hold_expires_at, pickup_location, pickup_location_ar, pickup_lat, pickup_lng,
        selected_point_json, transmission, gross_egp, commission_egp, earnings_egp, provider_type, center_id, center_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, p.pass.id, p.sessionNumber, p.requestId ?? null, p.student.id, p.student.name, p.student.phone, p.instructor.id, p.instructor.name,
      p.instructor.avatar ?? '', p.time.date, p.time.timeSlot, p.time.startsAt, p.time.endsAt, p.pass.session_duration_minutes, p.status, p.holdExpiresAt ?? null,
      p.pickup.en, p.pickup.ar, p.pickup.lat, p.pickup.lng, JSON.stringify(p.pickup.point ?? {}),
      p.instructor.transmission === 'manual' ? 'manual' : 'automatic', money.gross, money.commission, money.earnings,
      center ? 'training_center' : 'independent', center?.id ?? null, center?.name ?? null);
  await logLessonEvent(id, null, p.status, p.actor);
  return id;
}

const FOCUS = [
  ['Cockpit orientation, mirror alignment & initial pedal touch', 'ضبط وضعية القيادة والمرايا والتعرف على استجابة الدواسات'],
];
export function emptyCredits(count: number, durationMinutes: number, pickup: string) {
  return Array.from({ length: count }, (_, i) => ({
    sessionNumber: i + 1,
    durationHours: sessionDurationToHours(durationMinutes),
    status: 'pending_booking',
    pickupLocation: pickup,
    transitBufferMins: 30,
    targetFocus: FOCUS[i]?.[0] ?? `Module ${i + 1}: Progressing road mastery & maneuvers`,
    targetFocusAr: FOCUS[i]?.[1] ?? `المستوى ${i + 1}: تدريبات الطريق والمناورات المتقدمة`,
  }));
}

/** Rebuilds a package's credit list and counters from its lessons, which are the only source of truth. */
export async function syncPass(passId: string): Promise<any> {
  const pass = await passById(passId);
  if (!pass) return null;
  const rows = await db
    .prepare(`SELECT s.*, r.rating FROM sessions s LEFT JOIN instructor_ratings r ON r.session_id = s.id
      WHERE s.package_pass_id = ? AND (s.status NOT IN ('cancelled','expired') OR s.credit_forfeited = 1)`)
    .all(passId);
  const byNumber = new Map(rows.map((r) => [Number(r.session_number), r]));
  const credits = (JSON.parse(pass.sessions_json) as any[]).map((c) => {
    const base = { sessionNumber: c.sessionNumber, durationHours: c.durationHours, pickupLocation: c.pickupLocation, transitBufferMins: c.transitBufferMins, targetFocus: c.targetFocus, targetFocusAr: c.targetFocusAr };
    const r = byNumber.get(Number(c.sessionNumber));
    if (!r) return { ...base, status: 'pending_booking' };
    const moving = r.status === 'reschedule_requested';
    const status = moving || r.status === 'held' ? 'requested' : r.status === 'no_show' ? 'cancelled' : r.status;
    return {
      ...base, sessionId: r.id, status, pickupLocation: r.pickup_location,
      scheduledDate: moving ? r.reschedule_new_date : r.date, scheduledTime: moving ? r.reschedule_new_time : r.time_slot,
      startsAt: moving ? r.reschedule_starts_at : r.starts_at,
      instructorNotes: r.instructor_notes ?? undefined, feedbackScore: r.rating ?? undefined, ratingSubmitted: Boolean(r.rating),
    };
  });
  const completed = rows.filter((r) => r.status === 'completed').length;
  const used = rows.filter((r) => r.status === 'no_show' || r.credit_forfeited === 1).length;
  const remaining = Math.max(0, pass.total_sessions - completed - used);
  const next = credits.findIndex((c) => !['completed', 'cancelled'].includes(c.status));
  const status = pass.status === 'active' && remaining === 0 ? 'completed' : pass.status;
  await db
    .prepare('UPDATE package_passes SET sessions_json = ?, completed_sessions = ?, remaining_sessions = ?, active_session_index = ?, status = ? WHERE id = ?')
    .run(JSON.stringify(credits), completed, remaining, next < 0 ? pass.total_sessions - 1 : next, status, passId);
  if (pass.request_id) {
    await db
      .prepare(`UPDATE center_booking_requests SET completed_sessions = LEAST(total_sessions, ?),
          status = CASE WHEN ? = 'completed' AND status = 'confirmed' THEN 'completed' ELSE status END, updated_at = now() WHERE id = ?`)
      .run(completed, status, pass.request_id);
  }
  return passById(passId);
}

export function mapPass(row: any) {
  if (!row) return null;
  return {
    id: row.id, status: row.status, requestId: row.request_id ?? undefined, packageId: row.package_id, packageTitle: row.package_title, packageTitleAr: row.package_title_ar,
    instructorId: row.instructor_id, instructorName: row.instructor_name, instructorNameAr: row.instructor_name_ar, instructorAvatar: row.instructor_avatar,
    instructorPhone: row.instructor_phone, totalHours: row.total_hours, totalSessions: row.total_sessions, completedSessions: row.completed_sessions,
    remainingSessions: row.remaining_sessions, totalPaidEgp: row.total_paid_egp, bookingStrategy: row.booking_strategy, activeSessionIndex: row.active_session_index,
    sessionDurationMinutes: row.session_duration_minutes, sessions: JSON.parse(row.sessions_json || '[]'), createdAt: row.created_at,
  };
}

export function mapLesson(s: any) {
  return {
    id: s.id, sessionId: s.id, packagePassId: s.package_pass_id ?? undefined, requestId: s.request_id ?? undefined,
    sessionNumber: s.session_number ?? undefined, studentId: s.student_id, studentName: s.student_name, studentPhone: s.student_phone,
    instructorId: s.instructor_id, instructorName: s.instructor_name, instructorAvatar: s.instructor_avatar,
    date: s.date, timeSlot: s.time_slot, startsAt: s.starts_at, endsAt: s.ends_at, durationMinutes: s.duration_minutes, status: s.status,
    rescheduleNewDate: s.reschedule_new_date ?? undefined, rescheduleNewTime: s.reschedule_new_time ?? undefined,
    pickupLocation: s.pickup_location, pickupLocationAr: s.pickup_location_ar,
    pickupCoordinates: s.pickup_lat !== null && s.pickup_lng !== null ? { lat: s.pickup_lat, lng: s.pickup_lng } : undefined,
    selectedPoint: s.selected_point_json && s.selected_point_json !== '{}' ? JSON.parse(s.selected_point_json) : undefined,
    transmission: s.transmission, earningsEgp: s.earnings_egp, grossEgp: s.gross_egp, providerType: s.provider_type,
    centerId: s.center_id ?? undefined, centerName: s.center_name ?? undefined,
    studentLat: s.live_location_sharing ? s.student_lat ?? undefined : undefined, studentLng: s.live_location_sharing ? s.student_lng ?? undefined : undefined,
    studentLocationUpdatedAt: s.student_location_updated_at ?? undefined, liveLocationSharing: Boolean(s.live_location_sharing), skillScores: JSON.parse(s.skill_scores_json || '{}'), createdAt: s.created_at,
  };
}

/** Who may act on a lesson as the training side: its coach, its centre, or an administrator. */
export function assertTrainer(actor: Actor, lesson: any) {
  const ok = actor.type === 'admin' || (actor.type === 'instructor' && lesson.instructor_id === actor.id) || (actor.type === 'center_user' && lesson.center_id && lesson.center_id === actor.centerId);
  if (!ok) throw forbidden();
}
export function assertParty(actor: Actor, lesson: any) {
  if (actor.type === 'student' && lesson.student_id === actor.id) return;
  assertTrainer(actor, lesson);
}

const tellCoach = (lesson: any, eventType: string, t: [string, string, string, string]) =>
  pushNotification({ recipientRole: coachRole(lesson), recipientId: lesson.instructor_id, requestId: lesson.request_id ?? lesson.package_pass_id ?? undefined, bookingId: lesson.id, eventType, titleEn: t[0], titleAr: t[1], messageEn: t[2], messageAr: t[3] });
const tellCenter = async (lesson: any, eventType: string, t: [string, string, string, string]) => {
  if (lesson.center_id) await pushNotification({ recipientRole: 'center_manager', recipientId: lesson.center_id, requestId: lesson.request_id ?? undefined, bookingId: lesson.id, eventType, titleEn: t[0], titleAr: t[1], messageEn: t[2], messageAr: t[3] });
};
export const tellStudent = (lesson: any, eventType: string, t: [string, string, string, string]) =>
  pushNotification({ recipientRole: 'student', recipientId: lesson.student_id, requestId: lesson.request_id ?? lesson.package_pass_id ?? undefined, bookingId: lesson.id, eventType, titleEn: t[0], titleAr: t[1], messageEn: t[2], messageAr: t[3] });

/** How long the coach has to answer: up to 24 hours, but never past one hour before the lesson. */
const answerBy = (startsAt: string) => new Date(Math.max(Date.now() + 10 * 60_000, Math.min(Date.now() + 86_400_000, Date.parse(startsAt) - 3_600_000))).toISOString();

export interface SlotRequest { sessionNumber?: number; date: unknown; isoDate?: unknown; timeSlot: unknown; pickupLocation?: string; pickupLocationAr?: string }

/** Books one or more remaining lessons of a paid package. Either every lesson is saved or none is. */
export async function requestLessons(actor: Actor, passId: string, slots: SlotRequest[]) {
  if (!slots.length || slots.length > 30) throw badRequest('Choose at least one lesson time.', 'اختر موعداً واحداً على الأقل.');
  return guardSlot(() =>
    withTransaction(async () => {
      const found = await passById(passId);
      if (!found || found.student_id !== actor.id) throw notFound('Active package not found.', 'لم يتم العثور على باقة تدريبية نشطة.');
      await lockPeople(found.instructor_id, found.student_id);
      const pass = await passById(passId);
      if (pass.status !== 'active') throw conflict('PACKAGE_NOT_ACTIVE', 'This package is not active.', 'هذه الباقة غير نشطة.');
      const instructor = await coachById(pass.instructor_id);
      if (!instructor || instructor.status !== 'active' || !instructor.verified) throw conflict('COACH_INACTIVE', 'This coach is not available now. Please contact support.', 'هذا المدرب غير متاح حالياً. يرجى التواصل مع الدعم.');
      const credits = JSON.parse(pass.sessions_json) as any[];
      const lessons: any[] = [];
      for (const slot of slots) {
        const credit = slot.sessionNumber ? credits.find((c) => c.sessionNumber === Number(slot.sessionNumber)) : credits.find((c) => c.status === 'pending_booking');
        if (!credit || credit.status !== 'pending_booking') throw conflict('NO_CREDIT', 'This lesson is already booked or used.', 'هذه الحصة محجوزة أو مستخدمة بالفعل.');
        credit.status = 'requested';
        const en = String(slot.pickupLocation || credit.pickupLocation || instructor.location_area).slice(0, 220);
        const time = await assertSlotFree({ instructor, date: slot.date, isoDate: slot.isoDate, timeSlot: slot.timeSlot, durationMinutes: pass.session_duration_minutes, pickupLocation: en });
        await assertStudentFree(pass.student_id, time);
        const id = await insertLesson({
          pass, student: actor.student, instructor, sessionNumber: credit.sessionNumber, time, status: 'requested', holdExpiresAt: answerBy(time.startsAt),
          pickup: { en, ar: String(slot.pickupLocationAr || en).slice(0, 220), lat: null, lng: null }, requestId: pass.request_id, actor,
        });
        const lesson = await lessonById(id);
        await addLedgerEntry({ pass, type: 'SESSION_RESERVED', amountEgp: lesson.gross_egp, status: 'held_in_escrow', studentName: actor.name, sessionId: id, sessionNumber: credit.sessionNumber,
          en: `Lesson ${credit.sessionNumber} requested for ${time.date} (${time.timeSlot}).`, ar: `طلب الحصة ${credit.sessionNumber} يوم ${time.date} (${time.timeSlot}).` });
        const t: [string, string, string, string] = [
          `Lesson #${credit.sessionNumber} request from ${actor.name}`, `طلب موعد الحصة #${credit.sessionNumber} من ${actor.name}`,
          `${time.date} (${time.timeSlot}) in ${en}. Please confirm or decline.`, `${time.date} (${time.timeSlot}) في ${en}. يرجى التأكيد أو الاعتذار.`];
        await tellCoach(lesson, 'next_session_requested', t);
        await tellCenter(lesson, 'next_session_requested', t);
        lessons.push(lesson);
      }
      return { lessons, pass: await syncPass(passId) };
    }),
  );
}

/** Lesson status rules. Anything not listed here is refused. */
const TRANSITIONS: Record<string, string[]> = {
  requested: ['confirmed', 'cancelled'],
  reschedule_requested: ['confirmed', 'cancelled'],
  confirmed: ['in_progress', 'completed', 'no_show'],
  in_progress: ['completed'],
};

export async function settleLesson(lesson: any, pass: any, actor: Actor | null, amounts: { gross: number; commission: number; earnings: number }, en: string, ar: string) {
  await db.prepare('UPDATE sessions SET settled_at = now(), gross_egp = ?, commission_egp = ?, earnings_egp = ? WHERE id = ? AND settled_at IS NULL')
    .run(amounts.gross, amounts.commission, amounts.earnings, lesson.id);
  await addLedgerEntry({ pass, type: 'SESSION_SETTLED', amountEgp: amounts.gross, status: 'settled', studentName: lesson.student_name, sessionId: lesson.id, sessionNumber: lesson.session_number, en, ar });
}

/** Coach-side action on a lesson: answer a request, start, finish, or record that the student did not come. */
const SKILL_IDS = new Set(INITIAL_SKILLS.map((s) => s.id));
/** Keeps whole marks from 1 to 5 for known skills and drops everything else. */
export function cleanSkillScores(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([id, n]) => SKILL_IDS.has(id) && Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 5)) as Record<string, number>;
}

export async function changeLessonStatus(actor: Actor, lessonId: string, to: string, opts: { notes?: string; reason?: string; skillScores?: unknown } = {}) {
  return guardSlot(() =>
    withTransaction(async () => {
      const seen = await lessonById(lessonId);
      if (!seen) throw notFound('Lesson not found.', 'الحصة غير موجودة.');
      assertTrainer(actor, seen);
      await lockPeople(seen.instructor_id, seen.student_id);
      const l = await lessonById(lessonId);
      if (l.status === to) return { lesson: l, pass: l.package_pass_id ? await passById(l.package_pass_id) : null, unchanged: true };
      if (!TRANSITIONS[l.status]?.includes(to)) {
        throw conflict('STATUS_NOT_ALLOWED', `A lesson that is ${l.status.replace(/_/g, ' ')} cannot become ${String(to).replace(/_/g, ' ')}.`, 'لا يمكن تغيير حالة الحصة بهذا الشكل.');
      }
      const now = Date.now();
      const start = Date.parse(l.starts_at), end = Date.parse(l.ends_at);
      if (to === 'in_progress' && now < start - 30 * 60_000) throw conflict('TOO_EARLY', 'A lesson can start up to 30 minutes early.', 'يمكن بدء الحصة قبل موعدها بـ ٣٠ دقيقة كحد أقصى.');
      if (to === 'completed' && now < end - 30 * 60_000) throw conflict('TOO_EARLY', 'A lesson can be completed only near its end time.', 'يمكن إنهاء الحصة فقط قرب موعد انتهائها.');
      if (to === 'no_show' && now < start + 15 * 60_000) throw conflict('TOO_EARLY', 'Wait 15 minutes after the start before recording a no-show.', 'انتظر ١٥ دقيقة بعد موعد البدء قبل تسجيل الغياب.');
      const pass = l.package_pass_id ? await passById(l.package_pass_id) : null;
      const day = `${l.date} (${l.time_slot})`;

      if (l.status === 'reschedule_requested') {
        if (to === 'confirmed') {
          const instructor = await coachById(l.instructor_id);
          const time = await assertSlotFree({ instructor, date: l.reschedule_new_date, timeSlot: l.reschedule_new_time, durationMinutes: l.duration_minutes, pickupLocation: l.pickup_location, excludeSessionId: l.id });
          await assertStudentFree(l.student_id, time, l.id);
          await db.prepare("UPDATE sessions SET status = 'confirmed', date = ?, time_slot = ?, starts_at = ?, ends_at = ?, reschedule_status = 'accepted', reminder_24h_at = NULL, reminder_2h_at = NULL, updated_at = now() WHERE id = ?")
            .run(time.date, time.timeSlot, time.startsAt, time.endsAt, l.id);
          await tellStudent(l, 'next_session_confirmed', ['New lesson time confirmed', 'تم تأكيد الموعد الجديد', `${time.date} (${time.timeSlot}).`, `${time.date} (${time.timeSlot}).`]);
        } else {
          await db.prepare("UPDATE sessions SET status = 'confirmed', reschedule_status = 'declined', updated_at = now() WHERE id = ?").run(l.id);
          await tellStudent(l, 'next_session_declined', ['Your original lesson time stays', 'يبقى موعد حصتك الأصلي', `The coach cannot take the new time. Your lesson is still ${day}.`, `المدرب غير متاح في الموعد الجديد. حصتك ما زالت ${day}.`]);
        }
      } else {
        if (to === 'completed') {
          const marks = cleanSkillScores(opts.skillScores);
          if (Object.keys(marks).length) await db.prepare('UPDATE sessions SET skill_scores_json = ? WHERE id = ?').run(JSON.stringify(marks), l.id);
        }
        await db.prepare('UPDATE sessions SET status = ?, instructor_notes = COALESCE(?, instructor_notes), cancellation_reason = COALESCE(?, cancellation_reason), hold_expires_at = NULL, updated_at = now() WHERE id = ?')
          .run(to, opts.notes?.slice(0, 1000) ?? null, to === 'cancelled' ? (opts.reason ?? 'Declined by coach').slice(0, 500) : null, l.id);
        if (to === 'confirmed') {
          if (pass) await addLedgerEntry({ pass, type: 'SESSION_CONFIRMED', amountEgp: l.gross_egp, status: 'held_in_escrow', studentName: l.student_name, sessionId: l.id, sessionNumber: l.session_number, en: `Lesson ${l.session_number} confirmed for ${day}.`, ar: `تأكيد الحصة ${l.session_number} يوم ${day}.` });
          await tellStudent(l, 'next_session_confirmed', [`Lesson confirmed by ${l.instructor_name}`, `أكد الكابتن ${l.instructor_name} الحصة`, day, day]);
        } else if (to === 'cancelled') {
          await tellStudent(l, 'next_session_declined', ['Please choose another lesson time', 'يرجى اختيار موعد آخر للحصة', opts.reason?.slice(0, 200) || `The coach cannot take ${day}. Your lesson credit is unchanged.`, opts.reason?.slice(0, 200) || `المدرب غير متاح ${day}. رصيد الحصة لم يتغير.`]);
        } else if (to === 'in_progress') {
          await tellStudent(l, 'lesson_started', [`Lesson started with ${l.instructor_name}`, `بدأت حصتك مع الكابتن ${l.instructor_name}`, day, day]);
        } else if (to === 'completed' || to === 'no_show') {
          if (pass) {
            const what = to === 'completed' ? ['completed', 'اكتملت'] : ['recorded as a student no-show', 'سُجلت كغياب للمتدرب'];
            await settleLesson(l, pass, actor, { gross: l.gross_egp, commission: l.commission_egp, earnings: l.earnings_egp },
              `Lesson ${l.session_number} ${what[0]}: ${l.earnings_egp} EGP to the coach, ${l.commission_egp} EGP platform fee.`, `الحصة ${l.session_number} ${what[1]}: ${l.earnings_egp} ج.م للمدرب و${l.commission_egp} ج.م رسوم المنصة.`);
          }
          if (to === 'completed') await db.prepare('UPDATE instructors SET completed_lessons = completed_lessons + 1 WHERE id = ?').run(l.instructor_id);
          await tellStudent(l, 'booking_completed', to === 'completed'
            ? [`Lesson completed with ${l.instructor_name}`, `اكتملت الحصة مع الكابتن ${l.instructor_name}`, 'Rate your lesson in the app.', 'قيّم حصتك من التطبيق.']
            : ['Lesson recorded as missed', 'تم تسجيل غيابك عن الحصة', `${day}. If this is wrong, report a problem in the app.`, `${day}. إذا كان ذلك خطأ، أرسل بلاغاً من التطبيق.`]);
        }
      }
      await logLessonEvent(l.id, l.status, to, actor, opts.reason ?? opts.notes ?? '');
      return { lesson: await lessonById(l.id), pass: l.package_pass_id ? await syncPass(l.package_pass_id) : null };
    }),
  );
}

export function policyFor(l: any) {
  const s = new Date(l.starts_at);
  return evaluateLessonChangePolicy({ date: formatDateToIsoDay(s), timeSlot: slotText(s, new Date(l.ends_at)), status: l.status, perLessonEgp: l.gross_egp });
}

async function ownLesson(actor: Actor, id: string) {
  const seen = await lessonById(id);
  if (!seen || seen.student_id !== actor.id) throw notFound('Lesson not found.', 'الحصة غير موجودة.');
  await lockPeople(seen.instructor_id, seen.student_id);
  const l = await lessonById(id);
  if (!['requested', 'confirmed', 'reschedule_requested'].includes(l.status)) throw conflict('STATUS_NOT_ALLOWED', 'This lesson can no longer be changed.', 'لم يعد من الممكن تعديل هذه الحصة.');
  return l;
}

/** Student cancellation. The notice period comes from the saved lesson time and the server clock. */
export async function cancelByStudent(actor: Actor, id: string, reason: string) {
  return withTransaction(async () => {
    const l = await ownLesson(actor, id);
    const policy = policyFor(l);
    if (!policy.canCancel) throw conflict('CANCELLATION_LOCKED', policy.cancelDescEn, policy.cancelDescAr, { policy });
    const pass = await passById(l.package_pass_id);
    const late = !policy.cancelCreditRestored;
    await db.prepare("UPDATE sessions SET status = 'cancelled', cancellation_reason = ?, credit_forfeited = ?, hold_expires_at = NULL, updated_at = now() WHERE id = ?").run(reason.slice(0, 500), late ? 1 : 0, id);
    if (late && pass) {
      const refund = policy.cancelWalletRefundEgp, comp = l.gross_egp - refund;
      if (comp > 0) await settleLesson(l, pass, actor, { gross: comp, commission: 0, earnings: comp }, `Late cancellation: ${comp} EGP compensation to the coach.`, `إلغاء متأخر: ${comp} ج.م تعويض للمدرب.`);
      if (refund > 0) await createRefund(pass, l, refund, 'Late cancellation (50%)', 'استرداد إلغاء متأخر (٥٠٪)');
    }
    await logLessonEvent(id, l.status, 'cancelled', actor, reason);
    const t: [string, string, string, string] = [
      late ? 'Late cancellation by student' : 'Lesson cancelled by student', late ? 'إلغاء متأخر من المتدرب' : 'ألغى المتدرب الحصة',
      `${l.date} (${l.time_slot}). Reason: ${reason}`, `${l.date} (${l.time_slot}). السبب: ${reason}`];
    await tellCoach(l, 'booking_cancelled', t);
    await tellCenter(l, 'booking_cancelled', t);
    return { policy, pass: await syncPass(l.package_pass_id) };
  });
}

/** Records money owed back to a student. An administrator pays it and marks it done. */
export async function createRefund(pass: any, lesson: any | null, amount: number, en: string, ar: string) {
  const payment = await db.prepare('SELECT id FROM payments WHERE package_pass_id = ?').get(pass.id);
  const id = `ref-${crypto.randomUUID()}`;
  await db.prepare('INSERT INTO refunds (id, payment_id, package_pass_id, session_id, student_id, amount_egp, reason) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, payment?.id ?? null, pass.id, lesson?.id ?? null, pass.student_id, amount, en);
  const student = await db.prepare('SELECT name FROM students WHERE id = ?').get(pass.student_id);
  await addLedgerEntry({ pass, type: 'PENALTY_REFUND', amountEgp: amount, status: 'pending', studentName: student?.name ?? '', sessionId: lesson?.id, sessionNumber: lesson?.session_number, en: `${en}: ${amount} EGP refund requested.`, ar: `${ar}: طلب استرداد ${amount} ج.م.` });
  await pushNotification({ recipientRole: 'admin', recipientId: 'admin', bookingId: lesson?.id, eventType: 'refund_requested', titleEn: `Refund to pay: ${amount} EGP`, titleAr: `استرداد مستحق: ${amount} ج.م`, messageEn: `${student?.name ?? ''} · ${en}`, messageAr: `${student?.name ?? ''} · ${ar}` });
  return id;
}

export async function rescheduleByStudent(actor: Actor, id: string, date: unknown, timeSlot: unknown, isoDate?: unknown) {
  return guardSlot(() =>
    withTransaction(async () => {
      const l = await ownLesson(actor, id);
      const policy = policyFor(l);
      if (!policy.canReschedule) throw conflict('RESCHEDULE_LOCKED', policy.rescheduleDescEn, policy.rescheduleDescAr, { policy });
      const instructor = await coachById(l.instructor_id);
      const time = await assertSlotFree({ instructor, date, isoDate, timeSlot, durationMinutes: l.duration_minutes, pickupLocation: l.pickup_location, excludeSessionId: id });
      await assertStudentFree(l.student_id, time, id);
      if (l.status === 'requested') {
        await db.prepare('UPDATE sessions SET date = ?, time_slot = ?, starts_at = ?, ends_at = ?, hold_expires_at = ?, updated_at = now() WHERE id = ?')
          .run(time.date, time.timeSlot, time.startsAt, time.endsAt, answerBy(time.startsAt), id);
      } else {
        // The confirmed time stays reserved until the coach accepts the new one.
        await db.prepare("UPDATE sessions SET status = 'reschedule_requested', reschedule_requested_by = 'student', reschedule_status = 'pending', reschedule_new_date = ?, reschedule_new_time = ?, reschedule_starts_at = ?, reschedule_ends_at = ?, updated_at = now() WHERE id = ?")
          .run(time.date, time.timeSlot, time.startsAt, time.endsAt, id);
      }
      await logLessonEvent(id, l.status, l.status === 'requested' ? 'requested' : 'reschedule_requested', actor, `${time.date} ${time.timeSlot}`);
      const t: [string, string, string, string] = [`${l.student_name} asked for a new time`, `طلب ${l.student_name} تغيير الموعد`, `${time.date} (${time.timeSlot}). Please confirm or decline.`, `${time.date} (${time.timeSlot}). يرجى التأكيد أو الاعتذار.`];
      await tellCoach(l, 'next_session_requested', t);
      await tellCenter(l, 'next_session_requested', t);
      return { policy, pass: await syncPass(l.package_pass_id), time };
    }),
  );
}

/** Coach cancels a confirmed lesson. Fine and compensation come from the server's table, never from the app. */
export async function cancelByCoach(actor: Actor, id: string, reasonId: string, note: string, proofUrl: string | null) {
  return withTransaction(async () => {
    const seen = await lessonById(id);
    if (!seen) throw notFound('Lesson not found.', 'الحصة غير موجودة.');
    assertTrainer(actor, seen);
    await lockPeople(seen.instructor_id, seen.student_id);
    const l = await lessonById(id);
    if (!['requested', 'confirmed', 'reschedule_requested'].includes(l.status)) throw conflict('STATUS_NOT_ALLOWED', 'This lesson can no longer be cancelled.', 'لم يعد من الممكن إلغاء هذه الحصة.');
    const policy = REJECTION_REASONS_POLICY.find((p: any) => p.id === (reasonId === 'medical_proof' ? 'medical_emergency' : reasonId)) ?? REJECTION_REASONS_POLICY.find((p: any) => p.id === 'unexcused_conflict')!;
    const wasConfirmed = l.status !== 'requested';
    const fine = wasConfirmed ? policy.penaltyEgp : 0, comp = wasConfirmed ? policy.studentCompensationEgp : 0;
    await db.prepare("UPDATE sessions SET status = 'cancelled', cancellation_reason = ?, hold_expires_at = NULL, updated_at = now() WHERE id = ?").run((note || policy.titleEn).slice(0, 500), id);
    const recordId = `rej-${crypto.randomUUID()}`;
    await db.prepare(`INSERT INTO rejections (id, instructor_id, instructor_name, student_id, student_name, session_id, reason_category, reason_description, reason_description_ar, penalty_applied_egp, student_compensation_egp, proof_document_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(recordId, l.instructor_id, l.instructor_name, l.student_id, l.student_name, id, policy.id, (note || policy.titleEn).slice(0, 500), (note || policy.titleAr).slice(0, 500), fine, comp, proofUrl);
    await db.prepare(`UPDATE instructors SET penalty_fines_total_egp = penalty_fines_total_egp + ?,
        rejection_count_30d = (SELECT COUNT(*) FROM rejections WHERE instructor_id = instructors.id AND timestamp > now() - interval '30 days') WHERE id = ?`).run(fine, l.instructor_id);
    const pass = l.package_pass_id ? await passById(l.package_pass_id) : null;
    if (comp > 0 && pass) await createRefund(pass, l, comp, 'Compensation: coach cancelled', 'تعويض عن إلغاء المدرب');
    await logLessonEvent(id, l.status, 'cancelled', actor, policy.id);
    await tellStudent(l, 'booking_cancelled', ['Your coach cancelled a lesson', 'ألغى المدرب إحدى حصصك', `${l.date} (${l.time_slot}). Your lesson credit is back in your package.`, `${l.date} (${l.time_slot}). عاد رصيد الحصة إلى باقتك.`]);
    return { recordId, penaltyAppliedEgp: fine, studentCompensationEgp: comp, pass: pass ? await syncPass(pass.id) : null };
  });
}

/** What the coach can withdraw: settled lessons, less fines, less every payout that is not rejected. */
export async function coachBalance(instructorId: string) {
  const r = await db.prepare(`SELECT
      (SELECT COALESCE(SUM(earnings_egp), 0) FROM sessions WHERE instructor_id = ? AND settled_at IS NOT NULL) AS earned,
      (SELECT COALESCE(SUM(amount_egp), 0) FROM bank_transfers WHERE instructor_id = ? AND status <> 'rejected') AS withdrawn,
      (SELECT COALESCE(SUM(amount_egp), 0) FROM bank_transfers WHERE instructor_id = ? AND status IN ('requested','approved')) AS in_progress,
      (SELECT penalty_fines_total_egp FROM instructors WHERE id = ?) AS fines`).get(instructorId, instructorId, instructorId, instructorId);
  return { earned: r.earned, withdrawn: r.withdrawn, inProgress: r.in_progress, fines: r.fines ?? 0, available: Math.max(0, r.earned - r.withdrawn - (r.fines ?? 0)) };
}

export const holdUntil = () => new Date(Date.now() + env.HOLD_MINUTES * 60_000).toISOString();
