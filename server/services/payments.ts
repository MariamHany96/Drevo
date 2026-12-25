import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env.ts';
import { db, isUniqueViolation, withTransaction, lock } from '../db/client.ts';
import { badRequest, conflict, HttpError, notFound } from '../http/errors.ts';
import type { Actor } from '../http/session.ts';
import { resolveCustomerDisplayPrice } from '../../src/core/booking/pricingPolicy.ts';
import { calculatePackageSessionsCount, normalizeSessionDurationMinutes, resolveSessionDurationMinutes } from '../../src/core/booking/sessionDuration.ts';
import { normalizeEgyptianMobile, toAsciiDigits } from '../../src/core/validation/egyptianValidation.ts';
import { getEffectivePackagesForInstructor } from './centerPackagesService.ts';
import { getPricingDisplayMode } from '../modules/centerShared.ts';
import { addLedgerEntry } from './ledger.ts';
import { coachById, coachRole, emptyCredits, guardSlot, holdUntil, insertLesson, lockPeople, logLessonEvent, mapPass, passById, syncPass, type Pickup } from './lessons.ts';
import { pushNotification } from './notificationHub.ts';
import { initiateGatewayCharge } from './paymentGateway.ts';
import { assertSlotFree, assertStudentFree, type LessonTime } from './schedule.ts';

export const PAID = ['paid', 'verified_in_escrow'];

const coords = z.object({ lat: z.coerce.number().min(21).max(33), lng: z.coerce.number().min(24).max(38) });
const point = z.object({ id: z.string().max(100).optional(), nameEn: z.string().max(200).optional(), nameAr: z.string().max(200).optional(), addressEn: z.string().max(300).optional(), addressAr: z.string().max(300).optional(), coordinates: coords.partial().optional().catch(undefined) }).nullish().catch(null);
// Any price, title, student or card number the app sends is ignored on purpose.
export const checkoutSchema = z.object({
  packageId: z.string().min(1).max(100),
  instructorId: z.string().min(1).max(100),
  paymentMethod: z.enum(['instapay', 'paymob_card', 'vodafone_cash', 'fawry']),
  strategy: z.enum(['rolling_session', 'lock_all_sessions']).catch('rolling_session'),
  instapayReference: z.string().trim().max(60).optional(),
  mobileWalletNumber: z.string().trim().max(20).optional(),
  kickoffSlot: z.object({ date: z.string().max(100), time: z.string().max(60) }).nullish(),
  pickupLocation: z.string().trim().max(220).optional(),
  pickupLocationAr: z.string().trim().max(220).optional(),
  pickupCoordinates: coords.optional().catch(undefined),
  selectedPoint: point,
  centerRequestMatch: z.object({ requestId: z.string().max(100), slotId: z.string().max(100).optional(), date: z.string().max(100).optional(), timeSlot: z.string().max(60).optional(), selectedPoint: point }).nullish(),
});

interface Offer { packageId: string; title: string; titleAr: string; sessions: number; durationMinutes: number; hours: number; priceEgp: number }

/** The price and lesson count come from the database for this coach. */
async function resolveOffer(instructor: any, center: any, packageId: string): Promise<Offer> {
  const own = (await getEffectivePackagesForInstructor(instructor)).find((p) => p.packageId === packageId);
  if (own) return { packageId, title: own.title, titleAr: own.titleAr, sessions: own.sessionsCount, durationMinutes: own.sessionDurationMinutes, hours: own.totalHours, priceEgp: Math.round(own.priceEgp) };
  const p = await db.prepare('SELECT * FROM packages WHERE id = ? AND active = 1').get(packageId);
  if (!p) throw notFound('This package is no longer offered.', 'هذه الباقة لم تعد متاحة.');
  const durationMinutes = resolveSessionDurationMinutes({ sessionDurationMinutes: instructor.session_duration_minutes }, center ? { sessionDurationMinutes: center.session_duration_minutes } : null, 120);
  const priceEgp = resolveCustomerDisplayPrice({
    pkg: { id: p.id, hours: p.hours, priceEgp: p.price_egp } as any,
    center: center ? ({ packagePricing: JSON.parse(center.package_pricing_json || '{}'), customerPriceEgp: center.customer_price_egp, commissionRate: center.commission_rate } as any) : null,
    mode: await getPricingDisplayMode(),
  });
  return { packageId, title: p.title, titleAr: p.title_ar, sessions: calculatePackageSessionsCount(p.hours, durationMinutes), durationMinutes, hours: p.hours, priceEgp: Math.round(priceEgp) };
}

export const mapPayment = (r: any) => ({
  id: r.id, referenceCode: r.reference_code, studentId: r.student_id, studentName: r.student_name, packageId: r.package_id, packageTitle: r.package_title,
  packagePassId: r.package_pass_id ?? undefined, instructorId: r.instructor_id, instructorName: r.instructor_name, amountEgp: r.amount_egp, paymentMethod: r.payment_method,
  gatewayStatus: r.gateway_status, gatewayMode: r.gateway_mode, gatewayOrderId: r.gateway_order_id ?? undefined, gatewayProvider: r.gateway_provider ?? undefined,
  instapayReference: r.instapay_reference ?? undefined, instapayIpa: r.instapay_ipa ?? undefined, cardLast4: r.card_last4 ?? undefined, fawryCode: r.fawry_code ?? undefined,
  escrowLedgerHash: r.escrow_ledger_hash, createdAt: r.created_at, paidAt: r.paid_at ?? undefined,
});
const paymentById = (id: string) => db.prepare('SELECT * FROM payments WHERE id = ?').get(id);

export async function checkout(actor: Actor, body: unknown, idempotencyKey: string) {
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) throw badRequest(`Check these details: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}.`, 'راجع بيانات الحجز ثم حاول مرة أخرى.');
  const b = parsed.data;
  // Only InstaPay has a reference. An empty one must stay empty in the database, or it would count as "already used".
  const reference = b.paymentMethod === 'instapay' ? toAsciiDigits(b.instapayReference ?? '').trim() || null : null;
  const repeat = await db.prepare('SELECT * FROM payments WHERE student_id = ? AND idempotency_key = ?').get(actor.id, idempotencyKey);
  if (repeat) return respond(repeat);

  let wallet: string | undefined;
  if (b.paymentMethod === 'vodafone_cash') {
    const m = normalizeEgyptianMobile(b.mobileWalletNumber ?? '');
    if (!m.valid) throw badRequest('Enter a valid 11-digit Egyptian wallet number.', 'أدخل رقم محفظة مصري صحيح من ١١ رقماً.');
    wallet = m.local;
  }
  if (b.paymentMethod === 'instapay' && !/^[A-Za-z0-9-]{5,40}$/.test(b.instapayReference ?? '')) {
    throw badRequest('Enter the InstaPay transfer reference (at least 5 letters or numbers).', 'أدخل الرقم المرجعي لتحويل إنستاباي (٥ أحرف أو أرقام على الأقل).');
  }

  const paymentId = `pay-${crypto.randomUUID()}`;
  const passId = `pass-${crypto.randomUUID()}`;
  const offer = await guardSlot(() =>
    withTransaction(async () => {
      await lockPeople(b.instructorId, actor.id);
      const instructor = await coachById(b.instructorId);
      const center = instructor?.provider_type === 'center_driver' && instructor.center_id ? await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(instructor.center_id) : null;
      if (!instructor || instructor.status !== 'active' || !instructor.verified || (instructor.provider_type === 'center_driver' && !['approved', 'active'].includes(center?.status))) {
        throw conflict('COACH_UNAVAILABLE', 'This coach is not accepting bookings now.', 'هذا المدرب لا يستقبل حجوزات حالياً.');
      }

      let o: Offer, date: string | undefined, slot: string | undefined, request: any = null;
      if (b.centerRequestMatch) {
        request = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ? FOR UPDATE').get(b.centerRequestMatch.requestId);
        if (!request || request.student_id !== actor.id) throw notFound('Booking request not found.', 'طلب الحجز غير موجود.');
        if (request.status !== 'driver_proposed') throw conflict('REQUEST_NOT_READY', 'This request is not waiting for payment.', 'هذا الطلب ليس بانتظار الدفع.');
        const offered = (JSON.parse(request.proposed_drivers_json) as any[]).find((d) => d.driverId === b.instructorId);
        const m = b.centerRequestMatch;
        const chosen = offered?.confirmedSlots?.find((s: any) => (m.slotId && s.slotId === m.slotId) || (s.date === m.date && s.timeSlot === m.timeSlot));
        if (!chosen) throw conflict('SLOT_NOT_OFFERED', 'Choose one of the coaches and times offered for this request.', 'اختر أحد المدربين والمواعيد المعروضة لهذا الطلب.');
        date = chosen.date; slot = chosen.timeSlot;
        o = { packageId: request.package_id || b.packageId, title: request.package_title, titleAr: request.package_title_ar, sessions: request.total_sessions,
          durationMinutes: normalizeSessionDurationMinutes(request.session_duration_minutes, 120), hours: (request.total_sessions * request.session_duration_minutes) / 60, priceEgp: request.amount_egp };
      } else {
        o = await resolveOffer(instructor, center, b.packageId);
        date = b.kickoffSlot?.date; slot = b.kickoffSlot?.time;
      }
      if (!(o.priceEgp > 0)) throw conflict('NO_PRICE', 'This package has no price yet. Please contact support.', 'لم يتم تحديد سعر هذه الباقة بعد. تواصل مع الدعم.');

      const pt = b.selectedPoint ?? b.centerRequestMatch?.selectedPoint ?? null;
      const pickup: Pickup = {
        en: (pt?.nameEn ? [pt.nameEn, pt.addressEn].filter(Boolean).join(' — ') : b.pickupLocation) || instructor.address || instructor.location_area,
        ar: (pt?.nameAr ? [pt.nameAr, pt.addressAr].filter(Boolean).join(' — ') : b.pickupLocationAr) || instructor.address_ar || instructor.location_area_ar,
        lat: b.pickupCoordinates?.lat ?? pt?.coordinates?.lat ?? instructor.lat, lng: b.pickupCoordinates?.lng ?? pt?.coordinates?.lng ?? instructor.lng, point: pt ?? {},
      };

      // A new attempt frees the time held by this student's earlier unpaid attempt.
      await db.prepare("UPDATE sessions SET status = 'expired', updated_at = now() WHERE student_id = ? AND status = 'held'").run(actor.id);
      let time: LessonTime | null = null;
      if (date && slot) {
        time = await assertSlotFree({ instructor, date, timeSlot: slot, durationMinutes: o.durationMinutes, pickupLocation: pickup.en });
        await assertStudentFree(actor.id, time);
      }

      const fraction = center ? 1 - 1 / (1 + Number(center.commission_rate)) : env.PLATFORM_COMMISSION_RATE;
      await db
        .prepare(`INSERT INTO package_passes (id, student_id, request_id, package_id, package_title, package_title_ar, instructor_id, instructor_name, instructor_name_ar,
            instructor_avatar, instructor_phone, total_hours, total_sessions, remaining_sessions, total_paid_egp, booking_strategy, sessions_json, commission_fraction, session_duration_minutes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(passId, actor.id, request?.id ?? null, o.packageId, o.title, o.titleAr, instructor.id, instructor.name, instructor.name_ar, instructor.avatar, instructor.phone,
          o.hours, o.sessions, o.sessions, o.priceEgp, b.strategy, JSON.stringify(emptyCredits(o.sessions, o.durationMinutes, pickup.en)), fraction, o.durationMinutes);

      const quick = b.paymentMethod === 'paymob_card' || b.paymentMethod === 'vodafone_cash';
      const expires = new Date(Date.now() + (quick ? 60 * 60_000 : 72 * 3_600_000)).toISOString();
      await db
        .prepare(`INSERT INTO payments (id, idempotency_key, reference_code, student_id, student_name, package_pass_id, package_id, package_title, instructor_id, instructor_name,
            amount_egp, payment_method, gateway_status, gateway_mode, order_json, instapay_reference, expires_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`)
        .run(paymentId, idempotencyKey, paymentId, actor.id, actor.name, passId, o.packageId, o.title, instructor.id, instructor.name, o.priceEgp, b.paymentMethod,
          env.PAYMENT_MODE === 'mock' ? 'sandbox_escrow' : 'live', JSON.stringify({ time, pickup, requestId: request?.id ?? null }), reference, expires);
      // Cash and transfers can take days, so only instant methods hold the time while the student pays.
      if (time && quick) {
        await insertLesson({ pass: await passById(passId), student: actor.student, instructor, sessionNumber: 1, time, status: 'held', holdExpiresAt: holdUntil(), pickup, requestId: request?.id, actor });
      }
      return o;
    }).catch((err) => {
      if (isUniqueViolation(err) && /instapay/.test(err.constraint ?? err.message)) throw conflict('REFERENCE_USED', 'This InstaPay reference was already used.', 'تم استخدام هذا الرقم المرجعي من قبل.');
      throw err;
    }),
  ).catch(async (err) => {
    // Two copies of the same tap: the second one returns the first one's payment.
    if (err instanceof HttpError && err.code === 'ALREADY_DONE') {
      const first = await db.prepare('SELECT * FROM payments WHERE student_id = ? AND idempotency_key = ?').get(actor.id, idempotencyKey);
      if (first) return null;
    }
    throw err;
  });
  if (!offer) return respond(await db.prepare('SELECT * FROM payments WHERE student_id = ? AND idempotency_key = ?').get(actor.id, idempotencyKey));

  // The gateway is called outside the transaction, so a slow provider never blocks other bookings.
  let charge;
  try {
    charge = await initiateGatewayCharge({ paymentId, paymentMethod: b.paymentMethod, amountEgp: offer.priceEgp, studentId: actor.id, studentName: actor.name, studentPhone: actor.phone ?? '', packageTitle: offer.title, mobileWalletNumber: wallet, instapayReference: reference ?? undefined });
  } catch (err) {
    await closePayment(paymentId, 'failed');
    if (err instanceof HttpError) throw err;
    console.error('[payments] gateway error', paymentId, (err as Error).message);
    throw new HttpError(502, 'GATEWAY_ERROR', 'The payment provider did not respond. You were not charged. Please try again.', 'لم تستجب جهة الدفع ولم يتم خصم أي مبلغ. حاول مرة أخرى.');
  }
  const status = charge.gatewayStatus === 'verified_in_escrow' ? 'pending' : charge.gatewayStatus;
  await db
    .prepare("UPDATE payments SET reference_code = ?, gateway_status = CASE WHEN gateway_status = 'pending' THEN ? ELSE gateway_status END, gateway_mode = ?, gateway_provider = ?, gateway_order_id = ?, fawry_code = ? WHERE id = ?")
    .run(charge.referenceCode, status, charge.gatewayMode, charge.gatewayProvider, charge.gatewayOrderId ?? null, charge.fawryReferenceCode ?? null, paymentId);
  if (charge.gatewayStatus === 'verified_in_escrow') await activateOrder(paymentId, null);
  else if (charge.gatewayStatus === 'awaiting_review') {
    await pushNotification({ recipientRole: 'admin', recipientId: 'admin', bookingId: paymentId, eventType: 'payment_review', titleEn: `InstaPay transfer to check: ${offer.priceEgp} EGP`, titleAr: `تحويل إنستاباي للمراجعة: ${offer.priceEgp} ج.م`, messageEn: `${actor.name} · ref ${charge.referenceCode}`, messageAr: `${actor.name} · مرجع ${charge.referenceCode}` });
  }
  return respond(await paymentById(paymentId), charge);
}

async function respond(p: any, charge?: any) {
  const paid = PAID.includes(p.gateway_status);
  const pass = paid ? await passById(p.package_pass_id) : null;
  const [en, ar] = paid
    ? p.gateway_mode === 'sandbox_escrow' ? ['Test payment accepted. No money was taken. Your package is active.', 'تم قبول دفعة تجريبية دون خصم أي مبلغ. باقتك مفعلة.'] : ['Payment received. Your package is active.', 'تم استلام الدفع وتفعيل باقتك.']
    : p.gateway_status === 'awaiting_review' ? ['We received your transfer reference. Your package starts once we confirm the transfer.', 'استلمنا الرقم المرجعي. ستُفعل باقتك بعد تأكيد التحويل.']
    : p.gateway_status === 'awaiting_fawry_cash' ? [`Pay at any Fawry outlet with code ${p.fawry_code}.`, `ادفع في أي منفذ فوري بالكود ${p.fawry_code}.`]
    : ['failed', 'expired'].includes(p.gateway_status) ? ['This payment did not go through. Please try again.', 'لم تتم عملية الدفع. حاول مرة أخرى.']
    : ['Finish the payment on the secure payment page.', 'أكمل الدفع في صفحة الدفع الآمنة.'];
  const ledger = paid ? await db.prepare('SELECT * FROM escrow_ledger WHERE payment_id = ? ORDER BY timestamp').all(p.id) : [];
  const { mapLedger } = await import('./ledger.ts');
  return {
    success: !['failed', 'expired'].includes(p.gateway_status), messageEn: en, messageAr: ar, gatewayMode: p.gateway_mode, gatewayProvider: p.gateway_provider, gatewayStatus: p.gateway_status,
    requiresClientAction: Boolean(charge?.requiresClientAction), iframeUrl: charge?.iframeUrl, redirectUrl: charge?.redirectUrl, fawryReferenceCode: p.fawry_code ?? undefined,
    payment: mapPayment(p), packagePass: mapPass(pass) ?? undefined, ledgerEntries: ledger.map(mapLedger),
  };
}
export { respond as describePayment };

/**
 * Turns a confirmed payment into an active package. Runs once per payment, however many times it is called.
 * If the first lesson's time was lost meanwhile, the student keeps the credit and is told to pick a new time.
 */
export async function activateOrder(paymentId: string, reviewer: Actor | null): Promise<{ activated: boolean }> {
  return withTransaction(async () => {
    const p0 = await paymentById(paymentId);
    if (!p0) throw notFound('Payment not found.', 'عملية الدفع غير موجودة.');
    await lockPeople(p0.instructor_id, p0.student_id);
    const p = await db.prepare('SELECT * FROM payments WHERE id = ? FOR UPDATE').get(paymentId);
    if (PAID.includes(p.gateway_status) || p.gateway_status === 'refunded') return { activated: false };
    const order = JSON.parse(p.order_json) as { time: LessonTime | null; pickup: Pickup; requestId: string | null };
    await db.prepare("UPDATE payments SET gateway_status = 'verified_in_escrow', paid_at = now(), reviewed_by = ?, expires_at = NULL WHERE id = ?").run(reviewer?.id ?? null, paymentId);
    await db.prepare("UPDATE package_passes SET status = 'active', activated_at = now() WHERE id = ?").run(p.package_pass_id);
    const pass = await passById(p.package_pass_id);
    const instructor = await coachById(p.instructor_id);
    const student = await db.prepare('SELECT * FROM students WHERE id = ?').get(p.student_id);

    let requestId = order.requestId;
    let request = requestId ? await db.prepare('SELECT * FROM center_booking_requests WHERE id = ? FOR UPDATE').get(requestId) : null;
    if (!request && instructor.provider_type === 'center_driver' && instructor.center_id) {
      const c = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(instructor.center_id);
      requestId = `creq-${crypto.randomUUID()}`;
      await db.prepare(`INSERT INTO center_booking_requests (id, center_id, center_name, center_name_ar, center_logo, student_id, student_name, student_phone, package_id, package_title, package_title_ar,
          amount_egp, service_type, transmission, location_area, location_area_ar, preferred_date, preferred_time, notes, status, total_sessions, session_duration_minutes, whatsapp_status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Booked and paid in the app', 'driver_proposed', ?, ?, 'not_needed')`)
        .run(requestId, c.id, c.name, c.name_ar, c.logo_url, student.id, student.name, student.phone, p.package_id, pass.package_title, pass.package_title_ar, p.amount_egp, pass.package_title,
          instructor.transmission, instructor.location_area, instructor.location_area_ar, order.time?.date ?? 'To be scheduled', order.time?.timeSlot ?? '', pass.total_sessions, pass.session_duration_minutes);
      await db.prepare('UPDATE package_passes SET request_id = ? WHERE id = ?').run(requestId, pass.id);
      request = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(requestId);
    }

    let lessonId: string | null = null;
    const held = await db.prepare("SELECT id FROM sessions WHERE package_pass_id = ? AND session_number = 1 AND status = 'held'").get(pass.id);
    if (held) {
      lessonId = held.id;
      await db.prepare("UPDATE sessions SET status = 'confirmed', hold_expires_at = NULL, request_id = ?, updated_at = now() WHERE id = ?").run(requestId, held.id);
      await logLessonEvent(held.id, 'held', 'confirmed', reviewer, 'Payment confirmed');
    } else if (order.time) {
      try {
        const time = await assertSlotFree({ instructor, date: order.time.dayKey, timeSlot: order.time.timeSlot, durationMinutes: pass.session_duration_minutes, pickupLocation: order.pickup.en });
        await assertStudentFree(student.id, time);
        lessonId = await insertLesson({ pass, student, instructor, sessionNumber: 1, time, status: 'confirmed', pickup: order.pickup, requestId, actor: reviewer });
      } catch (err) {
        if (!(err instanceof HttpError)) throw err; // the time is gone; the credit stays
      }
    }

    if (request) {
      await db.prepare(`UPDATE center_booking_requests SET status = 'confirmed', selected_driver_id = ?, selected_driver_name = ?, selected_slot_json = ?, selected_point_json = ?,
          assigned_session_id = ?, package_pass_id = ?, updated_at = now() WHERE id = ?`)
        .run(instructor.id, instructor.name, order.time ? JSON.stringify({ date: order.time.date, timeSlot: order.time.timeSlot }) : null, JSON.stringify(order.pickup.point ?? {}), lessonId, pass.id, requestId);
    }

    await addLedgerEntry({ pass, type: 'ESCROW_HOLD', amountEgp: p.amount_egp, status: 'held_in_escrow', studentName: student.name, paymentId, en: `Payment received (${p.reference_code}). ${p.amount_egp} EGP held until lessons are completed.`, ar: `تم استلام الدفع (${p.reference_code}). ${p.amount_egp} ج.م محتفظ بها حتى إتمام الحصص.` });
    await addLedgerEntry({ pass, type: 'SESSION_CREDIT_MINT', amountEgp: p.amount_egp, status: 'held_in_escrow', studentName: student.name, paymentId, en: `${pass.total_sessions} lesson credits added.`, ar: `إضافة رصيد ${pass.total_sessions} حصص.` });
    const last = await db.prepare("SELECT hash FROM escrow_ledger WHERE payment_id = ? AND entry_type = 'ESCROW_HOLD'").get(paymentId);
    await db.prepare('UPDATE payments SET escrow_ledger_hash = ? WHERE id = ?').run(last.hash, paymentId);
    await syncPass(pass.id);

    const when = lessonId && order.time ? `${order.time.date} (${order.time.timeSlot})` : '';
    await pushNotification({ recipientRole: 'student', recipientId: student.id, requestId: requestId ?? undefined, bookingId: lessonId ?? pass.id, eventType: 'payment_verified',
      titleEn: 'Payment confirmed', titleAr: 'تم تأكيد الدفع',
      messageEn: when ? `Your first lesson with ${instructor.name} is on ${when}.` : `Your package with ${instructor.name} is active. Choose a time for your first lesson.`,
      messageAr: when ? `حصتك الأولى مع الكابتن ${instructor.name_ar} يوم ${when}.` : `باقتك مع الكابتن ${instructor.name_ar} مفعلة. اختر موعد حصتك الأولى.` });
    const t = { eventType: 'booking_confirmed', requestId: requestId ?? undefined, bookingId: lessonId ?? pass.id, titleEn: `New paid booking: ${student.name}`, titleAr: `حجز مدفوع جديد: ${student.name}`, messageEn: `${pass.package_title}${when ? ` · ${when}` : ''}`, messageAr: `${pass.package_title_ar}${when ? ` · ${when}` : ''}` };
    await pushNotification({ ...t, recipientRole: coachRole(instructor), recipientId: instructor.id });
    if (instructor.provider_type === 'center_driver' && instructor.center_id) await pushNotification({ ...t, recipientRole: 'center_manager', recipientId: instructor.center_id });
    return { activated: true };
  });
}

/** Ends an unpaid order: frees the held time and closes the pending package. A paid order is never touched. */
export async function closePayment(paymentId: string, to: 'failed' | 'expired', reviewer: Actor | null = null): Promise<boolean> {
  return withTransaction(async () => {
    await lock(`payment:${paymentId}`);
    const p = await db.prepare('SELECT * FROM payments WHERE id = ? FOR UPDATE').get(paymentId);
    if (!p || !['pending', 'pending_gateway', 'awaiting_fawry_cash', 'awaiting_review'].includes(p.gateway_status)) return false;
    await db.prepare('UPDATE payments SET gateway_status = ?, reviewed_by = ? WHERE id = ?').run(to, reviewer?.id ?? null, paymentId);
    await db.prepare("UPDATE package_passes SET status = 'cancelled' WHERE id = ? AND status = 'pending_payment'").run(p.package_pass_id);
    await db.prepare("UPDATE sessions SET status = 'expired', updated_at = now() WHERE package_pass_id = ? AND status = 'held'").run(p.package_pass_id);
    return true;
  });
}

export interface ProviderEvent { provider: 'paymob' | 'fawry'; eventId: string; paymentId: string; amountEgp: number; currency: string; paid: boolean; failed: boolean; refunded?: boolean; cardLast4?: string }

/** Applies one verified provider message. Repeats, wrong amounts and unknown orders never activate anything. */
export async function applyProviderEvent(e: ProviderEvent): Promise<string> {
  return withTransaction(async () => {
    const p = await paymentById(e.paymentId);
    const outcome = !p ? 'unknown_payment' : e.refunded ? 'refund_notice' : e.amountEgp !== p.amount_egp || e.currency !== 'EGP' ? 'amount_mismatch' : e.paid ? 'paid' : e.failed ? 'failed' : 'pending';
    const fresh = await db.prepare('INSERT INTO payment_events (provider, event_id, payment_id, outcome) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').run(e.provider, e.eventId, p?.id ?? null, outcome);
    if (!fresh.changes) return 'duplicate';
    if (outcome === 'paid') {
      if (e.cardLast4) await db.prepare('UPDATE payments SET card_last4 = ? WHERE id = ?').run(e.cardLast4, p.id);
      await activateOrder(p.id, null);
    } else if (outcome === 'amount_mismatch' || outcome === 'refund_notice') {
      await pushNotification({ recipientRole: 'admin', recipientId: 'admin', bookingId: p?.id, eventType: 'payment_review', titleEn: `Payment needs checking: ${p?.reference_code}`, titleAr: `عملية دفع تحتاج مراجعة: ${p?.reference_code}`, messageEn: `${outcome.replace('_', ' ')}: provider says ${e.amountEgp} ${e.currency}, order is ${p?.amount_egp} EGP.`, messageAr: `المبلغ لدى مزود الدفع ${e.amountEgp} ${e.currency} والطلب ${p?.amount_egp} ج.م.` });
    }
    // A declined card does not close the order: Paymob lets the student try again until it expires.
    return outcome;
  });
}
