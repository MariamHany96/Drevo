import { beforeAll, describe, expect, it } from 'vitest';
import { EventEmitter } from 'node:events';
import { closeStreamsFor, pushNotification, registerNotificationStream } from '../server/services/notificationHub.ts';
import { totpCode, newTotpSecret, verifyTotp } from '../server/services/totp.ts';
import { admin, as, buy, center, coach, db, http, newPhone, order, prepare, student } from './helpers.ts';

beforeAll(prepare);
const send = (phone: string) => http().post('/api/sms/send-otp').send({ phone });
const verify = (phone: string, code: string) => http().post('/api/sms/verify-otp').send({ phone, code });
const COACH = { name: 'Youssef Kamal', gender: 'male', nationalIdNumber: '28505120102345', licenseNumber: 'EGY-DL-123456', experienceYears: 5, vehicleModel: 'Toyota Corolla', vehicleYear: 2022, transmission: 'automatic', locationArea: 'Maadi' };

describe('sign-in by phone code', () => {
  it('creates a student with the verified phone, whatever the form says', async () => {
    const phone = newPhone();
    const code = (await send(phone)).body.testOtpCode;
    const v = await verify(phone, code);
    expect(v.body.accountType).toBe('new');
    const res = await as(v.body).post('/api/students', { id: 'std-chosen', name: 'Nour Samir', phone: '+201099999991', area: 'Maadi', idVerified: true });
    expect(res.status).toBe(201);
    expect(res.body.student.phone).toBe(phone);
    expect(res.body.id).not.toBe('std-chosen');
    expect(res.body.student.idVerified).toBe(false);
    expect((await as(v.body).get('/api/auth/me')).status).toBe(401); // the temporary pass is used up
    expect((await as(res.body).get('/api/auth/me')).body.accountType).toBe('student');
  });
  it('a code works once', async () => {
    const phone = newPhone();
    const code = (await send(phone)).body.testOtpCode;
    expect((await verify(phone, code)).status).toBe(200);
    expect((await verify(phone, code)).status).toBe(400);
  });
  it('locks after five wrong tries, and 123456 is not special', async () => {
    const phone = newPhone();
    const code = (await send(phone)).body.testOtpCode;
    const wrong = code === '123456' ? '654321' : '123456';
    for (let i = 0; i < 5; i++) expect((await verify(phone, wrong)).status).toBe(400);
    expect((await verify(phone, code)).status).toBe(400);
  });
  it('refuses an expired code and limits how often codes are sent', async () => {
    const phone = newPhone();
    const code = (await send(phone)).body.testOtpCode;
    expect((await send(phone)).status).toBe(429);
    await db.prepare("UPDATE otp_challenges SET expires_at = now() - interval '1 second' WHERE phone = ?").run(phone);
    expect((await verify(phone, code)).status).toBe(400);
  });
  it('stores no readable code or token', async () => {
    const phone = newPhone();
    const code = (await send(phone)).body.testOtpCode;
    const v = await verify(phone, code);
    const dump = JSON.stringify([await db.prepare('SELECT * FROM otp_challenges WHERE phone = ?').all(phone), await db.prepare('SELECT * FROM sms_outbound_logs').all(), await db.prepare('SELECT * FROM auth_sessions').all()]);
    expect(dump).not.toContain(`"${code}"`);
    expect(dump).not.toContain(v.body.token);
  });
  it('logout ends the session', async () => {
    const s = await student();
    expect((await as(s).post('/api/auth/logout')).status).toBe(200);
    expect((await as(s).get('/api/auth/me')).status).toBe(401);
  });
});

describe('coach accounts', () => {
  it('a new coach is pending and cannot approve or rate themselves', async () => {
    const phone = newPhone();
    const v = await verify(phone, (await send(phone)).body.testOtpCode);
    const res = await as(v.body).post('/api/instructors', { ...COACH, verified: true, status: 'active', rating: 5, completedLessons: 900, badges: ['Top'], hourlyRateEgp: 9999, adminOverrideRate: true });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    const row = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(res.body.id);
    expect([row.verified, row.status, row.rating, row.completed_lessons, row.badges_json]).toEqual([0, 'pending', 0, 0, '[]']);
    expect(row.hourly_rate_egp).toBeLessThan(9999);
    await as(res.body).put(`/api/instructors/${res.body.id}`, { verified: true, status: 'active', hourlyRateEgp: 1 });
    expect((await db.prepare('SELECT status FROM instructors WHERE id = ?').get(res.body.id)).status).toBe('pending');
    const a = await admin();
    expect((await as(a).put(`/api/instructors/${res.body.id}/status`, { status: 'active', verified: true })).status).toBe(200);
    expect((await http().get('/api/instructors')).body.map((x: any) => x.id)).toContain(res.body.id);
    // Changing the licence sends the coach back to review.
    await as(res.body).put(`/api/instructors/${res.body.id}`, { licenseNumber: 'EGY-DL-654321' });
    expect((await db.prepare('SELECT status FROM instructors WHERE id = ?').get(res.body.id)).status).toBe('pending');
  });
  it('refuses a second coach with the same national ID', async () => {
    const phone = newPhone();
    const v = await verify(phone, (await send(phone)).body.testOtpCode);
    const res = await as(v.body).post('/api/instructors', { ...COACH, licenseNumber: 'EGY-DL-777777' });
    expect(res.status).toBe(409);
  });
  it('a suspended coach disappears at once', async () => {
    const c = await coach(), a = await admin();
    await as(a).put(`/api/instructors/${c.id}/status`, { status: 'suspended', verified: false });
    expect((await http().get(`/api/instructors/${c.id}`)).status).toBe(404);
  });
});

describe('suspension', () => {
  it('signs a coach out at once and refuses a new sign-in until the coach is active again', async () => {
    const c = await coach(), a = await admin();
    expect((await as(c).get('/api/auth/me')).status).toBe(200);
    await as(a).put(`/api/instructors/${c.id}/status`, { status: 'suspended', verified: false });
    expect((await as(c).get('/api/auth/me')).status).toBe(401);
    expect((await as(c).get(`/api/instructors/${c.id}/earnings`)).status).toBe(401);
    const v = await verify(c.phone, (await send(c.phone)).body.testOtpCode);
    expect([v.status, v.body.code, v.body.token]).toEqual([403, 'ACCOUNT_SUSPENDED', undefined]);
    await as(a).put(`/api/instructors/${c.id}/status`, { status: 'active', verified: true });
    expect((await as(c).get('/api/auth/me')).status).toBe(401); // the old session stays ended
    await db.prepare('DELETE FROM otp_challenges WHERE phone = ?').run(c.phone);
    expect((await verify(c.phone, (await send(c.phone)).body.testOtpCode)).status).toBe(200);
  });
  it('signs a centre out at once and refuses a new sign-in', async () => {
    const k = await center(), a = await admin();
    const login = () => http().post('/api/center/auth/login').send({ username: k.username, password: 'center password 1' });
    expect((await login()).status).toBe(200);
    expect((await as(a).put(`/api/centers/${k.id}/admin`, { status: 'suspended' })).status).toBe(200);
    expect((await as(k).get('/api/center/auth/me')).status).toBe(401);
    expect([(await login()).status, (await login()).body.code]).toEqual([403, 'ACCOUNT_SUSPENDED']);
  });
  it('works the same from every place an administrator can suspend a coach', async () => {
    const a = await admin(), k = await center(), free = await coach(), staff = await coach({ centerId: k.id });
    for (const [who, path] of [[free, `/api/instructors/${free.id}`], [staff, `/api/centers/${k.id}/drivers/${staff.id}`]] as const) {
      expect((await as(a).put(path, { status: 'suspended' })).status, path).toBe(200);
      expect((await db.prepare('SELECT status FROM instructors WHERE id = ?').get(who.id)).status).toBe('suspended');
      expect((await db.prepare("SELECT COUNT(*)::int AS n FROM auth_sessions WHERE subject_id = ?").get(who.id)).n, path).toBe(0);
    }
  });
  it('stops push messages to the phone of a suspended coach', async () => {
    const c = await coach(), a = await admin();
    expect((await as(c).post('/api/push/register-token', { platform: 'android', token: `ExponentPushToken[${c.id}]` })).status).toBe(200);
    const active = async () => (await db.prepare('SELECT is_active FROM fcm_device_tokens WHERE user_id = ?').get(c.id)).is_active;
    expect(await active()).toBe(1);
    await as(a).put(`/api/instructors/${c.id}/status`, { status: 'suspended', verified: false });
    expect(await active()).toBe(0);
  });
  it('a live stream ticket taken before the suspension no longer works', async () => {
    const c = await coach(), a = await admin();
    const { ticket } = (await as(c).post('/api/notifications/stream-ticket')).body;
    await as(a).put(`/api/instructors/${c.id}/status`, { status: 'suspended', verified: false });
    expect((await http().get(`/api/notifications/stream?ticket=${ticket}`)).status).toBe(403);
  });
  it('nothing is written to a stream after it was closed', async () => {
    const writes: string[] = [];
    const res: any = Object.assign(new EventEmitter(), { setHeader() {}, write: (t: string) => { writes.push(t); }, end() {} });
    const note = () => pushNotification({ recipientRole: 'independent_driver', recipientId: 'stream-test', eventType: 'test', titleEn: 't', titleAr: 't', messageEn: 'm', messageAr: 'm' });
    registerNotificationStream(res, 'independent_driver', 'stream-test');
    await note();
    expect(writes).toHaveLength(2);
    closeStreamsFor('stream-test');
    await note();
    expect(writes).toHaveLength(2);
    res.emit('close');
  });
  it('blocks a suspended account even if its session was never ended', async () => {
    const c = await coach({ status: 'suspended' }), k = await center({ status: 'suspended' });
    for (const who of [c, k]) expect((await as(who).get('/api/auth/me')).status).toBe(401);
  });
  it('coaches and centres still waiting for approval can sign in', async () => {
    for (const status of ['pending', 'rejected', 'docs_requested']) {
      const c = await coach({ status }), k = await center({ status });
      for (const who of [c, k]) expect((await as(who).get('/api/auth/me')).status, status).toBe(200);
    }
  });
});

describe('staff sign-in', () => {
  it('admin needs the right password and, when set, the authenticator code', async () => {
    const a = await admin(), email = `${a.id}@example.test`.toLowerCase();
    expect((await http().post('/api/admin/auth/login').send({ email, password: 'wrong' })).status).toBe(401);
    expect((await http().post('/api/admin/auth/login').send({ email, password: 'correct horse battery' })).status).toBe(200);
    const secret = newTotpSecret();
    await db.prepare('UPDATE admin_users SET totp_secret = ? WHERE id = ?').run(secret, a.id);
    expect((await http().post('/api/admin/auth/login').send({ email, password: 'correct horse battery' })).status).toBe(401);
    expect((await http().post('/api/admin/auth/login').send({ email, password: 'correct horse battery', code: totpCode(secret) })).status).toBe(200);
  });
  it('locks an account after five wrong passwords', async () => {
    const k = await center();
    const login = (password: string) => http().post('/api/center/auth/login').send({ username: k.username, password });
    for (let i = 0; i < 5; i++) expect((await login('nope')).status).toBe(401);
    expect((await login('center password 1')).status).toBe(429);
  });
  it('matches the RFC 6238 test vector', () => {
    expect(totpCode('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', Math.floor(59 / 30))).toBe('287082');
    expect(verifyTotp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', '000')).toBe(false);
  });
});

describe('account deletion', () => {
  it('waits while lessons are open, then removes personal details and keeps money records', async () => {
    const s = await student('Laila Fathy'), c = await coach();
    const b = await buy(s, order(c.id, 6, 10));
    expect((await as(s).del('/api/account', { confirm: true })).status).toBe(409);
    await db.prepare("UPDATE sessions SET status = 'cancelled' WHERE student_id = ?").run(s.id);
    await db.prepare("UPDATE package_passes SET status = 'refunded' WHERE student_id = ?").run(s.id);
    expect((await as(s).del('/api/account')).status).toBe(400);
    expect((await as(s).del('/api/account', { confirm: true })).status).toBe(200);
    expect((await as(s).get('/api/auth/me')).status).toBe(401);
    const row = await db.prepare('SELECT * FROM students WHERE id = ?').get(s.id);
    expect(row.name).toBe('Deleted user');
    expect(row.phone).not.toContain(s.phone);
    expect((await db.prepare('SELECT amount_egp FROM payments WHERE id = ?').get(b.body.payment.id)).amount_egp).toBeGreaterThan(0);
  });
});
