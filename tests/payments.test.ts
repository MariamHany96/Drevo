import crypto from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { reconcilePayments } from '../server/jobs/worker.ts';
import { activateOrder, applyProviderEvent } from '../server/services/payments.ts';
import { withTransaction } from '../server/db/client.ts';
import { admin, as, buy, center, coach, day, db, http, lessonsOf, order, prepare, shiftLesson, slot, student } from './helpers.ts';

beforeAll(prepare);
const BANK = { bankName: 'Commercial International Bank (CIB)', accountHolderName: 'Karim Adel', accountNumber: '100049123891', iban: 'EG380010001800000004912389100', instapayIpa: '' };

/** An order waiting for the gateway, as it looks in live mode after the payment page opens. */
async function waiting(c: any, d: number, hour = 10) {
  const s = await student();
  const r = await buy(s, order(c.id, d, hour, { paymentMethod: 'instapay', instapayReference: crypto.randomUUID().slice(0, 12) }));
  await db.prepare("UPDATE payments SET payment_method = 'paymob_card', gateway_status = 'pending_gateway', gateway_mode = 'live_paymob', instapay_reference = NULL WHERE id = ?").run(r.body.payment.id);
  return { s, id: r.body.payment.id as string, amount: r.body.payment.amountEgp as number };
}
function paymob(paymentId: string, amount: number, over: Record<string, unknown> = {}) {
  const o: any = { amount_cents: amount * 100, created_at: '2026-12-01', currency: 'EGP', error_occured: false, has_parent_transaction: false, id: crypto.randomInt(1e9), integration_id: 1, is_3d_secure: true, is_auth: false, is_capture: false, is_refunded: false, is_standalone_payment: true, is_voided: false, order: { id: 5, merchant_order_id: paymentId }, owner: 1, pending: false, source_data: { pan: '2346', sub_type: 'Visa', type: 'card' }, success: true, ...over };
  const raw = [o.amount_cents, o.created_at, o.currency, o.error_occured, o.has_parent_transaction, o.id, o.integration_id, o.is_3d_secure, o.is_auth, o.is_capture, o.is_refunded, o.is_standalone_payment, o.is_voided, o.order.id, o.owner, o.pending, o.source_data.pan, o.source_data.sub_type, o.source_data.type, o.success].join('');
  const hmac = crypto.createHmac('sha512', 'test-hmac').update(raw).digest('hex');
  return { obj: o, hmac, send: (h = hmac) => http().post(`/api/payments/paymob-webhook?hmac=${h}`).send({ obj: o }) };
}
const statusOf = async (id: string) => (await db.prepare('SELECT gateway_status AS s FROM payments WHERE id = ?').get(id)).s;

describe('checkout', () => {
  it('an empty InstaPay reference from another method never blocks the next payment', async () => {
    for (let i = 0; i < 2; i++) {
      const r = await buy(await student(), order((await coach()).id, 3, 10, { instapayReference: '' }));
      expect(r.body.success, JSON.stringify(r.body)).toBe(true);
    }
  });
  it('uses the price from the database, not from the app', async () => {
    const s = await student(), c = await coach();
    const r = await buy(s, order(c.id, 3, 10, { priceEgp: 1, hours: 500, studentId: 'x', cardDetails: { cardNumber: '4111111111111111', cvv: '123' } }));
    expect([r.body.payment.amountEgp, r.body.payment.studentId, r.body.packagePass.totalSessions]).toEqual([3200, s.id, 5]);
    expect(JSON.stringify(await db.prepare('SELECT * FROM payments WHERE id = ?').get(r.body.payment.id))).not.toContain('4111');
  });
  it('the same tap sent twice creates one payment', async () => {
    const s = await student(), c = await coach(), key = crypto.randomUUID();
    const rs = await Promise.all([1, 2, 3].map(() => buy(s, order(c.id), key)));
    expect(new Set(rs.map((r) => r.body.payment?.id)).size, JSON.stringify(rs.map((r) => r.body))).toBe(1);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM payments WHERE student_id = ?').get(s.id)).n).toBe(1);
    expect((await http().post('/api/payments/process').set('Authorization', `Bearer ${s.token}`).send(order(c.id))).status).toBe(400);
  });
  it('lesson parts always add up to the price', async () => {
    const c = await coach();
    await db.prepare("INSERT INTO packages (id, title, title_ar, hours, price_egp, target_lessons) VALUES ('odd', 'Odd', 'Odd', 6, 1000, 3) ON CONFLICT DO NOTHING").run();
    const s = await student();
    const p = (await buy(s, order(c.id, 3, 10, { packageId: 'odd' }))).body.packagePass;
    await as(s).post('/api/bookings/atomic-package', { packagePassId: p.id, slots: [{ sessionNumber: 2, date: day(5), time: slot(10) }, { sessionNumber: 3, date: day(7), time: slot(10) }] });
    const ls = await lessonsOf(p.id);
    expect(ls.map((l) => l.gross_egp)).toEqual([333, 333, 334]);
    expect(ls.every((l) => l.gross_egp === l.commission_egp + l.earnings_egp)).toBe(true);
  });
});

describe('Paymob messages', () => {
  it('a signed success activates the package once, however often it is repeated', async () => {
    const c = await coach(), w = await waiting(c, 3);
    const m = paymob(w.id, w.amount);
    const rs = await Promise.all([m.send(), m.send(), m.send()]);
    expect(rs.map((r) => r.body.outcome).sort()).toEqual(['duplicate', 'duplicate', 'paid']);
    expect((await paymob(w.id, w.amount).send()).status).toBe(200); // a second transaction id for the same order
    const p = (await as(w.s).get('/api/package-pass')).body;
    expect([p.status, p.sessions[0].status]).toEqual(['active', 'confirmed']);
    expect((await db.prepare("SELECT COUNT(*) AS n FROM escrow_ledger WHERE payment_id = ? AND entry_type = 'ESCROW_HOLD'").get(w.id)).n).toBe(1);
  });
  it('refuses a missing or wrong signature', async () => {
    const w = await waiting(await coach(), 3), m = paymob(w.id, w.amount);
    expect((await m.send('')).status).toBe(401);
    expect((await m.send('ab'.repeat(64))).status).toBe(401);
    expect(await statusOf(w.id)).toBe('pending_gateway');
  });
  it('wrong amount, wrong currency, pending, declined and refund messages never activate', async () => {
    const w = await waiting(await coach(), 3);
    const outcome = async (o: Record<string, unknown>, amount = w.amount) => (await paymob(w.id, amount, o).send()).body.outcome;
    expect(await outcome({}, 1)).toBe('amount_mismatch');
    expect(await outcome({ currency: 'USD' })).toBe('amount_mismatch');
    expect(await outcome({ pending: true, success: false })).toBe('pending');
    expect(await outcome({ success: false })).toBe('failed');
    expect(await outcome({ is_refunded: true })).toBe('refund_notice');
    expect(await statusOf(w.id)).toBe('pending_gateway');
    expect(await outcome({})).toBe('paid'); // the student tried another card
  });
  it('a late payment whose time was taken keeps the credit', async () => {
    const c = await coach(), w = await waiting(c, 3);
    expect((await buy(await student(), order(c.id, 3, 10))).body.success).toBe(true);
    await paymob(w.id, w.amount).send();
    const p = (await as(w.s).get('/api/package-pass')).body;
    expect([p.status, p.remainingSessions, p.sessions[0].status]).toEqual(['active', 5, 'pending_booking']);
  });
  it('a payment that arrives after the order expired is still honoured', async () => {
    const w = await waiting(await coach(), 3);
    await db.prepare("UPDATE payments SET expires_at = now() - interval '1 minute', gateway_mode = 'other' WHERE id = ?").run(w.id);
    await reconcilePayments();
    expect(await statusOf(w.id)).toBe('expired');
    await paymob(w.id, w.amount).send();
    expect((await as(w.s).get('/api/package-pass')).body.status).toBe('active');
  });
});

describe('Fawry messages', () => {
  it('checks the signature, then activates', async () => {
    const w = await waiting(await coach(), 3);
    const n: any = { fawryRefNumber: '970177', merchantRefNumber: w.id, paymentAmount: w.amount, orderAmount: w.amount, orderStatus: 'PAID', paymentMethod: 'PAYATFAWRY', paymentRefrenceNumber: '99' };
    const sign = (x: any) => crypto.createHash('sha256').update(`${x.fawryRefNumber}${x.merchantRefNumber}${x.paymentAmount.toFixed(2)}${x.orderAmount.toFixed(2)}${x.orderStatus}${x.paymentMethod}${x.paymentRefrenceNumber}test-fawry`).digest('hex');
    expect((await http().post('/api/payments/fawry-webhook').send({ ...n, messageSignature: 'aa' })).status).toBe(401);
    expect((await http().post('/api/payments/fawry-webhook').send({ ...n, messageSignature: sign(n) })).body.outcome).toBe('paid');
  });
});

describe('InstaPay', () => {
  it('waits for a person, and a reference works once', async () => {
    const c = await coach(), s = await student(), a = await admin(), ref = crypto.randomUUID().slice(0, 12);
    const r = await buy(s, order(c.id, 3, 10, { paymentMethod: 'instapay', instapayReference: ref }));
    expect([r.body.gatewayStatus, r.body.packagePass]).toEqual(['awaiting_review', undefined]);
    expect((await as(s).get('/api/package-pass')).body).toBeNull();
    expect((await buy(await student(), order(c.id, 4, 10, { paymentMethod: 'instapay', instapayReference: ref.toUpperCase() }))).body.code).toBe('REFERENCE_USED');
    expect((await as(s).post(`/api/admin/payments/${r.body.payment.id}/confirm`)).status).toBe(403);
    expect((await as(a).get('/api/admin/finance')).body.paymentsToReview.map((p: any) => p.id)).toContain(r.body.payment.id);
    expect((await as(a).post(`/api/admin/payments/${r.body.payment.id}/confirm`)).status).toBe(200);
    expect((await as(a).post(`/api/admin/payments/${r.body.payment.id}/confirm`)).status).toBe(409);
    expect((await as(s).get('/api/package-pass')).body.status).toBe('active');
  });
  it('the finance totals add up to the money collected', async () => {
    const r = await buy(await student(), order((await coach()).id, 4, 10));
    expect(r.body.success).toBe(true);
    const { totals } = (await as(await admin()).get('/api/admin/finance')).body;
    expect(totals.collectedEgp).toBeGreaterThan(0);
    expect(totals.keptForLessonsEgp + totals.settledEgp + totals.refundedEgp).toBeCloseTo(totals.collectedEgp, 2);
  });
  it('a rejected transfer opens nothing', async () => {
    const c = await coach(), s = await student(), a = await admin();
    const r = await buy(s, order(c.id, 3, 10, { paymentMethod: 'instapay', instapayReference: 'WRONG-REF-1' }));
    await as(a).post(`/api/admin/payments/${r.body.payment.id}/reject`);
    expect(await statusOf(r.body.payment.id)).toBe('failed');
    expect((await as(s).get('/api/package-pass')).body).toBeNull();
  });
});

describe('failures', () => {
  it('an error in the middle of activation leaves nothing half done', async () => {
    const w = await waiting(await coach(), 3);
    await expect(withTransaction(async () => { await activateOrder(w.id, null); throw new Error('power cut'); })).rejects.toThrow('power cut');
    expect(await statusOf(w.id)).toBe('pending_gateway');
    expect((await db.prepare('SELECT COUNT(*) AS n FROM escrow_ledger WHERE payment_id = ?').get(w.id)).n).toBe(0);
    expect(await activateOrder(w.id, null)).toEqual({ activated: true });
  });
  it('an unknown order is recorded and ignored', async () => {
    expect(await applyProviderEvent({ provider: 'paymob', eventId: 'e1', paymentId: 'nope', amountEgp: 5, currency: 'EGP', paid: true, failed: false })).toBe('unknown_payment');
  });
  it('money history cannot be edited or deleted', async () => {
    await expect(db.prepare('UPDATE escrow_ledger SET amount_egp = 0').run()).rejects.toMatchObject({ code: '42501' });
    await expect(db.prepare('DELETE FROM escrow_ledger').run()).rejects.toMatchObject({ code: '42501' });
  });
});

describe('payouts', () => {
  it('needs a checked bank account and enough balance; nothing is called sent until an admin records it', async () => {
    const c = await coach(), s = await student(), a = await admin();
    const id = (await buy(s, order(c.id, 3, 10))).body.packagePass.sessions[0].sessionId;
    const ask = (amountEgp: number) => as(c).post(`/api/instructors/${c.id}/payout`, { amountEgp, iban: 'EG000000000000000000000000000' });
    await shiftLesson(id, -115);
    await as(c).post(`/api/sessions/${id}/update-status`, { status: 'completed' });
    expect((await ask(100)).body.code).toBe('NO_BANK_ACCOUNT');
    expect((await as(c).post(`/api/instructors/${c.id}/bank-account`, BANK)).status).toBe(200);
    expect((await ask(100)).body.code).toBe('BANK_NOT_VERIFIED');
    expect((await as(a).post(`/api/admin/bank-accounts/${c.id}/verify`, { iban: 'other' })).status).toBe(409);
    expect((await as(a).post(`/api/admin/bank-accounts/${c.id}/verify`, { iban: BANK.iban })).status).toBe(200);
    expect((await ask(545)).body.code).toBe('NOT_ENOUGH_BALANCE');
    const many = await Promise.all([ask(300), ask(300), ask(300)]);
    expect(many.filter((r) => r.body.success)).toHaveLength(1);
    const t = many.find((r) => r.body.success)!.body.transfer;
    expect([t.status, t.iban]).toEqual(['requested', BANK.iban]);
    const step = (action: string, reference?: string) => as(a).post(`/api/admin/payouts/${t.id}`, { action, reference });
    expect((await step('complete', 'REF-1')).status).toBe(409);
    expect((await step('approve')).status).toBe(200);
    expect((await step('complete')).status).toBe(400);
    expect((await step('complete', 'REF-1')).body.transfer.status).toBe('completed');
    await as(c).post(`/api/instructors/${c.id}/bank-account`, BANK);
    expect((await ask(100)).body.code).toBe('BANK_NOT_VERIFIED');
  });
  it('a centre coach is paid by the centre', async () => {
    const c = await coach({ centerId: (await center()).id });
    expect((await as(c).post(`/api/instructors/${c.id}/payout`, { amountEgp: 100 })).body.code).toBe('PAID_BY_CENTER');
  });
  it('an unused package can be refunded once by an admin', async () => {
    const c = await coach(), s = await student(), a = await admin();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    const refund = () => as(a).post(`/api/admin/packages-sold/${p.id}/refund`);
    expect((await refund()).body.code).toBe('LESSONS_BOOKED');
    await as(s).post(`/api/sessions/${p.sessions[0].sessionId}/student-cancel`);
    expect((await refund()).body.amountEgp).toBe(3200);
    expect((await refund()).status).toBe(409);
  });
});
