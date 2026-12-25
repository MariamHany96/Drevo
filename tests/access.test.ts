import { beforeAll, describe, expect, it } from 'vitest';
import { admin, as, built, buy, center, coach, day, db, http, order, prepare, slot, student } from './helpers.ts';

beforeAll(prepare);

/** Every route anyone on the internet may call. Adding one here should be a deliberate decision. */
const PUBLIC = [
  'GET /api/health', 'GET /api/health/ready', 'POST /api/auth/check-phone', 'POST /api/sms/send-otp', 'POST /api/sms/verify-otp', 'POST /api/admin/auth/login',
  'POST /api/center/auth/login', 'POST /api/center/auth/logout', 'GET /api/notifications/stream', 'GET /api/instructors/:id/ratings', 'GET /api/platform-settings',
  'GET /api/instructors', 'GET /api/recommendations', 'GET /api/instructors/:id', 'GET /api/instructors/:id/packages', 'GET /api/packages', 'POST /api/centers/register',
  'GET /api/centers', 'GET /api/centers/:id', 'GET /api/instructors/:id/availability-check', 'GET /api/instructors/:id/open-times', 'GET /api/payments/capabilities', 'POST /api/payments/paymob-webhook',
  'POST /api/payments/fawry-webhook', 'GET /api/theory/signs', 'GET /api/theory/sign-recognition/quiz', 'POST /api/theory/sign-recognition/check', 'GET /api/theory/questions',
].sort();

describe('access rules', () => {
  it('only the listed routes are public', () => {
    expect(built.api.routes.filter((r) => r.access === 'public').map((r) => `${r.method} ${r.path}`).sort()).toEqual(PUBLIC);
  });
  it('every other route refuses a visitor who is not signed in', async () => {
    for (const r of built.api.routes.filter((x) => x.access !== 'public')) {
      const res = await (http() as any)[r.method.toLowerCase()](r.path.replace(/:\w+/g, 'x'));
      expect(res.status, `${r.method} ${r.path}`).toBe(401);
    }
  });
  it('every admin route refuses students, coaches and centres', async () => {
    const people = [await student(), await coach(), await center()];
    for (const r of built.api.routes.filter((x) => x.access === 'admin')) {
      for (const p of people) {
        const res = await (http() as any)[r.method.toLowerCase()](r.path.replace(/:\w+/g, 'x')).set('Authorization', `Bearer ${p.token}`);
        expect(res.status, `${r.method} ${r.path}`).toBe(403);
      }
    }
  });
  it('ignores the old role headers', async () => {
    const res = await http().get('/api/students').set('x-actor-role', 'admin').set('x-center-id', 'c').set('x-driver-id', 'd');
    expect(res.status).toBe(401);
  });
  it('the removed dangerous routes are gone', async () => {
    const a = await admin();
    for (const [m, p] of [['post', '/api/admin/reset-empty'], ['get', '/api/db/tables'], ['get', '/api/db/tables/students'], ['post', '/api/ledger/record'], ['post', '/api/package-pass'], ['delete', '/api/package-pass'], ['delete', '/api/instructors'], ['get', '/api/sms/status']] as const) {
      const res = await (http() as any)[m](p).set('Authorization', `Bearer ${a.token}`);
      expect([404, 405], `${m} ${p}`).toContain(res.status);
    }
  });
});

describe('people see only their own data', () => {
  it('a student cannot read or change another student\'s booking, payment, chat or lesson', async () => {
    const [owner, other, c] = [await student(), await student('Sara Ali'), await coach()];
    const res = await buy(owner, order(c.id, 5, 10));
    expect(res.body.success).toBe(true);
    const lesson = res.body.packagePass.sessions[0].sessionId, pay = res.body.payment.id, pass = res.body.packagePass.id;
    expect((await as(other).get(`/api/payments/${pay}/status`)).status).toBe(404);
    expect((await as(other).get('/api/payments')).body).toEqual([]);
    expect((await as(other).get('/api/package-pass')).body).toBeNull();
    expect((await as(other).get('/api/sessions')).body).toEqual([]);
    expect((await as(other).get(`/api/ledger/${pass}`)).status).toBe(403);
    expect((await as(other).get(`/api/messages/${lesson}`)).status).toBe(403);
    expect((await as(other).post(`/api/messages/${lesson}`, { messageText: 'hi' })).status).toBe(403);
    expect((await as(other).post(`/api/sessions/${lesson}/student-cancel`)).status).toBe(404);
    expect((await as(other).post(`/api/sessions/${lesson}/live-location`, { lat: 30, lng: 31 })).status).toBe(404);
    expect((await as(other).post(`/api/sessions/${lesson}/update-status`, { status: 'completed' })).status).toBe(403);
    expect((await as(owner).post(`/api/sessions/${lesson}/update-status`, { status: 'completed' })).status).toBe(403);
  });
  it('a coach cannot open another coach\'s earnings, bank account or schedule', async () => {
    const [a, b] = [await coach(), await coach()];
    for (const p of ['earnings', 'transfers', 'bank-account']) expect((await as(b).get(`/api/instructors/${a.id}/${p}`)).status).toBe(403);
    expect((await as(b).put(`/api/instructors/${a.id}/schedule`, { workingHours: [] })).status).toBe(403);
    expect((await as(b).put(`/api/instructors/${a.id}`, { bio: 'x' })).status).toBe(403);
  });
  it('a centre cannot open another centre', async () => {
    const [a, b] = [await center(), await center()];
    for (const p of ['drivers', 'bookings', 'users', 'packages']) expect((await as(b).get(`/api/centers/${a.id}/${p}`)).status).toBe(403);
    expect((await as(b).put(`/api/centers/${a.id}`, { name: 'x' })).status).toBe(403);
  });
  it('public coach and centre pages leave out private details', async () => {
    const c = await coach(), k = await center();
    const pub = (await http().get(`/api/instructors/${c.id}`)).body;
    expect([pub.nationalIdNumber, pub.licenseNumber, pub.phone, pub.adminNotes]).toEqual(['', '', '', null]);
    const list = JSON.stringify((await http().get('/api/instructors')).body);
    const row = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(c.id);
    for (const secret of [row.national_id, row.license_number, row.phone]) expect(list).not.toContain(secret);
    const own = (await as(c).get(`/api/instructors/${c.id}`)).body;
    expect(own.phone).toBe(c.phone);
    const ctr = (await http().get(`/api/centers/${k.id}`)).body;
    expect([ctr.contactPersonPhone, ctr.commissionRate, ctr.totalRevenueEgp]).toEqual(['', undefined, undefined]);
  });
  it('unapproved coaches and centres stay hidden', async () => {
    const c = await coach({ status: 'pending' }), k = await center({ status: 'pending' });
    expect((await http().get(`/api/instructors/${c.id}`)).status).toBe(404);
    expect((await http().get('/api/instructors')).body.map((x: any) => x.id)).not.toContain(c.id);
    expect((await http().get(`/api/centers/${k.id}`)).status).toBe(404);
  });
});

describe('open lesson requests', () => {
  const ask = (s: any) => as(s).post('/api/center-requests', { broadcast: true, packageId: 'pkg-foundation', locationArea: 'Maadi & Degla', locationAreaAr: 'المعادي ودجلة', transmission: 'automatic', preferredDate: day(4), preferredTime: slot(10), amountEgp: 1 });
  it('are closed to coaches who are not approved', async () => {
    const s = await student('Laila Mostafa');
    expect((await ask(s)).body.success).toBe(true);
    for (const status of ['pending', 'rejected', 'docs_requested']) {
      const c = await coach({ status });
      const res = await as(c).get(`/api/drivers/${c.id}/open-requests`);
      expect(res.status, status).toBe(200);
      expect(res.body, status).toEqual([]);
    }
    const unverified = await coach();
    await db.prepare('UPDATE instructors SET verified = 0 WHERE id = ?').run(unverified.id);
    expect((await as(unverified).get(`/api/drivers/${unverified.id}/open-requests`)).body).toEqual([]);
  });
  it('hide who the student is until the student chooses a coach', async () => {
    const s = await student('Laila Mostafa'), c = await coach();
    await ask(s);
    const rows = await db.prepare("SELECT id FROM center_booking_requests WHERE student_id = ? AND provider_type = 'independent'").all(s.id);
    const res = await as(c).get(`/api/drivers/${c.id}/open-requests`);
    const mine = res.body.find((r: any) => r.id === rows[0].id);
    expect(mine).toMatchObject({ studentName: 'Laila', studentPhone: '', studentId: '' });
    const accepted = await as(c).post(`/api/driver-requests/${mine.id}/respond`, { action: 'accept', preferredSlot: { date: day(4), timeSlot: slot(10) } });
    expect(accepted.body.success, JSON.stringify(accepted.body)).toBe(true);
    const notes = (await as(c).get('/api/notifications')).body;
    expect(notes.some((n: any) => n.requestId === mine.id && n.messageEn.startsWith('Laila needs'))).toBe(true);
    for (const body of [res.body, accepted.body, notes]) for (const secret of [s.phone, s.id, 'Mostafa']) expect(JSON.stringify(body)).not.toContain(secret);
  });
});

describe('error answers', () => {
  it('never show internal details', async () => {
    const s = await student();
    const res = await as(s).post('/api/sessions/x/student-cancel', { reason: 'a' });
    expect(JSON.stringify(res.body)).not.toMatch(/SELECT|sqlite|node_modules|stack/i);
    const bad = await http().post('/api/auth/check-phone').set('Content-Type', 'application/json').send('{bad');
    expect(bad.status).toBe(400);
    expect(bad.body.requestId).toBeTruthy();
  });
});
