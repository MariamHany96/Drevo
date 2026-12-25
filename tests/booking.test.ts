import crypto from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { expireHolds, sendReminders } from '../server/jobs/worker.ts';
import { admin, as, buy, center, coach, day, db, http, lessonsOf, order, prepare, shiftLesson, slot, student } from './helpers.ts';

beforeAll(prepare);
const next = (s: any, passId: string, d: number, hour = 10, extra = {}) => as(s).post('/api/bookings/schedule-next', { packagePassId: passId, date: day(d), timeSlot: slot(hour), ...extra });

const weekday = (offset: number) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(`${day(offset)}T12:00:00`).getDay()];

describe('booking a package', () => {
  it('confirms the first lesson and leaves the rest as credit', async () => {
    const s = await student(), c = await coach();
    const r = await buy(s, order(c.id, 3, 10));
    expect(r.body.success, JSON.stringify(r.body)).toBe(true);
    const p = r.body.packagePass;
    expect([p.totalSessions, p.remainingSessions, p.completedSessions]).toEqual([5, 5, 0]);
    expect(p.sessions.map((x: any) => x.status)).toEqual(['confirmed', 'pending_booking', 'pending_booking', 'pending_booking', 'pending_booking']);
    const [l] = await lessonsOf(p.id);
    expect(new Date(l.starts_at).getHours()).toBe(10);
    expect((await as(c).get('/api/sessions')).body).toHaveLength(1);
  });

  it('two students who book the same time at the same moment: exactly one gets it', async () => {
    const c = await coach();
    const people = await Promise.all(Array.from({ length: 8 }, () => student()));
    const all = await Promise.all(people.map((s) => buy(s, order(c.id, 4, 12))));
    expect(all.filter((r) => r.body.success)).toHaveLength(1);
    for (const r of all.filter((x) => !x.body.success)) expect([r.status, r.body.code]).toEqual([409, 'SLOT_TAKEN']);
    const n = await db.prepare("SELECT COUNT(*) AS n FROM sessions WHERE instructor_id = ? AND status = 'confirmed'").get(c.id);
    expect(n.n).toBe(1);
    // The losers paid nothing and hold no package.
    expect((await db.prepare("SELECT COUNT(*) AS n FROM payments WHERE instructor_id = ? AND gateway_status = 'verified_in_escrow'").get(c.id)).n).toBe(1);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM package_passes WHERE instructor_id = ?').get(c.id)).n).toBe(1);
  });

  it('the database itself refuses an overlap, even if the application is bypassed', async () => {
    const s = await student(), s2 = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 5, 10))).body.packagePass;
    const [l] = await lessonsOf(p.id);
    await expect(
      db.prepare(`INSERT INTO sessions (id, student_id, student_name, instructor_id, instructor_name, date, time_slot, starts_at, ends_at, status, pickup_location, pickup_location_ar, transmission)
        VALUES (?, ?, 'x', ?, 'x', 'd', 't', ?::timestamptz + interval '1 hour', ?::timestamptz + interval '1 hour', 'confirmed', 'x', 'x', 'automatic')`).run(crypto.randomUUID(), s2.id, c.id, l.starts_at, l.ends_at),
    ).rejects.toMatchObject({ code: '23P01' });
  });

  it('refuses overlapping, too-close, past, far, unclear and out-of-hours times', async () => {
    const c = await coach(), s = await student();
    await buy(s, order(c.id, 6, 10));
    const tryAt = async (d: any, t: any) => (await buy(await student(), order(c.id, 6, 10, { kickoffSlot: { date: d, time: t } }))).body.code;
    expect(await tryAt(day(6), slot(11))).toBe('SLOT_TAKEN');
    expect(await tryAt(day(6), slot(12))).toBe('TRANSIT_BUFFER');
    expect(await tryAt(day(-1), slot(10))).toBe('LESSON_IN_PAST');
    expect(await tryAt(day(200), slot(10))).toBe('LESSON_TOO_FAR');
    expect(await tryAt('someday', slot(10))).toBe('INVALID_LESSON_TIME');
    expect(await tryAt(day(8), 'whenever')).toBe('INVALID_LESSON_TIME');
    expect(await tryAt('2027-02-30', slot(10))).toBe('INVALID_LESSON_TIME');
    const early = await coach({ hours: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => ({ day: d, dayAr: d, enabled: true, startTime: '08:00', endTime: '16:00', shifts: ['morning'] })) });
    expect((await buy(await student(), order(early.id, 6, 20))).body.code).toBe('INSTRUCTOR_UNAVAILABLE');
    expect((await buy(await student(), order(early.id, 6, 10))).body.success).toBe(true);
  });

  it('refuses coaches who are pending, suspended, or in a suspended centre', async () => {
    const k = await center({ status: 'suspended' });
    for (const c of [await coach({ status: 'pending' }), await coach({ status: 'suspended' }), await coach({ centerId: k.id })]) {
      expect((await buy(await student(), order(c.id))).body.code).toBe('COACH_UNAVAILABLE');
    }
    expect((await buy(await student(), order('nobody'))).status).toBe(409);
  });

  it('shows a booked time as busy, without saying who booked it', async () => {
    const c = await coach(), s = await student('Private Person');
    await buy(s, order(c.id, 7, 10));
    const r = await http().get(`/api/instructors/${c.id}/availability-check`);
    expect(r.body.bookedSessions).toHaveLength(1);
    expect(JSON.stringify(r.body)).not.toContain('Private');
  });
});

describe('later lessons', () => {
  it('request, confirm, and one lesson a day', async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    expect((await next(s, p.id, 3, 16)).body.code).toBe('SAME_DAY_LIMIT');
    const r = await next(s, p.id, 5);
    expect([r.body.status, r.body.sessionNumber]).toEqual(['requested', 2]);
    const waiting = (await as(c).get('/api/next-slot-requests')).body;
    expect(waiting).toHaveLength(1);
    expect((await as(await coach()).post('/api/bookings/respond-next-slot', { packagePassId: p.id, sessionNumber: 2, action: 'confirm' })).status).toBe(403);
    expect((await as(s).post('/api/bookings/respond-next-slot', { packagePassId: p.id, sessionNumber: 2, action: 'confirm' })).status).toBe(403);
    expect((await as(c).post('/api/bookings/respond-next-slot', { packagePassId: p.id, sessionNumber: 2, action: 'confirm' })).body.status).toBe('confirmed');
    expect((await as(s).get('/api/package-pass')).body.sessions[1].status).toBe('confirmed');
  });
  it('a declined request returns the credit', async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    await next(s, p.id, 5);
    await as(c).post('/api/bookings/respond-next-slot', { packagePassId: p.id, sessionNumber: 2, action: 'decline', reason: 'Car service' });
    expect((await as(s).get('/api/package-pass')).body.sessions[1].status).toBe('pending_booking');
    expect((await next(s, p.id, 5)).body.success).toBe(true);
  });
  it('several lessons at once are all saved or none is', async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    await buy(await student(), order(c.id, 6, 10));
    const slots = (days: number[]) => days.map((d, i) => ({ sessionNumber: i + 2, date: day(d), time: slot(10) }));
    const bad = await as(s).post('/api/bookings/atomic-package', { packagePassId: p.id, slots: slots([5, 6, 7]) });
    expect(bad.body.success).toBe(false);
    expect(await lessonsOf(p.id)).toHaveLength(1);
    const ok = await as(s).post('/api/bookings/atomic-package', { packagePassId: p.id, slots: slots([5, 7, 9]) });
    expect(ok.body.success, JSON.stringify(ok.body)).toBe(true);
    expect(await lessonsOf(p.id)).toHaveLength(4);
  });
  it('cannot use more lessons than were bought, even with parallel taps', async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    const rs = await Promise.all([5, 6, 7, 8, 9, 10, 11].map((d) => next(s, p.id, d)));
    expect(rs.filter((r) => r.body.success)).toHaveLength(4);
    expect((await lessonsOf(p.id)).length).toBe(5);
  });
  it('another student cannot book from this package', async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    expect((await next(await student(), p.id, 5)).status).toBe(404);
  });
  it('a request nobody answers expires and the credit comes back', async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    const r = await next(s, p.id, 5);
    await db.prepare("UPDATE sessions SET hold_expires_at = now() - interval '1 minute' WHERE id = ?").run(r.body.sessionId);
    await expireHolds();
    expect((await as(s).get('/api/package-pass')).body.sessions[1].status).toBe('pending_booking');
  });
});

describe('cancelling and moving', () => {
  const booked = async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass;
    return { s, c, p, id: p.sessions[0].sessionId as string };
  };
  it('more than 6 hours before: free, and the time is open again', async () => {
    const { s, c, id } = await booked();
    const r = await as(s).post(`/api/sessions/${id}/student-cancel`, { reason: 'Travel' });
    expect([r.body.creditRestored, r.body.packagePass.remainingSessions]).toEqual([true, 5]);
    expect((await buy(await student(), order(c.id, 3, 10))).body.success).toBe(true);
    expect((await as(s).post(`/api/sessions/${id}/student-cancel`)).body.code).toBe('STATUS_NOT_ALLOWED');
  });
  it('2 to 6 hours before: half is refunded, half goes to the coach, and the app cannot change the clock', async () => {
    const { s, c, p, id } = await booked();
    await shiftLesson(id, 240);
    const r = await as(s).post(`/api/sessions/${id}/student-cancel`, { date: day(30), timeSlot: slot(10) });
    expect([r.body.creditRestored, r.body.refundRequestedEgp, r.body.packagePass.remainingSessions]).toEqual([false, 320, 4]);
    expect((await db.prepare('SELECT amount_egp, status FROM refunds WHERE package_pass_id = ?').all(p.id))).toEqual([{ amount_egp: 320, status: 'requested' }]);
    expect((await as(c).get(`/api/instructors/${c.id}/earnings`)).body.availableBalanceEgp).toBe(320);
  });
  it('less than 2 hours before: locked', async () => {
    const { s, id } = await booked();
    await shiftLesson(id, 60);
    expect((await as(s).post(`/api/sessions/${id}/student-cancel`)).body.code).toBe('CANCELLATION_LOCKED');
  });
  it('a new time needs the coach; until then the old time stays reserved', async () => {
    const { s, c, id } = await booked();
    const move = (d: number) => as(s).post(`/api/sessions/${id}/student-reschedule`, { newDate: day(d), newTime: slot(14) });
    expect((await move(6)).body.success).toBe(true);
    expect((await buy(await student(), order(c.id, 3, 10))).body.success).toBe(false);
    await as(c).post('/api/bookings/respond-next-slot', { sessionId: id, action: 'decline' });
    expect((await as(s).get('/api/sessions')).body[0]).toMatchObject({ status: 'confirmed' });
    expect(new Date((await as(s).get('/api/sessions')).body[0].startsAt).getHours()).toBe(10);
    await move(7);
    await as(c).post('/api/bookings/respond-next-slot', { sessionId: id, action: 'confirm' });
    expect(new Date((await as(s).get('/api/sessions')).body[0].startsAt).getHours()).toBe(14);
    expect((await buy(await student(), order(c.id, 3, 10))).body.success).toBe(true);
  });
  it('a coach cancellation returns the credit; the fine is set by the server and can be waived once', async () => {
    const { s, c, id } = await booked();
    const r = await as(c).post('/api/sessions/cancel-reject', { record: { sessionId: id, reasonCategory: 'unexcused_conflict', reasonDescription: 'Busy', penaltyAppliedEgp: 0, studentCompensationEgp: 99999 } });
    expect([r.body.penaltyAppliedEgp, r.body.studentCompensationEgp]).toEqual([150, 150]);
    expect((await as(s).get('/api/package-pass')).body.sessions[0].status).toBe('pending_booking');
    const a = await admin();
    expect((await as(a).post(`/api/cancellations/${r.body.rejectionId}/review`, { action: 'waive_fine' })).status).toBe(200);
    expect((await as(a).post(`/api/cancellations/${r.body.rejectionId}/review`, { action: 'waive_fine' })).status).toBe(409);
    expect((await db.prepare('SELECT penalty_fines_total_egp AS f FROM instructors WHERE id = ?').get(c.id)).f).toBe(0);
  });
});

describe('lesson status', () => {
  it('only allowed steps, at sensible times, and the coach is paid once', async () => {
    const s = await student(), c = await coach();
    const p = (await buy(s, order(c.id, 3, 10))).body.packagePass, id = p.sessions[0].sessionId;
    const set = (status: string) => as(c).post(`/api/sessions/${id}/update-status`, { status });
    expect((await set('completed')).body.code).toBe('TOO_EARLY');
    expect((await set('in_progress')).body.code).toBe('TOO_EARLY');
    expect((await set('requested')).body.code).toBe('STATUS_NOT_ALLOWED');
    expect((await set('paid')).body.code).toBe('STATUS_NOT_ALLOWED');
    await shiftLesson(id, -115);
    expect((await set('in_progress')).body.status).toBe('in_progress');
    const both = await Promise.all([set('completed'), set('completed'), set('completed')]);
    expect(both.every((r) => r.status === 200)).toBe(true);
    expect((await set('confirmed')).body.code).toBe('STATUS_NOT_ALLOWED');
    const settled = await db.prepare("SELECT amount_egp FROM escrow_ledger WHERE session_id = ? AND entry_type = 'SESSION_SETTLED'").all(id);
    expect(settled).toEqual([{ amount_egp: 640 }]);
    const e = (await as(c).get(`/api/instructors/${c.id}/earnings`)).body;
    expect([e.completedGrossEgp, e.platformCommissionCollectedEgp, e.completedNetEarnedEgp]).toEqual([640, 96, 544]);
    const pass = (await as(s).get('/api/package-pass')).body;
    expect([pass.completedSessions, pass.remainingSessions, pass.activeSessionIndex]).toEqual([1, 4, 1]);
    const history = (await as(s).get(`/api/sessions/${id}/history`)).body.map((h: any) => h.to);
    expect(history).toEqual(['held', 'confirmed', 'in_progress', 'completed']);
  });
  it('a no-show can be recorded only after 15 minutes', async () => {
    const s = await student(), c = await coach();
    const id = (await buy(s, order(c.id, 3, 10))).body.packagePass.sessions[0].sessionId;
    await shiftLesson(id, -5);
    expect((await as(c).post(`/api/sessions/${id}/update-status`, { status: 'no_show' })).body.code).toBe('TOO_EARLY');
    await shiftLesson(id, -20);
    expect((await as(c).post(`/api/sessions/${id}/update-status`, { status: 'no_show' })).body.status).toBe('no_show');
  });
  it('one rating per completed lesson, from its own student', async () => {
    const s = await student(), c = await coach();
    const id = (await buy(s, order(c.id, 3, 10))).body.packagePass.sessions[0].sessionId;
    const rate = (who: any, rating: number) => as(who).post(`/api/instructors/${c.id}/ratings`, { sessionId: id, rating });
    expect((await rate(s, 5)).body.code).toBe('LESSON_NOT_COMPLETED');
    await shiftLesson(id, -115);
    await as(c).post(`/api/sessions/${id}/update-status`, { status: 'completed' });
    expect((await rate(await student(), 1)).status).toBe(409);
    expect((await rate(s, 9)).status).toBe(400);
    await rate(s, 5);
    expect((await rate(s, 3)).body).toMatchObject({ newAverageRating: 3, newReviewsCount: 1 });
  });
  it('reminders are sent once', async () => {
    const s = await student(), c = await coach();
    const id = (await buy(s, order(c.id, 3, 10))).body.packagePass.sessions[0].sessionId;
    await shiftLesson(id, 23 * 60);
    await sendReminders(); await sendReminders();
    expect((await db.prepare("SELECT COUNT(*) AS n FROM partner_notifications WHERE booking_id = ? AND event_type = 'lesson_reminder' AND recipient_role = 'student'").get(id)).n).toBe(1);
  });
});

describe('open times', () => {
  const times = async (c: { id: string }, d: number) => (await http().get(`/api/instructors/${c.id}/open-times?date=${day(d)}&duration=120`)).body.times as Array<{ label: string; open: boolean; reason?: string }>;
  it('list only what the server accepts: days off and booked times are closed', async () => {
    const HOURS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => ({ day: d, dayAr: d, enabled: d !== weekday(3), startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] }));
    const c = await coach({ hours: HOURS }), s = await student();
    expect((await times(c, 3)).every((t) => !t.open && t.reason === 'off')).toBe(true);
    const first = (await times(c, 4)).find((t) => t.open)!;
    const r = await buy(s, { packageId: 'pkg-foundation', instructorId: c.id, paymentMethod: 'paymob_card', kickoffSlot: { date: day(4), time: first.label } });
    expect(r.body.success, JSON.stringify(r.body)).toBe(true);
    expect((await times(c, 4)).find((t) => t.label === first.label)).toMatchObject({ open: false, reason: 'taken' });
  });
  it('every open time can really be booked', async () => {
    for (const t of (await times(await coach(), 5)).filter((x) => x.open).slice(0, 4)) {
      const c = await coach(), s = await student();
      const r = await buy(s, { packageId: 'pkg-foundation', instructorId: c.id, paymentMethod: 'paymob_card', kickoffSlot: { date: day(5), time: t.label } });
      expect(r.body.success, `${t.label} ${JSON.stringify(r.body)}`).toBe(true);
    }
  });
  it('refuses an unclear date', async () => {
    expect((await http().get(`/api/instructors/${(await coach()).id}/open-times?date=tomorrow`)).status).toBe(400);
  });
});

describe('skill marks', () => {
  it('are saved by the coach at completion, and unknown skills or marks are dropped', async () => {
    const c = await coach(), s = await student();
    const id = (await buy(s, order(c.id))).body.packagePass.sessions[0].sessionId;
    await shiftLesson(id, -110);
    expect((await as(s).post(`/api/sessions/${id}/update-status`, { status: 'completed', skillScores: { 'sk-1': 5 } })).status).toBe(403);
    const r = await as(c).post(`/api/sessions/${id}/update-status`, { status: 'completed', skillScores: { 'sk-1': 4, 'sk-2': 9, 'made-up': 5, 'sk-3': '5' } });
    expect(r.body.success, JSON.stringify(r.body)).toBe(true);
    expect((await as(s).get('/api/sessions')).body.find((l: any) => l.id === id).skillScores).toEqual({ 'sk-1': 4 });
  });
});

describe('training centre requests', () => {
  const ask = (s: any, extra = {}) => as(s).post('/api/center-requests', { broadcast: true, packageId: 'pkg-foundation', locationArea: 'Maadi & Degla', locationAreaAr: 'المعادي ودجلة', transmission: 'automatic', preferredDate: day(4), preferredTime: slot(10), amountEgp: 1, studentId: 'someone-else', ...extra });
  it('first partner to accept wins, then the student pays before anything is booked', async () => {
    const [ka, kb, s] = [await center(), await center(), await student()];
    const [da, dbb] = [await coach({ centerId: ka.id }), await coach({ centerId: kb.id })];
    const r = await ask(s);
    expect(r.body.success, JSON.stringify(r.body)).toBe(true);
    expect(r.body.request.studentId).toBe(s.id);
    const mine = async (k: any) => (await as(k).get('/api/center-requests')).body.find((x: any) => x.studentId === s.id);
    const [qa, qb] = [await mine(ka), await mine(kb)];
    expect((await as(kb).post(`/api/center-requests/${qa.id}/respond`, { action: 'accept' })).status).toBe(403);
    const both = await Promise.all([as(ka).post(`/api/center-requests/${qa.id}/respond`, { action: 'accept' }), as(kb).post(`/api/center-requests/${qb.id}/respond`, { action: 'accept' })]);
    expect(both.map((x) => x.status).sort()).toEqual([200, 409]);
    const [k1, q1, d1] = both[0].status === 200 ? [ka, qa, da] : [kb, qb, dbb];
    const slots = [{ slotId: 'a', date: day(4), timeSlot: slot(10), confirmedAvailable: true }];
    const prop = await as(k1).post(`/api/center-requests/${q1.id}/propose-drivers`, { proposals: [{ driverId: d1.id, confirmedSlots: slots }] });
    expect(prop.status, JSON.stringify(prop.body)).toBe(200);
    const pick = await as(s).post(`/api/center-requests/${q1.id}/select-driver`, { driverId: d1.id, slotId: 'a' });
    expect(pick.body.requiresPayment).toBe(true);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE student_id = ?').get(s.id)).n).toBe(0);
    const paid = await buy(s, { packageId: 'x', instructorId: d1.id, paymentMethod: 'paymob_card', priceEgp: 1, centerRequestMatch: { requestId: q1.id, slotId: 'a' } });
    expect(paid.body.success, JSON.stringify(paid.body)).toBe(true);
    expect(paid.body.payment.amountEgp).toBe(prop.body.request.amountEgp);
    const after = await mine(k1);
    expect([after.status, after.packagePassId]).toEqual(['confirmed', paid.body.packagePass.id]);
    expect((await as(k1).get(`/api/centers/${k1.id}/bookings`)).body).toHaveLength(1);
    // The centre keeps its own price; the platform keeps the mark-up.
    const [l] = await lessonsOf(paid.body.packagePass.id);
    expect(l.commission_egp / l.gross_egp).toBeCloseTo(1 - 1 / 1.15, 2);
  });
  it('a student cannot pay for a coach or time that was not offered', async () => {
    const k = await center(), s = await student(), d = await coach({ centerId: k.id }), other = await coach({ centerId: k.id });
    const r = await ask(s, { broadcast: false, centerId: k.id });
    const id = r.body.request.id;
    const pay = (coachId: string, slotId: string) => buy(s, { packageId: 'x', instructorId: coachId, paymentMethod: 'paymob_card', centerRequestMatch: { requestId: id, slotId } });
    expect((await pay(d.id, 'a')).body.code).toBe('REQUEST_NOT_READY');
    await as(k).post(`/api/center-requests/${id}/propose-drivers`, { proposals: [{ driverId: d.id, confirmedSlots: [{ slotId: 'a', date: day(4), timeSlot: slot(10), confirmedAvailable: true }] }] });
    expect((await pay(other.id, 'a')).body.code).toBe('SLOT_NOT_OFFERED');
    expect((await pay(d.id, 'zzz')).body.code).toBe('SLOT_NOT_OFFERED');
    expect((await as(s).post(`/api/center-requests/${id}/status`, { status: 'cancelled' })).status).toBe(200);
    expect((await pay(d.id, 'a')).body.code).toBe('REQUEST_NOT_READY');
  });
  it('an independent coach answers only as themselves', async () => {
    const s = await student(), c1 = await coach(), c2 = await coach({ status: 'pending' });
    await ask(s);
    // The list hides who the student is, so the test finds its own request in the database.
    const row = await db.prepare("SELECT id FROM center_booking_requests WHERE student_id = ? AND provider_type = 'independent'").get(s.id);
    const open = (await as(c1).get(`/api/drivers/${c1.id}/open-requests`)).body.find((x: any) => x.id === row.id);
    expect((await as(c2).post(`/api/driver-requests/${open.id}/respond`, { action: 'accept', driverId: c1.id })).status).toBe(403);
    const ok = await as(c1).post(`/api/driver-requests/${open.id}/respond`, { action: 'accept', driverId: 'someone' });
    expect(ok.body.request.proposedDrivers[0].driverId).toBe(c1.id);
  });
});
