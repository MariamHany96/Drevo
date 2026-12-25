import crypto from 'node:crypto';
import { db, lock, withTransaction } from '../db/client.ts';
import { access, type Api } from '../http/router.ts';
import { badRequest, conflict, forbidden, HttpError, notFound } from '../http/errors.ts';
import { audit } from '../http/session.ts';
import { addLedgerEntry } from '../services/ledger.ts';
import { coachBalance, coachRole, createRefund, passById } from '../services/lessons.ts';
import { pushNotification } from '../services/notificationHub.ts';
import { paymentCapabilities, verifyFawrySignature, verifyPaymobHmac } from '../services/paymentGateway.ts';
import { activateOrder, applyProviderEvent, checkout, closePayment, describePayment, mapPayment } from '../services/payments.ts';
import { toAsciiDigits, validateEgyptianBankAccount } from '../../src/core/validation/egyptianValidation.ts';

const mapTransfer = (r: any) => ({
  id: r.id, instructorId: r.instructor_id, amountEgp: r.amount_egp, bankName: r.bank_name, accountNumberMasked: r.account_number_masked, iban: r.iban, instapayIpa: r.instapay_ipa,
  referenceNumber: r.reference_number, status: r.status, createdAt: r.created_at, completedAt: r.completed_at,
});

/** Reads one Paymob transaction object into the shape the payment service expects. */
export function readPaymob(obj: any) {
  const paid = obj.success === true && obj.pending === false && !obj.is_refunded && !obj.is_voided && !obj.is_refund && !obj.is_void && !obj.error_occured;
  return {
    provider: 'paymob' as const, eventId: `${obj.id}:${paid ? 'paid' : obj.is_refunded || obj.is_refund ? 'refund' : obj.is_voided || obj.is_void ? 'void' : obj.pending ? 'pending' : 'failed'}`,
    paymentId: String(obj.order?.merchant_order_id ?? ''), amountEgp: Number(obj.amount_cents) / 100, currency: String(obj.currency ?? ''),
    paid, failed: obj.success === false && obj.pending === false, refunded: Boolean(obj.is_refunded || obj.is_refund || obj.is_voided || obj.is_void),
    cardLast4: /^\d{4}$/.test(String(obj.source_data?.pan ?? '')) ? String(obj.source_data.pan) : undefined,
  };
}

export function registerMoneyRoutes(api: Api) {
  api.get('/api/payments/capabilities', access.public, (_req, res) => res.json(paymentCapabilities()));

  api.post('/api/payments/process', access.student, async (req, res) => {
    const key = String(req.headers['idempotency-key'] ?? '').trim();
    if (!/^[A-Za-z0-9-]{16,100}$/.test(key)) throw badRequest('The app must send an Idempotency-Key header.', 'حدث خطأ. حدّث التطبيق وحاول مرة أخرى.', 'IDEMPOTENCY_KEY_REQUIRED');
    res.json(await checkout(req.actor!, req.body, key));
  });
  api.get('/api/payments', access.signedIn, async (req, res) => {
    const a = req.actor!;
    if (a.type !== 'student' && a.type !== 'admin') throw forbidden();
    res.json((await db.prepare(`SELECT * FROM payments WHERE ${a.type === 'admin' ? 'TRUE' : 'student_id = ?'} ORDER BY created_at DESC LIMIT 300`).all(...(a.type === 'admin' ? [] : [a.id]))).map(mapPayment));
  });
  api.get('/api/payments/:id/status', access.signedIn, async (req, res) => {
    const p = await db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
    if (!p || (req.actor!.type !== 'admin' && p.student_id !== req.actor!.id)) throw notFound('Payment not found.', 'عملية الدفع غير موجودة.');
    const d = await describePayment(p);
    res.json({ ...d, id: p.id, status: p.gateway_status, isPaid: ['paid', 'verified_in_escrow'].includes(p.gateway_status) });
  });

  /** Paymob calls this. The signature proves who sent it; amount and order are then checked again. */
  api.post('/api/payments/paymob-webhook', access.public, async (req, res) => {
    const obj = req.body?.obj;
    if (!obj || !verifyPaymobHmac(obj, String(req.query.hmac ?? ''))) throw new HttpError(401, 'BAD_SIGNATURE', 'Signature check failed.', 'فشل التحقق من التوقيع.');
    res.json({ received: true, outcome: await applyProviderEvent(readPaymob(obj)) });
  });
  api.post('/api/payments/fawry-webhook', access.public, async (req, res) => {
    const n = req.body;
    if (!verifyFawrySignature(n)) throw new HttpError(401, 'BAD_SIGNATURE', 'Signature check failed.', 'فشل التحقق من التوقيع.');
    const outcome = await applyProviderEvent({
      provider: 'fawry', eventId: `${n.fawryRefNumber}:${n.orderStatus}`, paymentId: String(n.merchantRefNumber), amountEgp: Number(n.orderAmount), currency: 'EGP',
      paid: n.orderStatus === 'PAID', failed: ['EXPIRED', 'CANCELED', 'FAILED'].includes(n.orderStatus), refunded: ['REFUNDED', 'PARTIAL_REFUNDED'].includes(n.orderStatus),
    });
    res.json({ received: true, outcome });
  });

  api.post('/api/admin/payments/:id/confirm', access.admin, async (req, res) => {
    const p = await db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
    if (!p) throw notFound('Payment not found.', 'عملية الدفع غير موجودة.');
    if (p.payment_method !== 'instapay') throw conflict('NOT_MANUAL', 'Only InstaPay transfers are confirmed by hand.', 'فقط تحويلات إنستاباي تُؤكد يدوياً.');
    if (p.gateway_status !== 'awaiting_review') throw conflict('ALREADY_REVIEWED', 'This transfer was already reviewed.', 'تمت مراجعة هذا التحويل بالفعل.');
    await activateOrder(p.id, req.actor!);
    await audit(req.actor!, 'payment.confirm', 'payment', p.id, { amountEgp: p.amount_egp });
    res.json({ success: true, payment: mapPayment(await db.prepare('SELECT * FROM payments WHERE id = ?').get(p.id)) });
  });
  api.post('/api/admin/payments/:id/reject', access.admin, async (req, res) => {
    const p = await db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
    if (!p || p.gateway_status !== 'awaiting_review') throw conflict('ALREADY_REVIEWED', 'This transfer was already reviewed.', 'تمت مراجعة هذا التحويل بالفعل.');
    await closePayment(p.id, 'failed', req.actor!);
    await audit(req.actor!, 'payment.reject', 'payment', p.id);
    await pushNotification({ recipientRole: 'student', recipientId: p.student_id, bookingId: p.id, eventType: 'payment_rejected', titleEn: 'We could not find your transfer', titleAr: 'لم نتمكن من العثور على تحويلك', messageEn: 'Check the InstaPay reference and send it again, or contact support.', messageAr: 'راجع الرقم المرجعي لإنستاباي وأرسله مرة أخرى أو تواصل مع الدعم.' });
    res.json({ success: true });
  });

  // ---- Coach earnings
  api.get('/api/instructors/:id/earnings', access.instructorSelf, async (req, res) => {
    const rows = await db.prepare("SELECT * FROM sessions WHERE instructor_id = ? AND status NOT IN ('held','expired') ORDER BY starts_at DESC NULLS LAST LIMIT 500").all(req.params.id);
    const b = await coachBalance(req.params.id);
    const settled = rows.filter((s) => s.settled_at), open = rows.filter((s) => !s.settled_at && ['confirmed', 'reschedule_requested', 'in_progress'].includes(s.status));
    const sum = (l: any[], k: string) => l.reduce((t, s) => t + s[k], 0);
    res.json({
      instructorId: req.params.id, grossTotalLessonsCount: rows.length, grossVolumeEgp: sum(settled, 'gross_egp') + sum(open, 'gross_egp'),
      completedLessonsCount: rows.filter((s) => s.status === 'completed').length, completedGrossEgp: sum(settled, 'gross_egp'), completedNetEarnedEgp: b.earned, platformCommissionCollectedEgp: sum(settled, 'commission_egp'),
      pendingLessonsCount: open.length, pendingGrossEgp: sum(open, 'gross_egp'), pendingNetEgp: sum(open, 'earnings_egp'), platformCommissionPendingEgp: sum(open, 'commission_egp'),
      penaltyFinesTotalEgp: b.fines, withdrawnTotalEgp: b.withdrawn - b.inProgress, payoutsInProgressEgp: b.inProgress, availableBalanceEgp: b.available,
      lessonBreakdown: rows.map((s) => ({ sessionId: s.id, studentName: s.student_name, date: s.date, timeSlot: s.time_slot, pickupLocation: s.pickup_location, pickupLocationAr: s.pickup_location_ar, grossLessonPriceEgp: s.gross_egp, platformCommissionEgp: s.commission_egp, instructorNetEgp: s.earnings_egp, status: s.status, disbursedAt: s.settled_at })),
    });
  });
  api.get('/api/instructors/:id/transfers', access.instructorSelf, async (req, res) => {
    res.json((await db.prepare('SELECT * FROM bank_transfers WHERE instructor_id = ? ORDER BY created_at DESC LIMIT 200').all(req.params.id)).map(mapTransfer));
  });

  /** Creates a payout request. No money moves here: a person sends the transfer and records its reference. */
  api.post('/api/instructors/:id/payout', access.instructorSelf, async (req, res) => {
    const id = req.params.id;
    const amount = Math.floor(Number(toAsciiDigits(String(req.body?.amountEgp ?? ''))));
    if (!(amount >= 50)) throw badRequest('The smallest payout is 50 EGP.', 'الحد الأدنى للسحب ٥٠ ج.م.');
    const out = await withTransaction(async () => {
      await lock(`payout:${id}`);
      const coach = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(id);
      if (coach.provider_type === 'center_driver') throw conflict('PAID_BY_CENTER', 'Your training centre pays you directly.', 'مركز التدريب هو من يصرف مستحقاتك مباشرة.');
      const bank = await db.prepare('SELECT * FROM instructor_bank_accounts WHERE instructor_id = ?').get(id);
      if (!bank) throw conflict('NO_BANK_ACCOUNT', 'Add your bank account first.', 'أضف حسابك البنكي أولاً.');
      if (!bank.is_verified) throw conflict('BANK_NOT_VERIFIED', 'Your bank account is waiting for review.', 'حسابك البنكي بانتظار المراجعة.');
      const b = await coachBalance(id);
      if (amount > b.available) throw new HttpError(400, 'NOT_ENOUGH_BALANCE', `You can withdraw up to ${b.available} EGP.`, `يمكنك سحب ${b.available} ج.م كحد أقصى.`, { availableBalanceEgp: b.available });
      const tid = `trf-${crypto.randomUUID()}`;
      await db.prepare('INSERT INTO bank_transfers (id, instructor_id, amount_egp, bank_name, account_number_masked, iban, instapay_ipa) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(tid, id, amount, bank.bank_name, bank.account_number ? `****${bank.account_number.slice(-4)}` : '', bank.iban, bank.instapay_ipa);
      await pushNotification({ recipientRole: 'admin', recipientId: 'admin', bookingId: tid, eventType: 'payout_requested', titleEn: `Payout request: ${amount} EGP`, titleAr: `طلب سحب: ${amount} ج.م`, messageEn: coach.name, messageAr: coach.name_ar });
      return { transfer: await db.prepare('SELECT * FROM bank_transfers WHERE id = ?').get(tid), left: b.available - amount };
    });
    res.json({ success: true, transfer: mapTransfer(out.transfer), newAvailableBalanceEgp: out.left, messageEn: `Your ${amount} EGP payout request was sent for review.`, messageAr: `تم إرسال طلب سحب ${amount} ج.م للمراجعة.` });
  });
  api.get('/api/instructors/:id/bank-account', access.instructorSelf, async (req, res) => {
    const r = await db.prepare('SELECT * FROM instructor_bank_accounts WHERE instructor_id = ?').get(req.params.id);
    res.json(r ? { instructorId: r.instructor_id, bankName: r.bank_name, accountHolderName: r.account_holder_name, accountNumber: r.account_number, iban: r.iban, instapayIpa: r.instapay_ipa, isVerified: Boolean(r.is_verified), updatedAt: r.updated_at } : null);
  });
  api.post('/api/instructors/:id/bank-account', access.instructorSelf, async (req, res) => {
    const { bankName, accountHolderName, accountNumber, iban, instapayIpa } = req.body ?? {};
    const c = validateEgyptianBankAccount({ bankName, accountHolderName, accountNumber, iban, instapayIpa });
    if (!c.valid) throw badRequest(c.errorEn ?? 'Check your bank details.', c.errorAr);
    const v = c.value;
    // Any change needs a new check, so a stolen session cannot redirect a payout quietly.
    await db.prepare(`INSERT INTO instructor_bank_accounts (instructor_id, bank_name, account_holder_name, account_number, iban, instapay_ipa) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (instructor_id) DO UPDATE SET bank_name = excluded.bank_name, account_holder_name = excluded.account_holder_name, account_number = excluded.account_number, iban = excluded.iban, instapay_ipa = excluded.instapay_ipa, is_verified = 0, updated_at = now()`)
      .run(req.params.id, v.bankName, v.accountHolderName, v.accountNumber, v.iban, v.instapayIpa || null);
    await audit(req.actor!, 'bank.change', 'instructor', req.params.id);
    await pushNotification({ recipientRole: 'admin', recipientId: 'admin', bookingId: req.params.id, eventType: 'bank_review', titleEn: 'Bank account to check', titleAr: 'حساب بنكي للمراجعة', messageEn: v.accountHolderName, messageAr: v.accountHolderName });
    res.json({ success: true, isVerified: false, message: 'Bank account saved. We will review it before your next payout.', messageAr: 'تم حفظ الحساب البنكي وسنراجعه قبل السحب القادم.' });
  });

  // ---- Administrator finance desk
  api.get('/api/admin/finance', access.admin, async (_req, res) => {
    const [payments, transfers, refunds, banks, centers] = await Promise.all([
      db.prepare("SELECT * FROM payments WHERE gateway_status = 'awaiting_review' ORDER BY created_at LIMIT 200").all(),
      db.prepare("SELECT t.*, i.name AS instructor_name FROM bank_transfers t JOIN instructors i ON i.id = t.instructor_id WHERE t.status IN ('requested','approved') ORDER BY t.created_at LIMIT 200").all(),
      db.prepare("SELECT r.*, s.name AS student_name, s.phone AS student_phone FROM refunds r JOIN students s ON s.id = r.student_id WHERE r.status = 'requested' ORDER BY r.created_at LIMIT 200").all(),
      db.prepare('SELECT b.*, i.name AS instructor_name FROM instructor_bank_accounts b JOIN instructors i ON i.id = b.instructor_id WHERE b.is_verified = 0 LIMIT 200').all(),
      db.prepare('SELECT s.center_id, c.name, SUM(s.earnings_egp) AS owed FROM sessions s JOIN training_centers c ON c.id = s.center_id WHERE s.settled_at IS NOT NULL GROUP BY s.center_id, c.name ORDER BY owed DESC').all(),
    ]);
    // Money still kept for lessons: what students paid for active packages, minus the lessons already settled.
    const totals = await db.prepare(`SELECT
      (SELECT COALESCE(SUM(amount_egp), 0) FROM payments WHERE gateway_status IN ('verified_in_escrow','settled')) AS collected,
      (SELECT COALESCE(SUM(total_paid_egp), 0) FROM package_passes WHERE status = 'active')
        - (SELECT COALESCE(SUM(s.gross_egp), 0) FROM sessions s JOIN package_passes p ON p.id = s.package_pass_id WHERE p.status = 'active' AND s.settled_at IS NOT NULL)
        - (SELECT COALESCE(SUM(r.amount_egp), 0) FROM refunds r JOIN package_passes p ON p.id = r.package_pass_id WHERE p.status = 'active' AND r.status IN ('requested','paid')) AS kept,
      (SELECT COALESCE(SUM(gross_egp), 0) FROM sessions WHERE settled_at IS NOT NULL) AS settled,
      (SELECT COALESCE(SUM(amount_egp), 0) FROM refunds WHERE status IN ('requested','paid')) AS refunded`).get();
    res.json({
      totals: { collectedEgp: Number(totals.collected), keptForLessonsEgp: Number(totals.kept), settledEgp: Number(totals.settled), refundedEgp: Number(totals.refunded) },
      paymentsToReview: payments.map(mapPayment),
      payouts: transfers.map((t) => ({ ...mapTransfer(t), instructorName: t.instructor_name })),
      refunds: refunds.map((r) => ({ id: r.id, studentName: r.student_name, studentPhone: r.student_phone, amountEgp: r.amount_egp, reason: r.reason, createdAt: r.created_at })),
      bankAccounts: banks.map((b) => ({ instructorId: b.instructor_id, instructorName: b.instructor_name, bankName: b.bank_name, accountHolderName: b.account_holder_name, accountNumber: b.account_number, iban: b.iban, instapayIpa: b.instapay_ipa })),
      centerEarnings: centers.map((c) => ({ centerId: c.center_id, name: c.name, settledEgp: c.owed })),
    });
  });
  api.post('/api/admin/bank-accounts/:id/verify', access.admin, async (req, res) => {
    // The reviewer approves exactly what they saw. If it changed meanwhile, nothing happens.
    const r = await db.prepare('UPDATE instructor_bank_accounts SET is_verified = 1 WHERE instructor_id = ? AND iban = ?').run(req.params.id, String(req.body?.iban ?? ''));
    if (!r.changes) throw conflict('BANK_CHANGED', 'These bank details changed. Refresh and check again.', 'تغيرت بيانات الحساب. حدّث الصفحة وراجعها مرة أخرى.');
    await audit(req.actor!, 'bank.verify', 'instructor', req.params.id);
    res.json({ success: true });
  });
  api.post('/api/admin/payouts/:id', access.admin, async (req, res) => {
    const { action, reference } = req.body ?? {};
    const step: Record<string, [string, string]> = { approve: ['requested', 'approved'], complete: ['approved', 'completed'], reject: ['requested', 'rejected'] };
    if (!step[action]) throw badRequest('Choose approve, complete or reject.');
    if (action === 'complete' && String(reference ?? '').trim().length < 4) throw badRequest('Enter the bank transfer reference.', 'أدخل الرقم المرجعي للتحويل البنكي.');
    const [from, to] = step[action];
    const r = await db.prepare(`UPDATE bank_transfers SET status = ?, handled_by = ?, reference_number = ?, completed_at = ${action === 'complete' ? 'now()' : 'NULL'} WHERE id = ? AND status = ?`).run(to, req.actor!.id, String(reference ?? '').trim().slice(0, 60), req.params.id, from);
    if (!r.changes) throw conflict('STATUS_NOT_ALLOWED', `This payout is not ${from}.`, 'حالة طلب السحب لا تسمح بهذا الإجراء.');
    await audit(req.actor!, `payout.${action}`, 'payout', req.params.id, { reference });
    const t = await db.prepare('SELECT t.*, i.provider_type FROM bank_transfers t JOIN instructors i ON i.id = t.instructor_id WHERE t.id = ?').get(req.params.id);
    const words: Record<string, [string, string]> = { approve: ['Payout approved', 'تمت الموافقة على السحب'], complete: ['Payout sent', 'تم إرسال التحويل'], reject: ['Payout not approved', 'لم تتم الموافقة على السحب'] };
    await pushNotification({ recipientRole: coachRole(t), recipientId: t.instructor_id, bookingId: t.id, eventType: 'payout_update', titleEn: words[action][0], titleAr: words[action][1], messageEn: `${t.amount_egp} EGP`, messageAr: `${t.amount_egp} ج.م` });
    res.json({ success: true, transfer: mapTransfer(t) });
  });
  api.post('/api/admin/refunds/:id', access.admin, async (req, res) => {
    const { action, reference } = req.body ?? {};
    if (!['paid', 'reject'].includes(action)) throw badRequest('Choose paid or reject.');
    if (action === 'paid' && String(reference ?? '').trim().length < 4) throw badRequest('Enter the refund transfer reference.', 'أدخل الرقم المرجعي للاسترداد.');
    await withTransaction(async () => {
      const r = await db.prepare("UPDATE refunds SET status = ?, provider_reference = ?, handled_by = ?, handled_at = now() WHERE id = ? AND status = 'requested'").run(action === 'paid' ? 'paid' : 'rejected', String(reference ?? '').slice(0, 60), req.actor!.id, req.params.id);
      if (!r.changes) throw conflict('ALREADY_REVIEWED', 'This refund was already handled.', 'تمت معالجة هذا الاسترداد بالفعل.');
      const ref = await db.prepare('SELECT r.*, s.name FROM refunds r JOIN students s ON s.id = r.student_id WHERE r.id = ?').get(req.params.id);
      if (action === 'paid') {
        await addLedgerEntry({ pass: await passById(ref.package_pass_id), type: 'PENALTY_REFUND', amountEgp: ref.amount_egp, status: 'refunded', studentName: ref.name, sessionId: ref.session_id ?? undefined, en: `${ref.amount_egp} EGP refunded to the student.`, ar: `تم رد ${ref.amount_egp} ج.م للمتدرب.` });
        await pushNotification({ recipientRole: 'student', recipientId: ref.student_id, bookingId: ref.session_id ?? undefined, eventType: 'refund_paid', titleEn: 'Refund sent', titleAr: 'تم إرسال الاسترداد', messageEn: `${ref.amount_egp} EGP`, messageAr: `${ref.amount_egp} ج.م` });
      }
      await audit(req.actor!, `refund.${action}`, 'refund', req.params.id, { reference });
    });
    res.json({ success: true });
  });
  /** Ends a package early and records the unused lessons as money to refund. */
  api.post('/api/admin/packages-sold/:id/refund', access.admin, async (req, res) => {
    const out = await withTransaction(async () => {
      const seen = await passById(req.params.id);
      if (!seen) throw notFound();
      await lock(`coach:${seen.instructor_id}`); await lock(`student:${seen.student_id}`);
      const pass = await passById(req.params.id);
      if (pass.status !== 'active') throw conflict('PACKAGE_NOT_ACTIVE', 'Only an active package can be refunded.', 'يمكن استرداد الباقات النشطة فقط.');
      const busy = await db.prepare("SELECT 1 AS x FROM sessions WHERE package_pass_id = ? AND status IN ('confirmed','requested','reschedule_requested','in_progress') LIMIT 1").get(pass.id);
      if (busy) throw conflict('LESSONS_BOOKED', 'Cancel the upcoming lessons first.', 'ألغِ الحصص القادمة أولاً.');
      const used = await db.prepare("SELECT COUNT(*) AS n FROM sessions WHERE package_pass_id = ? AND (status IN ('completed','no_show') OR credit_forfeited = 1)").get(pass.id);
      const amount = pass.total_paid_egp - Math.floor(pass.total_paid_egp / pass.total_sessions) * used.n;
      await db.prepare("UPDATE package_passes SET status = 'refunded', remaining_sessions = 0 WHERE id = ?").run(pass.id);
      const refundId = await createRefund(pass, null, amount, 'Unused lessons', 'حصص غير مستخدمة');
      await audit(req.actor!, 'package.refund', 'package_pass', pass.id, { amount });
      return { refundId, amountEgp: amount };
    });
    res.json({ success: true, ...out });
  });
}
