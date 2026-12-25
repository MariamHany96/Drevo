/** Adds sample coaches and one centre for local development. Refuses to run anywhere else. */
import { closeDatabase, db } from '../db/client.ts';
import { migrateUp } from '../db/migrate.ts';
import { env } from '../config/env.ts';
import { hashPassword } from '../services/passwords.ts';

if (env.isDeployed || env.DATABASE_URL.includes('prod')) {
  console.error('Demo data is only for local development.');
  process.exit(1);
}
await migrateUp();
const HOURS = JSON.stringify(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => ({ day, dayAr: day, enabled: day !== 'Friday', startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] })));
await db.prepare(`INSERT INTO training_centers (id, org_code, name, name_ar, phone, contact_person_name, contact_person_phone, location_area, location_area_ar, service_areas_json, status)
  VALUES ('demo-center', 'DEMO-1', 'Demo Driving Centre', 'مركز تجريبي', '+201011122233', 'Demo Manager', '+201011122233', 'Maadi & Degla', 'المعادي ودجلة', '["Maadi & Degla"]', 'approved') ON CONFLICT DO NOTHING`).run();
await db.prepare("INSERT INTO center_users (id, center_id, username, password_hash, display_name, role) VALUES ('demo-center-user', 'demo-center', 'demo-center', ?, 'Demo Manager', 'center_admin') ON CONFLICT DO NOTHING").run(await hashPassword('demo-center-password'));
const coaches: Array<[string, string, string, string, string, string, string, string | null]> = [
  ['demo-coach-1', 'Demo Coach Hany', 'كابتن هاني (تجريبي)', '+201011122244', 'automatic', 'New Cairo & 5th Settlement', 'التجمع الخامس والقاهرة الجديدة', null],
  ['demo-coach-2', 'Demo Coach Salma', 'كابتن سلمى (تجريبي)', '+201011122255', 'both', 'Maadi & Degla', 'المعادي ودجلة', null],
  ['demo-coach-3', 'Demo Coach Omar', 'كابتن عمر (تجريبي)', '+201011122266', 'manual', 'Maadi & Degla', 'المعادي ودجلة', 'demo-center'],
];
for (const [id, name, ar, phone, trans, area, areaAr, center] of coaches) {
  await db.prepare(`INSERT INTO instructors (id, name, name_ar, gender, phone, vehicle_model, vehicle_year, transmission, location_area, location_area_ar, hourly_rate_egp, bio, bio_ar, verified, status, national_id, license_number, provider_type, center_id, experience_years, working_hours_json)
    VALUES (?, ?, ?, ?, ?, 'Hyundai Elantra', 2023, ?, ?, ?, 300, 'Sample profile for local development.', 'ملف تجريبي للتطوير.', 1, 'active', ?, ?, ?, ?, 6, ?) ON CONFLICT DO NOTHING`)
    .run(id, name, ar, name.includes('Salma') ? 'female' : 'male', phone, trans, area, areaAr, `demo-${id}`, `DEMO-${id}`, center ? 'center_driver' : 'independent', center, HOURS);
}
console.log('Demo data added. Centre sign-in: demo-center / demo-center-password (local only).');
await closeDatabase();
