import crypto from 'node:crypto';
import request from 'supertest';
import { createApp, errorHandler } from '../server/app.ts';
import { db } from '../server/db/client.ts';
import { migrateUp } from '../server/db/migrate.ts';
import { createSession } from '../server/http/session.ts';
import { hashPassword } from '../server/services/passwords.ts';

export { db };
export const built = createApp();
built.app.use(errorHandler);
export const http = () => request(built.app);

/** Refuses to touch a database that already holds people. */
export async function prepare() {
  await migrateUp();
  if (process.env.TEST_DATABASE_URL) {
    if (!/test/.test(new URL(process.env.TEST_DATABASE_URL).pathname)) throw new Error('TEST_DATABASE_URL must point to a database whose name contains "test".');
  }
}

let n = crypto.randomInt(1_000_000, 8_000_000);
export const newPhone = () => `+2010${String(10_000_000 + ((n += 7) % 80_000_000)).padStart(8, '0')}`;
type Who = { id: string; token: string; phone: string };
const auth = (w: { token: string }) => ({ Authorization: `Bearer ${w.token}` });
export const as = (w: { token: string }) => ({
  get: (p: string) => http().get(p).set(auth(w)),
  post: (p: string, body: object = {}) => http().post(p).set(auth(w)).send(body),
  put: (p: string, body: object = {}) => http().put(p).set(auth(w)).send(body),
  del: (p: string, body: object = {}) => http().delete(p).set(auth(w)).send(body),
});

export async function student(name = 'Mona Hassan'): Promise<Who> {
  const id = `std-${crypto.randomUUID()}`, phone = newPhone();
  await db.prepare("INSERT INTO students (id, name, phone, area, area_ar, onboarded) VALUES (?, ?, ?, 'Maadi & Degla', 'المعادي ودجلة', 1)").run(id, name, phone);
  return { id, phone, token: (await createSession('student', id)).token };
}
export async function admin(): Promise<Who> {
  const id = `adm-${crypto.randomUUID()}`;
  await db.prepare("INSERT INTO admin_users (id, email, password_hash, display_name) VALUES (?, ?, ?, 'Admin')").run(id, `${id}@example.test`, await hashPassword('correct horse battery'));
  return { id, phone: '', token: (await createSession('admin', id)).token };
}
const ALL_DAY = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => ({ day, dayAr: day, enabled: true, startTime: '00:00', endTime: '24:00', shifts: ['morning', 'evening', 'night'] }));
export async function coach(o: { centerId?: string; status?: string; hours?: unknown[] } = {}): Promise<Who> {
  const id = `inst-${crypto.randomUUID()}`, phone = newPhone(), status = o.status ?? 'active';
  await db.prepare(`INSERT INTO instructors (id, name, name_ar, phone, vehicle_model, vehicle_year, transmission, location_area, location_area_ar, hourly_rate_egp, verified, status, national_id, license_number, provider_type, center_id, working_hours_json, address, address_ar)
      VALUES (?, 'Karim Adel', 'كريم عادل', ?, 'Hyundai Elantra', 2023, 'automatic', 'Maadi & Degla', 'المعادي ودجلة', 300, ?, ?, ?, ?, ?, ?, ?, 'Road 9, Maadi', 'شارع ٩، المعادي')`)
    .run(id, phone, status === 'active' ? 1 : 0, status, crypto.randomUUID(), crypto.randomUUID(), o.centerId ? 'center_driver' : 'independent', o.centerId ?? null, JSON.stringify(o.hours ?? ALL_DAY));
  return { id, phone, token: (await createSession('instructor', id)).token };
}
export async function center(o: { status?: string; rate?: number } = {}) {
  const id = `ctr-${crypto.randomUUID()}`, uid = `cusr-${crypto.randomUUID()}`, rate = o.rate ?? 0.15;
  await db.prepare(`INSERT INTO training_centers (id, org_code, name, name_ar, phone, contact_person_name, contact_person_phone, location_area, location_area_ar, status, base_price_egp, commission_rate, customer_price_egp, service_areas_json, transmissions_offered_json)
      VALUES (?, ?, 'Safe Drive', 'سيف درايف', '+201012345678', 'Huda', '+201012345678', 'Maadi & Degla', 'المعادي ودجلة', ?, 3000, ?, ?, '["Maadi & Degla"]', '["automatic"]')`).run(id, id, o.status ?? 'approved', rate, Math.round(3000 * (1 + rate)));
  await db.prepare("INSERT INTO center_users (id, center_id, username, password_hash, display_name, role) VALUES (?, ?, ?, ?, 'Huda', 'center_admin')").run(uid, id, uid, await hashPassword('center password 1'));
  return { id, userId: uid, username: uid, token: (await createSession('center_user', uid)).token };
}

/** YYYY-MM-DD, some days from today in Cairo time. */
export const day = (offset: number) => { const d = new Date(Date.now() + offset * 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const slot = (hour: number) => { const f = (h: number) => `${String(h % 12 || 12).padStart(2, '0')}:00 ${h % 24 < 12 ? 'AM' : 'PM'}`; return `${f(hour)} - ${f(hour + 2)}`; };
export const order = (coachId: string, d = 3, hour = 10, extra: object = {}) => ({ packageId: 'pkg-foundation', instructorId: coachId, paymentMethod: 'paymob_card', kickoffSlot: { date: day(d), time: slot(hour) }, ...extra });
export const buy = (s: Who, body: object, key = crypto.randomUUID()) => http().post('/api/payments/process').set(auth(s)).set('Idempotency-Key', key).send(body);

/** Moves a lesson in time so rules that depend on the clock can be tested. */
export async function shiftLesson(id: string, minutesFromNow: number) {
  await db.prepare("UPDATE sessions SET starts_at = now() + ? * interval '1 minute', ends_at = now() + (? + 120) * interval '1 minute' WHERE id = ?").run(minutesFromNow, minutesFromNow, id);
}
export const lessonsOf = (passId: string) => db.prepare('SELECT * FROM sessions WHERE package_pass_id = ? ORDER BY session_number, created_at').all(passId);
