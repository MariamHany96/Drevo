import crypto from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import type { Express } from 'express';
import { env } from '../config/env.ts';
import { db, isUniqueViolation, lock, withTransaction } from '../db/client.ts';
import { badRequest, conflict, errorBody, forbidden, HttpError, suspended, unauthorized } from '../http/errors.ts';
import { access, type Api } from '../http/router.ts';
import { audit, createSession, readBearer, revokeAllSessions, revokeSession } from '../http/session.ts';
import { hashPassword, verifyPassword } from '../services/passwords.ts';
import { dispatchSms, isLiveSmsConfigured } from '../services/smsProvider.ts';
import { verifyTotp } from '../services/totp.ts';
import { normalizeEgyptianMobile, toAsciiDigits } from '../../src/core/validation/egyptianValidation.ts';
import { findPhoneConflictForRole, validateStudentWritePayload } from '../validation/accountValidation.ts';
import { mapCenterRow, mapCenterUserRow, mapDriverRow } from './centerShared.ts';

const OTP_MINUTES = 5;
const OTP_ATTEMPTS = 5;
const hashCode = (id: string, code: string) => crypto.createHash('sha256').update(`${id}:${code}`).digest('hex');

export const mapStudent = (r: any) => ({
  id: r.id, name: r.name, phone: r.phone, gender: r.gender ?? undefined, area: r.area, areaAr: r.area_ar, transmission: r.transmission,
  goals: JSON.parse(r.goals_json || '[]'), idVerified: Boolean(r.id_verified), onboarded: Boolean(r.onboarded), createdAt: r.created_at,
});

const tooMany = new HttpError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Please wait a few minutes and try again.', 'محاولات كثيرة. انتظر بضع دقائق ثم حاول مرة أخرى.');
/** Limits by network address. Limits per phone number are kept in the database below. */
export function limitAuthRoutes(app: Express) {
  const limiter = (limit: number) => rateLimit({ windowMs: 15 * 60_000, limit, standardHeaders: true, legacyHeaders: false, skip: () => env.APP_ENV === 'test', handler: (_q, res) => { res.status(429).json(errorBody(tooMany)); } });
  app.use(['/api/sms/send-otp', '/api/auth/check-phone'], limiter(20));
  app.use(['/api/sms/verify-otp', '/api/admin/auth/login', '/api/center/auth/login'], limiter(30));
  app.use('/api/centers/register', limiter(5));
}

function phoneOf(raw: unknown) {
  const m = normalizeEgyptianMobile(String(raw ?? ''));
  if (!m.valid) throw badRequest(m.errorEn || 'Enter a valid Egyptian mobile number.', m.errorAr || 'أدخل رقم موبايل مصري صحيح.', 'INVALID_PHONE');
  return m;
}

const failures = new Map<string, { count: number; until: number }>();
/** Slows password guessing on one account: five wrong tries lock it for 15 minutes. */
async function guarded<T>(key: string, attempt: () => Promise<T | null>): Promise<T> {
  const f = failures.get(key);
  if (f && f.count >= 5 && f.until > Date.now()) throw tooMany;
  const ok = await attempt();
  if (ok) { failures.delete(key); return ok; }
  if (failures.size > 10_000) failures.clear();
  failures.set(key, { count: (f && f.until > Date.now() ? f.count : 0) + 1, until: Date.now() + 15 * 60_000 });
  throw new HttpError(401, 'WRONG_CREDENTIALS', 'These sign-in details are not correct.', 'بيانات الدخول غير صحيحة.');
}

export function registerAuthRoutes(api: Api) {
  api.post('/api/auth/check-phone', access.public, async (req, res) => {
    const m = phoneOf(req.body?.phone);
    const register = req.body?.flow !== 'login';
    const targetRole = req.body?.intentRole === 'coach' ? 'coach' : 'student';
    const c = register ? await findPhoneConflictForRole({ localPhone: m.local, targetRole }) : { conflict: false };
    if (c.conflict) throw new HttpError(409, c.code!, c.errorEn!, c.errorAr!, { eligible: false, allowed: false, ownerRole: c.ownerRole });
    res.json({ success: true, eligible: true, allowed: true, normalizedPhone: m.e164, localPhone: m.local, carrier: m.carrier });
  });

  api.post('/api/sms/send-otp', access.public, async (req, res) => {
    const m = phoneOf(req.body?.phone);
    const code = String(crypto.randomInt(100_000, 1_000_000));
    const id = crypto.randomUUID();
    await withTransaction(async () => {
      await lock(`otp:${m.e164}`);
      const recent = await db.prepare("SELECT COUNT(*) AS n, MAX(created_at) AS last FROM otp_challenges WHERE phone = ? AND created_at > now() - interval '1 hour'").get(m.e164);
      if (recent.n >= 5) throw tooMany;
      const wait = recent.last ? 60 - Math.floor((Date.now() - Date.parse(recent.last)) / 1000) : 0;
      if (wait > 0) throw new HttpError(429, 'WAIT_BEFORE_RESEND', `Please wait ${wait} seconds before asking for a new code.`, `انتظر ${wait} ثانية قبل طلب كود جديد.`, { retryAfterSeconds: wait });
      await db.prepare('INSERT INTO otp_challenges (id, phone, code_hash, expires_at) VALUES (?, ?, ?, ?)').run(id, m.e164, hashCode(id, code), new Date(Date.now() + OTP_MINUTES * 60_000).toISOString());
    });
    const sent = await dispatchSms({ phone: m.e164, purpose: 'otp_verification', otpCode: code, message: `Drevo code: ${code}. كود دريفو: ${code}` });
    if (!sent.success) throw new HttpError(502, 'SMS_FAILED', 'We could not send the code. Please try again shortly.', 'تعذر إرسال الكود. حاول مرة أخرى بعد قليل.');
    const local = !env.isDeployed && !isLiveSmsConfigured();
    if (env.APP_ENV === 'staging' && !isLiveSmsConfigured()) console.log(`[staging] sign-in code for ${m.e164.slice(0, 5)}****: ${code}`);
    res.json({
      success: true, phone: m.e164, normalizedPhone: m.e164, expiresInSeconds: OTP_MINUTES * 60, deliveryMode: sent.deliveryMode,
      // Shown on screen only on a developer's own computer, where no SMS is sent.
      ...(local ? { testOtpCode: code } : {}),
      ...(isLiveSmsConfigured()
        ? { messageEn: 'We sent you a 6-digit code.', messageAr: 'أرسلنا لك كوداً من ٦ أرقام.' }
        : { messageEn: 'Test mode: no text message was sent.', messageAr: 'وضع تجريبي: لم يتم إرسال رسالة.' }),
    });
  });

  api.post('/api/sms/verify-otp', access.public, async (req, res) => {
    const m = phoneOf(req.body?.phone);
    const code = toAsciiDigits(String(req.body?.otpCode ?? req.body?.code ?? '')).trim();
    const wrong = new HttpError(400, 'WRONG_CODE', 'This code is wrong or has expired.', 'الكود غير صحيح أو انتهت صلاحيته.');
    if (!/^\d{6}$/.test(code)) throw wrong;
    const ok = await withTransaction(async () => {
      await lock(`otp:${m.e164}`);
      const c = await db.prepare('SELECT * FROM otp_challenges WHERE phone = ? AND consumed_at IS NULL AND expires_at > now() ORDER BY created_at DESC LIMIT 1').get(m.e164);
      if (!c || c.attempts >= OTP_ATTEMPTS) return false;
      const match = crypto.timingSafeEqual(Buffer.from(c.code_hash), Buffer.from(hashCode(c.id, code)));
      await db.prepare(match ? 'UPDATE otp_challenges SET consumed_at = now() WHERE id = ?' : 'UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ?').run(c.id);
      return match;
    });
    if (!ok) throw wrong;

    const student = await db.prepare('SELECT * FROM students WHERE phone = ? AND deleted_at IS NULL').get(m.e164);
    const coach = student ? null : await db.prepare("SELECT * FROM instructors WHERE phone = ? AND deleted_at IS NULL AND status <> 'deleted'").get(m.e164);
    if (coach?.status === 'suspended') throw suspended();
    const session = student ? await createSession('student', student.id) : coach ? await createSession('instructor', coach.id) : await createSession('phone', m.e164);
    res.json({
      success: true, verified: true, phone: m.e164, token: session.token, expiresAt: session.expiresAt,
      accountType: student ? 'student' : coach ? 'instructor' : 'new',
      student: student ? mapStudent(student) : undefined, instructor: coach ? await mapDriverRow(coach) : undefined,
    });
  });

  api.get('/api/auth/me', access.verifiedPhone, async (req, res) => {
    const a = req.actor!;
    res.json({
      success: true, accountType: a.type === 'phone' ? 'new' : a.type, id: a.id, name: a.name, centerId: a.centerId,
      student: a.student ? mapStudent(a.student) : undefined, instructor: a.instructor ? await mapDriverRow(a.instructor) : undefined,
    });
  });
  api.post('/api/auth/logout', access.verifiedPhone, async (req, res) => {
    const a = req.actor!;
    const device = String(req.body?.deviceToken ?? '');
    if (device) await db.prepare('UPDATE fcm_device_tokens SET is_active = 0 WHERE token = ? AND user_id = ?').run(device, a.id);
    await revokeSession(readBearer(req)!);
    res.json({ success: true });
  });

  /** New student after a verified code, or an existing student editing their own profile. */
  api.post('/api/students', access.verifiedPhone, async (req, res) => {
    const a = req.actor!;
    if (a.type !== 'phone' && a.type !== 'student') throw forbidden();
    const id = a.type === 'student' ? a.id : `std-${crypto.randomUUID()}`;
    const v = await validateStudentWritePayload({ ...req.body, id, phone: a.phone });
    if (!v.valid || !v.sanitized) throw new HttpError(v.status ?? 400, v.code ?? 'INVALID_INPUT', v.errorEn ?? 'Check your details.', v.errorAr ?? 'راجع بياناتك.');
    const s = v.sanitized;
    if (a.type === 'student') {
      await db.prepare('UPDATE students SET name = ?, gender = COALESCE(?, gender), area = ?, area_ar = ?, transmission = ?, goals_json = ?, onboarded = GREATEST(onboarded, ?) WHERE id = ?')
        .run(s.name, s.gender, s.area, s.areaAr, s.transmission, JSON.stringify(s.goals), s.onboarded, id);
      const row = await db.prepare('SELECT * FROM students WHERE id = ?').get(id);
      return res.json({ success: true, id, phone: row.phone, student: mapStudent(row) });
    }
    try {
      await db.prepare('INSERT INTO students (id, name, phone, gender, area, area_ar, transmission, goals_json, onboarded) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(id, s.name, a.phone, s.gender, s.area, s.areaAr, s.transmission, JSON.stringify(s.goals), s.onboarded);
    } catch (err) {
      if (isUniqueViolation(err)) throw conflict('STUDENT_PHONE_EXISTS', 'This number already has an account. Please sign in.', 'هذا الرقم له حساب بالفعل. سجّل الدخول.');
      throw err;
    }
    await revokeSession(readBearer(req)!);
    const session = await createSession('student', id);
    res.status(201).json({ success: true, id, phone: a.phone, token: session.token, expiresAt: session.expiresAt, student: mapStudent(await db.prepare('SELECT * FROM students WHERE id = ?').get(id)) });
  });

  /** Account deletion required by the app stores. Money records stay, without the person's details. */
  api.delete('/api/account', access.signedIn, async (req, res) => {
    const a = req.actor!;
    if (a.type !== 'student' && a.type !== 'instructor') throw forbidden();
    if (req.body?.confirm !== true) throw badRequest('Please confirm that you want to delete your account.', 'يرجى تأكيد رغبتك في حذف الحساب.');
    await withTransaction(async () => {
      const col = a.type === 'student' ? 'student_id' : 'instructor_id';
      const open = await db.prepare(`SELECT 1 AS x FROM sessions WHERE ${col} = ? AND status IN ('held','requested','confirmed','reschedule_requested','in_progress') LIMIT 1`).get(a.id);
      const credit = await db.prepare(`SELECT 1 AS x FROM package_passes WHERE ${col} = ? AND status = 'active' LIMIT 1`).get(a.id);
      if (open || credit) throw conflict('ACCOUNT_HAS_BOOKINGS', 'You still have lessons or lesson credit. Finish or cancel them, or contact support for a refund, then delete your account.', 'ما زال لديك حصص أو رصيد حصص. أنهها أو ألغها أو تواصل مع الدعم للاسترداد ثم احذف حسابك.');
      if (a.type === 'student') {
        await db.prepare("UPDATE students SET name = 'Deleted user', phone = 'deleted:' || id, gender = NULL, area = NULL, area_ar = NULL, goals_json = '[]', deleted_at = now() WHERE id = ?").run(a.id);
        for (const t of ['sessions', 'center_booking_requests']) await db.prepare(`UPDATE ${t} SET student_name = 'Deleted user', student_phone = '' WHERE student_id = ?`).run(a.id);
        await db.prepare("UPDATE payments SET student_name = 'Deleted user' WHERE student_id = ?").run(a.id);
        await db.prepare("UPDATE instructor_ratings SET student_name = 'Deleted user' WHERE student_id = ?").run(a.id);
        await db.prepare("UPDATE sessions SET student_lat = NULL, student_lng = NULL, live_location_sharing = 0 WHERE student_id = ?").run(a.id);
      } else {
        await db.prepare("UPDATE instructors SET status = 'deleted', verified = 0, deleted_at = now(), name = 'Deleted user', name_ar = 'حساب محذوف', phone = 'deleted:' || id, national_id = '', license_number = '', avatar = '', bio = '', bio_ar = '', address = '', address_ar = '', lat = NULL, lng = NULL, gallery_photos_json = '[]', video_reels_json = '[]', points_json = '[]' WHERE id = ?").run(a.id);
        await db.prepare('DELETE FROM instructor_bank_accounts WHERE instructor_id = ?').run(a.id);
      }
      await db.prepare("UPDATE booking_messages SET sender_name = 'Deleted user' WHERE sender_id = ?").run(a.id);
      await db.prepare('DELETE FROM fcm_device_tokens WHERE user_id = ?').run(a.id);
      await db.prepare('DELETE FROM partner_notifications WHERE recipient_id = ?').run(a.id);
      await revokeAllSessions(a.type, a.id);
      await audit(a, 'account.delete', a.type, a.id);
    });
    res.json({ success: true, messageEn: 'Your account has been deleted.', messageAr: 'تم حذف حسابك.' });
  });

  api.post('/api/admin/auth/login', access.public, async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const row = await guarded(`admin:${email}`, async () => {
      const r = await db.prepare('SELECT * FROM admin_users WHERE lower(email) = ? AND active = 1').get(email);
      if (!(await verifyPassword(String(req.body?.password ?? ''), r?.password_hash))) return null;
      if (r.totp_secret ? !verifyTotp(r.totp_secret, toAsciiDigits(String(req.body?.code ?? '')).trim()) : env.isDeployed && env.ADMIN_2FA_REQUIRED) return null;
      return r;
    });
    const s = await createSession('admin', row.id);
    await audit({ type: 'admin', id: row.id, name: row.display_name }, 'admin.login', 'admin', row.id);
    res.json({ success: true, token: s.token, expiresAt: s.expiresAt, admin: { id: row.id, email: row.email, name: row.display_name } });
  });

  api.post('/api/center/auth/login', access.public, async (req, res) => {
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const u = await guarded(`center:${username}`, async () => {
      const r = await db.prepare('SELECT * FROM center_users WHERE lower(username) = ? AND active = 1').get(username);
      return (await verifyPassword(String(req.body?.password ?? ''), r?.password_hash)) ? r : null;
    });
    const c = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(u.center_id);
    if (c?.status === 'suspended') throw suspended();
    const s = await createSession('center_user', u.id);
    res.json({ success: true, token: s.token, expiresAt: s.expiresAt, user: mapCenterUserRow(u), center: await mapCenterRow(c) });
  });
  api.get('/api/center/auth/me', access.signedIn, async (req, res) => {
    if (req.actor!.type !== 'center_user') throw unauthorized();
    const u = await db.prepare('SELECT * FROM center_users WHERE id = ?').get(req.actor!.id);
    res.json({ success: true, user: mapCenterUserRow(u), center: await mapCenterRow(await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(u.center_id)) });
  });
  api.post('/api/center/auth/logout', access.public, async (req, res) => {
    const t = readBearer(req);
    if (t) await revokeSession(t);
    res.json({ success: true });
  });
  api.post('/api/auth/change-password', access.signedIn, async (req, res) => {
    const a = req.actor!;
    const table = a.type === 'admin' ? 'admin_users' : a.type === 'center_user' ? 'center_users' : null;
    if (!table) throw forbidden();
    const next = String(req.body?.newPassword ?? '');
    if (next.length < (a.type === 'admin' ? 12 : 10)) throw badRequest('Choose a longer password.', 'اختر كلمة مرور أطول.');
    const row = await db.prepare(`SELECT password_hash FROM ${table} WHERE id = ?`).get(a.id);
    if (!(await verifyPassword(String(req.body?.currentPassword ?? ''), row.password_hash))) throw badRequest('Your current password is not correct.', 'كلمة المرور الحالية غير صحيحة.');
    await db.prepare(`UPDATE ${table} SET password_hash = ? WHERE id = ?`).run(await hashPassword(next), a.id);
    await revokeAllSessions(a.type, a.id);
    const s = await createSession(a.type, a.id);
    res.json({ success: true, token: s.token, expiresAt: s.expiresAt });
  });
}
