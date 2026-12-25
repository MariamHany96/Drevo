import crypto from 'node:crypto';
import { db, withTransaction } from '../db/client.ts';
import { access, type Api } from '../http/router.ts';
import { conflict, notFound } from '../http/errors.ts';
import { revokeAllSessions } from '../http/session.ts';
import { closeStreamsFor, pushNotification } from '../services/notificationHub.ts';
import { resolveAreaBilingualLabels } from '../../src/core/booking/areaMatcher.ts';
import { generateShiftTimeSlots, normalizeSessionDurationMinutes, resolveSessionDurationMinutes } from '../../src/core/booking/sessionDuration.ts';
import { assignDefaultPackagesToNewDriver, getEffectivePackagesForInstructor, mapCenterPackageRow, sanitizeLearnItems, validateCenterPackagePayload } from '../services/centerPackagesService.ts';
import { hashPassword } from '../services/passwords.ts';
import {
  normalizeEgyptianMobile, validateEgyptianLicenseNumber, validateEgyptianNationalId, validateEgyptianPersonName, validateExperienceYears,
  validateGenderValue, validateSafeText, validateTransmissionValue, validateVehicleModel, validateVehicleYear,
} from '../../src/core/validation/egyptianValidation.ts';
import { findInstructorCredentialConflict, findPhoneConflictForRole, validateSafeMediaUrl } from '../validation/accountValidation.ts';
import { canSeeCenter, computeCustomerPriceEgp, getActorContext, mapCenterRow, mapCenterUserRow, mapDriverRow, parseCoordinatesJson, publicCenter, sanitizePackagePricingMap } from './centerShared.ts';

export function registerCenterRoutes(api: Api) {
  api.post('/api/centers/register', access.public, async (req, res) => {
    const actor = getActorContext(req);
    const c = req.body;
    if (!c.name || !c.contactPersonName || !c.contactPersonPhone) {
      return res.status(400).json({
        success: false,
        error: 'Center name, contact person, and contact phone are required',
        errorAr: 'اسم المركز واسم المسؤول ورقم الهاتف مطلوبان لإتمام التسجيل.',
      });
    }

    const adminAccount = c.adminAccount || (c.adminUsername ? {
      username: c.adminUsername,
      password: c.adminPassword,
      displayName: c.adminDisplayName,
    } : null);

    if (actor.role === 'admin' && (!adminAccount?.username || !adminAccount?.password)) {
      return res.status(400).json({
        success: false,
        error: 'Center Admin username and password are required when creating a training center.',
        errorAr: 'اسم المستخدم وكلمة المرور لحساب مدير المركز مطلوبان عند إنشاء المركز.',
      });
    }

    let cleanUsername = '';
    let cleanPassword = '';
    let cleanDisplayName = '';
    if (adminAccount?.username || adminAccount?.password) {
      cleanUsername = String(adminAccount.username || '').trim();
      cleanPassword = String(adminAccount.password || '');
      cleanDisplayName = String(adminAccount.displayName || c.contactPersonName || c.name).trim();

      if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUsername)) {
        return res.status(400).json({
          success: false,
          error: 'Username must be 3-40 characters (letters, numbers, dot, underscore, or dash).',
          errorAr: 'اسم المستخدم يجب أن يكون من ٣ إلى ٤٠ حرفاً باللغة الإنجليزية أو أرقاماً.',
        });
      }
      if (cleanPassword.length < 10) {
        return res.status(400).json({
          success: false,
          error: 'Center password must be at least 10 characters.',
          errorAr: 'كلمة مرور المركز يجب ألا تقل عن ١٠ أحرف.',
        });
      }
      const existingUser = await db
        .prepare('SELECT id FROM center_users WHERE LOWER(username) = LOWER(?)')
        .get(cleanUsername) as any;
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: `Username "${cleanUsername}" is already taken. Choose another username.`,
          errorAr: `اسم المستخدم "${cleanUsername}" مستخدم بالفعل. اختر اسماً آخر.`,
        });
      }
    }

    const id = `ctr-${crypto.randomUUID()}`;
    const orgCode = `DRV-CTR-${crypto.randomInt(100000, 1000000)}`;
    const now = new Date().toISOString();
    // Admin-created centers are ALWAYS auto-approved immediately
    const initialStatus = actor.role === 'admin' ? 'approved' : 'pending';
    const basePriceEgp = Math.max(0, Number(c.basePriceEgp ?? 3000) || 3000);
    const commissionRate =
      actor.role === 'admin' && c.commissionRate !== undefined ? Number(c.commissionRate) : 0.15;
    const customerPriceEgp = computeCustomerPriceEgp(basePriceEgp, commissionRate);
    const packagePricing = sanitizePackagePricingMap(c.packagePricing, commissionRate, basePriceEgp);

    let createdAdminUser: any = null;
    await withTransaction(async () => {
      await db.prepare(`
        INSERT INTO training_centers (
          id, org_code, name, name_ar, logo_url, email, phone,
          contact_person_name, contact_person_phone, location_area, location_area_ar,
          address, address_ar, coordinates_json, points_json, service_areas_json, services_offered_json,
          transmissions_offered_json, declared_instructors_count, base_price_egp, commission_rate, customer_price_egp,
          package_pricing_json, agreement_terms, documents_json, status, admin_notes, session_duration_minutes, created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?
        )
      `).run(
        id,
        orgCode,
        c.name,
        c.nameAr || c.name,
        c.logoUrl || '',
        c.email || '',
        c.phone || c.contactPersonPhone,
        c.contactPersonName,
        c.contactPersonPhone,
        c.locationArea || (c.serviceAreas?.[0] || 'New Cairo & 5th Settlement'),
        c.locationAreaAr || c.locationArea || 'القاهرة الجديدة والتجمع الخامس',
        c.address || '',
        c.addressAr || c.address || '',
        JSON.stringify(c.coordinates || {}),
        JSON.stringify(c.points || []),
        JSON.stringify(c.serviceAreas || [c.locationArea || 'New Cairo & 5th Settlement']),
        JSON.stringify(c.servicesOffered || ['Beginner Foundation', 'Moroor Exam Prep']),
        JSON.stringify(c.transmissionsOffered || ['automatic', 'manual']),
        Number(c.declaredInstructorsCount) || 5,
        basePriceEgp,
        commissionRate,
        customerPriceEgp,
        JSON.stringify(packagePricing),
        c.agreementTerms || `Standard Drevo Partner Agreement (${Math.round(commissionRate * 100)}% admin markup over ${basePriceEgp} EGP center base -> ${customerPriceEgp} EGP customer price).`,
        JSON.stringify(c.documents || {}),
        initialStatus,
        actor.role === 'admin' ? c.adminNotes || '' : '',
        normalizeSessionDurationMinutes(c.sessionDurationMinutes, 120),
        now,
        now
      );

      if (cleanUsername && cleanPassword) {
        const userId = `cusr-${Date.now()}-${crypto.randomInt(1e6)}`;
        const passwordHash = await hashPassword(cleanPassword);
        await db.prepare(`
          INSERT INTO center_users (
            id, center_id, username, password_hash, display_name, role, active, created_by, created_at
          ) VALUES (?, ?, ?, ?, ?, 'center_admin', 1, ?, ?)
        `).run(userId, id, cleanUsername, passwordHash, cleanDisplayName, actor.role || 'admin', now);
        const uRow = await db.prepare('SELECT * FROM center_users WHERE id = ?').get(userId);
        createdAdminUser = mapCenterUserRow(uRow);
      }
    });

    if (initialStatus === 'approved') {
      await pushNotification({
        recipientRole: 'center_manager',
        recipientId: id,
        eventType: 'partner_status_changed',
        titleEn: `Welcome to Drevo Partner Portal (${orgCode})`,
        titleAr: `مرحباً بكم في لوحة مركز التدريب (${orgCode})`,
        messageEn: `Your Training Center dashboard is active. You can now add instructors, manage shifts, and accept bookings.`,
        messageAr: `تم تفعيل لوحة مركز التدريب الخاصة بكم. يمكنكم الآن إضافة المدربين وإدارة ساعات العمل والحجوزات.`,
      });
    } else {
      await pushNotification({
        recipientRole: 'admin',
        recipientId: 'admin',
        eventType: 'partner_status_changed',
        titleEn: `New Training Center Registration: ${c.name}`,
        titleAr: `طلب تسجيل مركز تدريب جديد: ${c.nameAr || c.name}`,
        messageEn: `Organization ID ${orgCode} submitted verification documents (${c.declaredInstructorsCount || 5} instructors) and awaits admin approval.`,
        messageAr: `قدم المركز (${orgCode}) مستندات الاعتماد وبانتظار مراجعة الإدارة.`,
      });
    }

    const created = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(id);
    res.json({ success: true, center: await mapCenterRow(created), centerAdminUser: createdAdminUser });
  });

  // 1b. Center Users Management (Center Admin + Staff Hierarchy)
  api.get('/api/centers/:id/users', access.centerAdmin, async (req, res) => {
    const rows = await db
      .prepare('SELECT * FROM center_users WHERE center_id = ? ORDER BY role ASC, created_at ASC')
      .all(req.params.id) as any[];
    res.json(rows.map(mapCenterUserRow));
  });

  api.post('/api/centers/:id/users', access.centerAdmin, async (req, res) => {

    const center = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    if (!center) {
      return res.status(404).json({ success: false, error: 'Training center not found.' });
    }

    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || username).trim();
    const userRole = req.body?.role === 'center_admin' ? 'center_admin' : 'center_staff';

    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
      return res.status(400).json({
        success: false,
        error: 'Username must be 3-40 characters (letters, numbers, dot, underscore, or dash).',
        errorAr: 'اسم المستخدم يجب أن يكون من ٣ إلى ٤٠ حرفاً (أحرف إنجليزية أو أرقام).',
      });
    }
    if (password.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 10 characters.',
        errorAr: 'كلمة المرور يجب ألا تقل عن ١٠ أحرف.',
      });
    }

    const existing = await db
      .prepare('SELECT id FROM center_users WHERE LOWER(username) = LOWER(?)')
      .get(username) as any;
    if (existing) {
      return res.status(409).json({
        success: false,
        error: `Username "${username}" already exists.`,
        errorAr: `اسم المستخدم "${username}" مستخدم بالفعل.`,
      });
    }

    const userId = `cusr-${Date.now()}-${crypto.randomInt(1e6)}`;
    const now = new Date().toISOString();
    const createdBy = req.actor!.id;

    await db.prepare(`
      INSERT INTO center_users (
        id, center_id, username, password_hash, display_name, role, active, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(userId, req.params.id, username, await hashPassword(password), displayName, userRole, createdBy, now);

    const created = await db.prepare('SELECT * FROM center_users WHERE id = ?').get(userId);
    res.json({ success: true, user: mapCenterUserRow(created) });
  });

  api.delete('/api/centers/:id/users/:userId', access.centerAdmin, async (req, res) => {
    if (req.actor!.id === req.params.userId) {
      return res.status(400).json({
        success: false,
        error: 'You cannot delete the currently signed-in account.',
        errorAr: 'لا يمكنك حذف الحساب المسجل دخوله حالياً.',
      });
    }

    const target = await db
      .prepare('SELECT * FROM center_users WHERE id = ? AND center_id = ?')
      .get(req.params.userId, req.params.id) as any;
    if (!target) {
      return res.status(404).json({ success: false, error: 'User not found in this center.' });
    }

    if (target.role === 'center_admin') {
      const remainingAdmins = (
        await db
          .prepare(
            "SELECT COUNT(*) as c FROM center_users WHERE center_id = ? AND role = 'center_admin' AND active = 1 AND id != ?"
          )
          .get(req.params.id, req.params.userId) as any
      ).c;
      if (remainingAdmins === 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot remove the last active Center Admin account.',
          errorAr: 'لا يمكن حذف آخر حساب مدير نشط للمركز.',
        });
      }
    }

    await db.prepare("DELETE FROM auth_sessions WHERE subject_type = 'center_user' AND subject_id = ?").run(req.params.userId);
    await db.prepare('DELETE FROM center_users WHERE id = ? AND center_id = ?').run(req.params.userId, req.params.id);
    res.json({ success: true });
  });

  // 2. List Training Centers
  api.get('/api/centers', access.public, async (req, res) => {
    const { status, area, transmission, service } = req.query as Record<string, string>;
    let sql = 'SELECT * FROM training_centers WHERE 1=1';
    const params: any[] = [];

    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC';
    const rows = await db.prepare(sql).all(...params) as any[];
    let centers = await Promise.all(rows.map(mapCenterRow));

    if (area && area !== 'all') {
      const q = area.toLowerCase();
      centers = centers.filter(
        (c) =>
          c.locationArea.toLowerCase().includes(q) ||
          c.serviceAreas.some((sa: string) => sa.toLowerCase().includes(q))
      );
    }
    if (transmission && transmission !== 'all') {
      centers = centers.filter(
        (c) =>
          c.transmissionsOffered.includes(transmission as any) ||
          c.transmissionsOffered.includes('both')
      );
    }
    if (service && service !== 'all') {
      const sq = service.toLowerCase();
      centers = centers.filter((c) =>
        c.servicesOffered.some((sv: string) => sv.toLowerCase().includes(sq))
      );
    }

    if (req.actor?.type === 'admin') return res.json(centers);
    res.json(centers.filter((c) => c.id === req.actor?.centerId || ['approved', 'active'].includes(c.status)).map((c) => (canSeeCenter(req, c.id) ? c : publicCenter(c))));
  });

  // 3. Single Center Detail
  api.get('/api/centers/:id', access.public, async (req, res) => {
    const row = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    if (!row) return res.status(404).json({ error: 'Training center not found' });
    const mapped = await mapCenterRow(row);
    if (canSeeCenter(req, row.id)) return res.json(mapped);
    if (!['approved', 'active'].includes(row.status)) throw notFound('Training center not found', 'المركز غير موجود.');
    res.json(publicCenter(mapped));
  });

  // 4. Center Manager Updates Business Profile (Tenant Isolated)
  api.put('/api/centers/:id', access.centerAdmin, async (req, res) => {
    const current = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    if (!current) return res.status(404).json({ error: 'Training center not found' });

    const c = req.body;
    const now = new Date().toISOString();

    await db.prepare(`
      UPDATE training_centers SET
        name = ?, name_ar = ?, logo_url = ?, email = ?, phone = ?,
        contact_person_name = ?, contact_person_phone = ?,
        location_area = ?, location_area_ar = ?, address = ?, address_ar = ?,
        coordinates_json = ?, points_json = ?,
        service_areas_json = ?, services_offered_json = ?, transmissions_offered_json = ?,
        declared_instructors_count = ?, documents_json = ?, session_duration_minutes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      c.name ?? current.name,
      c.nameAr ?? current.name_ar,
      c.logoUrl ?? current.logo_url,
      c.email ?? current.email,
      c.phone ?? current.phone,
      c.contactPersonName ?? current.contact_person_name,
      c.contactPersonPhone ?? current.contact_person_phone,
      c.locationArea ?? current.location_area,
      c.locationAreaAr ?? current.location_area_ar,
      c.address ?? current.address,
      c.addressAr ?? current.address_ar,
      c.coordinates ? JSON.stringify(c.coordinates) : current.coordinates_json,
      c.points ? JSON.stringify(c.points) : current.points_json,
      c.serviceAreas ? JSON.stringify(c.serviceAreas) : current.service_areas_json,
      c.servicesOffered ? JSON.stringify(c.servicesOffered) : current.services_offered_json,
      c.transmissionsOffered ? JSON.stringify(c.transmissionsOffered) : current.transmissions_offered_json,
      c.declaredInstructorsCount !== undefined ? Number(c.declaredInstructorsCount) : current.declared_instructors_count,
      c.documents ? JSON.stringify(c.documents) : current.documents_json,
      c.sessionDurationMinutes !== undefined
        ? normalizeSessionDurationMinutes(c.sessionDurationMinutes, 120)
        : normalizeSessionDurationMinutes(current.session_duration_minutes, 120),
      now,
      req.params.id
    );

    const updated = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id);
    res.json({ success: true, center: await mapCenterRow(updated) });
  });

  // 5. Admin Controls Training Center Approval, Suspension & Commission Agreement
  api.put('/api/centers/:id/admin', access.admin, async (req, res) => {
    const actor = getActorContext(req);
    if (actor.role !== 'admin') {
      return res.status(403).json({ error: 'Only Drevo Admins can manage partner status and commissions.' });
    }
    const current = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    if (!current) return res.status(404).json({ error: 'Training center not found' });

    const {
      status,
      adminNotes,
      basePriceEgp,
      commissionRate,
      packagePricing,
      agreementTerms,
      logoUrl,
      name,
      nameAr,
      locationArea,
      locationAreaAr,
      address,
      addressAr,
      coordinates,
      points,
      sessionDurationMinutes,
    } = req.body;
    const now = new Date().toISOString();

    const newStatus = status ?? current.status;
    const newNotes = adminNotes !== undefined ? adminNotes : current.admin_notes;
    const newBasePrice =
      basePriceEgp !== undefined ? Math.max(0, Number(basePriceEgp) || 0) : Number(current.base_price_egp ?? 3000);
    const newRate = commissionRate !== undefined ? Number(commissionRate) : Number(current.commission_rate ?? 0.15);
    const newCustomerPrice = computeCustomerPriceEgp(newBasePrice, newRate);
    const existingPkgPricing = JSON.parse(current.package_pricing_json || '{}');
    const newPackagePricing = sanitizePackagePricingMap(
      packagePricing !== undefined ? packagePricing : existingPkgPricing,
      newRate,
      newBasePrice
    );
    const newTerms = agreementTerms !== undefined ? agreementTerms : current.agreement_terms;
    const newLogoUrl = logoUrl !== undefined ? logoUrl : current.logo_url;
    const newName = name !== undefined ? name : current.name;
    const newNameAr = nameAr !== undefined ? nameAr : current.name_ar;
    const resolvedArea = locationArea !== undefined ? resolveAreaBilingualLabels(locationArea) : null;
    const newLocationArea = resolvedArea ? resolvedArea.en : current.location_area;
    const newLocationAreaAr =
      locationAreaAr !== undefined && locationAreaAr !== locationArea
        ? locationAreaAr
        : resolvedArea
        ? resolvedArea.ar
        : current.location_area_ar;
    const newAddress = address !== undefined ? address : current.address;
    const newAddressAr = addressAr !== undefined ? addressAr : current.address_ar;
    const newCoordsJson = coordinates ? JSON.stringify(coordinates) : current.coordinates_json;
    const newPointsJson = Array.isArray(points) ? JSON.stringify(points) : current.points_json;
    const newSessionDurationMinutes =
      sessionDurationMinutes !== undefined
        ? normalizeSessionDurationMinutes(sessionDurationMinutes, 120)
        : normalizeSessionDurationMinutes(current.session_duration_minutes, 120);

    await db.prepare(`
      UPDATE training_centers
      SET status = ?, admin_notes = ?, base_price_egp = ?, commission_rate = ?, customer_price_egp = ?,
          package_pricing_json = ?, agreement_terms = ?, logo_url = ?, name = ?, name_ar = ?,
          location_area = ?, location_area_ar = ?, address = ?, address_ar = ?,
          coordinates_json = ?, points_json = ?, session_duration_minutes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      newStatus,
      newNotes,
      newBasePrice,
      newRate,
      newCustomerPrice,
      JSON.stringify(newPackagePricing),
      newTerms,
      newLogoUrl,
      newName,
      newNameAr,
      newLocationArea,
      newLocationAreaAr,
      newAddress,
      newAddressAr,
      newCoordsJson,
      newPointsJson,
      newSessionDurationMinutes,
      now,
      req.params.id
    );

    if (newStatus === 'suspended') {
      for (const u of await db.prepare('SELECT id FROM center_users WHERE center_id = ?').all(req.params.id) as any[]) await revokeAllSessions('center_user', u.id);
      closeStreamsFor(req.params.id);
    }

    let cascadedDriversCount = 0;
    // A suspended centre hides its coaches; each coach keeps their own status.
    if (newStatus === 'approved') {
      const info = await db
        .prepare("UPDATE instructors SET status = 'active', verified = 1 WHERE center_id = ? AND provider_type = 'center_driver' AND status = 'pending' AND national_id <> '' AND license_number <> ''")
        .run(req.params.id);
      cascadedDriversCount = Number(info.changes || 0);
    }

    await pushNotification({
      recipientRole: 'center_manager',
      recipientId: req.params.id,
      eventType: 'partner_status_changed',
      titleEn: newStatus === 'approved' ? 'Center & Drivers Activated' : 'Center & Drivers Deactivated',
      titleAr: newStatus === 'approved' ? 'تم تفعيل المركز والمدربين' : 'تم إيقاف المركز وجميع مدربيه',
      messageEn:
        newNotes ||
        `Status: ${newStatus} (${cascadedDriversCount} center driver(s) updated) · Center Base: ${newBasePrice} EGP · Admin Fee: ${Math.round(newRate * 100)}% · Customer Rate: ${newCustomerPrice} EGP.`,
      messageAr:
        newNotes ||
        `الحالة: ${newStatus} (تم تحديث ${cascadedDriversCount} مدرب) · سعر المركز: ${newBasePrice} ج.م · نسبة الإدارة: ${Math.round(newRate * 100)}% · سعر العميل: ${newCustomerPrice} ج.م.`,
    });

    const updated = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id);
    res.json({ success: true, center: await mapCenterRow(updated), cascadedDriversCount });
  });

  // 6. Center Driver Roster (Tenant-Scoped)
  api.get('/api/centers/:id/drivers', access.centerStaff, async (req, res) => {
    const center = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    if (!center) return res.status(404).json({ error: 'Training center not found' });

    const rows = await db
      .prepare("SELECT * FROM instructors WHERE center_id = ? AND COALESCE(NULLIF(TRIM(provider_type), ''), 'center_driver') = 'center_driver' AND deleted_at IS NULL ORDER BY name ASC")
      .all(req.params.id) as any[];

    res.setHeader('Cache-Control', 'no-store');
    res.json(await Promise.all(rows.map((r) => mapDriverRow(r, center))));
  });

  api.post('/api/centers/:id/drivers', access.centerStaff, async (req, res) => {
    const actor = getActorContext(req);
    const isAdminActor = actor.role === 'admin';

    const center = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    if (!center) return res.status(404).json({ error: 'Training center not found' });

    const d = req.body;

    const nowTs = new Date().toISOString();
    const selectedShifts: string[] =
      Array.isArray(d.shifts) && d.shifts.length > 0
        ? d.shifts.filter((s: string) => s === 'morning' || s === 'evening' || s === 'night')
        : ['morning'];

    const computeRangeForShifts = (shifts: string[]) => {
      if (shifts.includes('morning') && shifts.includes('evening') && shifts.includes('night')) {
        return { startTime: '00:00', endTime: '24:00' };
      }
      if (shifts.includes('morning') && shifts.includes('evening')) {
        return { startTime: '08:00', endTime: '24:00' };
      }
      if (shifts.includes('night') && shifts.includes('morning')) {
        return { startTime: '00:00', endTime: '16:00' };
      }
      if (shifts.includes('evening') && shifts.includes('night')) {
        return { startTime: '16:00', endTime: '08:00' };
      }
      if (shifts[0] === 'evening') return { startTime: '16:00', endTime: '24:00' };
      if (shifts[0] === 'night') return { startTime: '00:00', endTime: '08:00' };
      return { startTime: '08:00', endTime: '16:00' };
    };

    const driverDurationMinutes = normalizeSessionDurationMinutes(
      d.sessionDurationMinutes,
      normalizeSessionDurationMinutes(center.session_duration_minutes, 120)
    );

    // Option A: Admin assigns an existing instructor to this Training Center
    if (d.existingInstructorId) {
      if (!isAdminActor) {
        return res.status(403).json({
          success: false,
          error: 'Only platform Admin can reassign existing independent coaches.',
          errorAr: 'فقط إدارة المنصة يمكنها نقل مدرب حالي لمركز آخر.',
        });
      }
      const existing = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(d.existingInstructorId) as any;
      if (!existing) {
        return res.status(404).json({ success: false, error: 'Existing instructor not found' });
      }
      await db.prepare(`
        UPDATE instructors SET
          provider_type = 'center_driver',
          center_id = ?,
          verified = 1,
          status = 'active',
          hourly_rate_egp = COALESCE(?, hourly_rate_egp),
          vehicle_model = COALESCE(?, vehicle_model),
          location_area = COALESCE(?, location_area),
          location_area_ar = COALESCE(?, location_area_ar),
          session_duration_minutes = ?
        WHERE id = ?
      `).run(
        req.params.id,
        d.hourlyRateEgp !== undefined ? Number(d.hourlyRateEgp) : null,
        d.vehicleModel || null,
        d.locationArea || null,
        d.locationAreaAr || null,
        d.sessionDurationMinutes !== undefined
          ? driverDurationMinutes
          : normalizeSessionDurationMinutes(existing.session_duration_minutes, driverDurationMinutes),
        d.existingInstructorId
      );

      // Automatically activate parent center and cascade activation to all existing non-suspended roster drivers
      await db.prepare("UPDATE training_centers SET status = 'approved', updated_at = ? WHERE id = ?").run(nowTs, req.params.id);
      await assignDefaultPackagesToNewDriver(req.params.id, d.existingInstructorId);
      const refreshedCenter = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;

      const assigned = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(d.existingInstructorId) as any;
      await pushNotification({
        recipientRole: 'center_manager',
        recipientId: req.params.id,
        eventType: 'driver_assigned',
        titleEn: 'New Instructor Assigned & Center Activated',
        titleAr: 'تم تعيين مدرب جديد وتفعيل المركز',
        messageEn: `Drevo Admin assigned ${assigned.name} to your center roster and ensured center activation.`,
        messageAr: `قامت إدارة Drevo بتعيين الكابتن ${assigned.name_ar || assigned.name} وتفعيل مركزك.`,
      });
      return res.json({ success: true, driver: await mapDriverRow(assigned, refreshedCenter), center: await mapCenterRow(refreshedCenter) });
    }

    // Option B: Admin creates and adds a new vetted instructor directly to this Training Center
    const nameCheck = validateEgyptianPersonName(d.name, 'coach');
    if (!nameCheck.valid) {
      return res.status(400).json({ success: false, error: nameCheck.errorEn, errorAr: nameCheck.errorAr });
    }
    const mobileCheck = normalizeEgyptianMobile(d.phone);
    if (!mobileCheck.valid) {
      return res.status(400).json({ success: false, error: mobileCheck.errorEn, errorAr: mobileCheck.errorAr });
    }
    const phoneConflict = await findPhoneConflictForRole({
      localPhone: mobileCheck.local,
      targetRole: 'coach',
    });
    if (phoneConflict.conflict) {
      return res.status(409).json({
        success: false,
        code: phoneConflict.code,
        error: phoneConflict.errorEn,
        errorAr: phoneConflict.errorAr,
      });
    }
    const vehicleCheck = validateVehicleModel(d.vehicleModel || 'Hyundai Elantra 2024 (Dual Controls)');
    if (!vehicleCheck.valid) {
      return res.status(400).json({ success: false, error: vehicleCheck.errorEn, errorAr: vehicleCheck.errorAr });
    }
    const yearCheck = validateVehicleYear(d.vehicleYear ?? 2024);
    if (!yearCheck.valid) {
      return res.status(400).json({ success: false, error: yearCheck.errorEn, errorAr: yearCheck.errorAr });
    }
    const transCheck = validateTransmissionValue(d.transmission || 'automatic', true);
    if (!transCheck.valid) {
      return res.status(400).json({ success: false, error: transCheck.errorEn, errorAr: transCheck.errorAr });
    }
    const genderCheck = validateGenderValue(d.gender || 'male', true);
    if (!genderCheck.valid) {
      return res.status(400).json({ success: false, error: genderCheck.errorEn, errorAr: genderCheck.errorAr });
    }
    let validatedNid = '';
    let derivedAge: number | undefined;
    if (d.nationalIdNumber) {
      const nidCheck = validateEgyptianNationalId(d.nationalIdNumber, { minAge: 21, maxAge: 70 });
      if (!nidCheck.valid) {
        return res.status(400).json({ success: false, error: nidCheck.errorEn, errorAr: nidCheck.errorAr });
      }
      validatedNid = nidCheck.value;
      derivedAge = nidCheck.age;
    }
    const licenseVal = d.licenseNumber || '';
    const licCheck = licenseVal ? validateEgyptianLicenseNumber(licenseVal) : { valid: true, value: '', errorEn: '', errorAr: '' };
    if (!licCheck.valid) {
      return res.status(400).json({ success: false, error: licCheck.errorEn, errorAr: licCheck.errorAr });
    }
    const credConflict = await findInstructorCredentialConflict({
      nationalId: d.nationalIdNumber ? validatedNid : undefined,
      licenseNumber: d.licenseNumber ? licCheck.value : undefined,
    });
    if (credConflict.conflict) {
      return res.status(409).json({
        success: false,
        code: credConflict.code,
        error: credConflict.errorEn,
        errorAr: credConflict.errorAr,
      });
    }
    const expCheck = validateExperienceYears(d.experienceYears ?? 4, derivedAge);
    if (!expCheck.valid) {
      return res.status(400).json({ success: false, error: expCheck.errorEn, errorAr: expCheck.errorAr });
    }
    const avatarCheck = validateSafeMediaUrl(d.avatar);
    if (!avatarCheck.valid) {
      return res.status(400).json({ success: false, error: avatarCheck.errorEn, errorAr: avatarCheck.errorAr });
    }

    const driverId = `cdrv-${crypto.randomUUID()}`;
    const range = computeRangeForShifts(selectedShifts);
    const weekDaysSeed = [
      { day: 'Saturday', dayAr: 'السبت', enabled: true },
      { day: 'Sunday', dayAr: 'الأحد', enabled: true },
      { day: 'Monday', dayAr: 'الإثنين', enabled: true },
      { day: 'Tuesday', dayAr: 'الثلاثاء', enabled: true },
      { day: 'Wednesday', dayAr: 'الأربعاء', enabled: true },
      { day: 'Thursday', dayAr: 'الخميس', enabled: true },
      { day: 'Friday', dayAr: 'الجمعة', enabled: false },
    ];

    const defaultWorkingHours =
      Array.isArray(d.workingHours) && d.workingHours.length > 0
        ? d.workingHours
        : weekDaysSeed.map((wd) => ({
            day: wd.day,
            dayAr: wd.dayAr,
            enabled: wd.enabled,
            startTime: range.startTime,
            endTime: range.endTime,
            shifts: wd.enabled ? selectedShifts : [],
          }));

    const defaultSlots =
      Array.isArray(d.availableSlots) && d.availableSlots.length > 0
        ? d.availableSlots
        : weekDaysSeed
            .filter((wd) => wd.enabled)
            .slice(0, 3)
            .flatMap((wd, idx) =>
              selectedShifts.map((sh) => ({
                id: `slot-${driverId}-${idx}-${sh}`,
                dayEn: wd.day,
                dayAr: wd.dayAr,
                dateString: wd.day,
                timeSlot: generateShiftTimeSlots(sh as any, driverDurationMinutes)[0],
                isBooked: false,
              }))
            );

    const galleryPhotos = Array.isArray(d.galleryPhotos)
      ? d.galleryPhotos
      : Array.isArray(d.imageUrls)
      ? d.imageUrls
      : [];
    const videoReels = Array.isArray(d.videoReels)
      ? d.videoReels
      : Array.isArray(d.videoLinks)
      ? d.videoLinks.filter(Boolean).map((url: string, idx: number) => ({
          id: `reel-${driverId}-${idx + 1}`,
          title: `Driving Lesson Preview #${idx + 1}`,
          titleAr: `فيديو تعريفي للقيادة #${idx + 1}`,
          duration: '00:45',
          thumbnail: galleryPhotos[0] || d.avatar || '',
          videoUrl: url,
          viewsCount: 0,
          topic: 'Practical Teaching & Vehicle Tour',
          topicAr: 'شرح عملي وجولة داخل السيارة',
        }))
      : [];
    const resolvedDriverArea = resolveAreaBilingualLabels(d.locationArea || center.location_area);
    const driverAreaAr =
      d.locationAreaAr && d.locationAreaAr !== d.locationArea
        ? d.locationAreaAr
        : resolvedDriverArea.ar;

    const isCenterApproved = center.status === 'approved' || center.status === 'active';
    // Without a national ID and licence the coach stays hidden until they are added.
    const documentsComplete = Boolean(validatedNid && licCheck.value);
    const driverVerified = documentsComplete && (isAdminActor || isCenterApproved) ? 1 : 0;
    const driverStatus = driverVerified ? 'active' : 'pending';

    const centerFallbackCoords = parseCoordinatesJson(center.coordinates_json, center.location_area);
    const driverLat =
      d.coordinates?.lat !== undefined
        ? Number(d.coordinates.lat)
        : d.lat !== undefined
        ? Number(d.lat)
        : centerFallbackCoords.lat;
    const driverLng =
      d.coordinates?.lng !== undefined
        ? Number(d.coordinates.lng)
        : d.lng !== undefined
        ? Number(d.lng)
        : centerFallbackCoords.lng;
    const driverPointsJson = Array.isArray(d.points) ? JSON.stringify(d.points) : '[]';

    await db.prepare(`
      INSERT INTO instructors (
        id, name, name_ar, gender, avatar, rating, reviews_count, phone,
        vehicle_model, vehicle_year, transmission, location_area, location_area_ar,
        address, address_ar, lat, lng, points_json,
        hourly_rate_egp, bio, bio_ar, verified, status, badges_json,
        national_id, license_number, rokhsa_expiry, criminal_record_checked,
        completed_lessons, pass_rate, match_score, cancellation_rate,
        penalty_fines_total_egp, rejection_count_30d, available_slots_json,
        video_reels_json, gallery_photos_json,
        provider_type, center_id, experience_years, qualifications_json, working_hours_json,
        session_duration_minutes
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        0, 97.0, 96, 0,
        0, 0, ?,
        ?, ?,
        'center_driver', ?, ?, ?, ?,
        ?
      )
    `).run(
      driverId,
      nameCheck.value,
      d.nameAr ? validateEgyptianPersonName(d.nameAr, 'coach').value || nameCheck.value : nameCheck.value,
      genderCheck.value,
      avatarCheck.value,
      Number(d.rating) || 5.0,
      Number(d.reviewsCount) || 0,
      mobileCheck.e164,
      vehicleCheck.value,
      yearCheck.value,
      transCheck.value,
      resolvedDriverArea.en,
      driverAreaAr,
      d.address || center.address || '',
      d.addressAr || center.address_ar || d.address || '',
      driverLat,
      driverLng,
      driverPointsJson,
      Number(d.hourlyRateEgp) || 350,
      d.bio || `${center.name} certified driving instructor.`,
      d.bioAr || `مدرب قيادة معتمد لدى ${center.name_ar || center.name}.`,
      driverVerified,
      driverStatus,
      JSON.stringify(d.badges || ['Drevo Vetted', 'Center Verified', 'Dual Controls']),
      validatedNid,
      licCheck.value,
      d.rokhsaExpiry || '2028-12-31',
      d.criminalRecordChecked !== false ? 1 : 0,
      JSON.stringify(defaultSlots),
      JSON.stringify(videoReels),
      JSON.stringify(galleryPhotos),
      req.params.id,
      expCheck.value,
      JSON.stringify(d.qualifications || ['Dual-Pedal Defensive Driving', 'Moroor Test Specialist']),
      JSON.stringify(defaultWorkingHours),
      driverDurationMinutes
    );

    if (isAdminActor) {
      // Adding a driver by Admin automatically activates the training center and all its non-suspended roster drivers
      await db.prepare("UPDATE training_centers SET status = 'approved', updated_at = ? WHERE id = ?").run(nowTs, req.params.id);
      await db.prepare(`
        UPDATE instructors
        SET status = 'active', verified = 1, provider_type = 'center_driver'
        WHERE center_id = ?
          AND COALESCE(NULLIF(TRIM(provider_type), ''), 'center_driver') = 'center_driver'
          AND COALESCE(status, 'pending') NOT IN ('suspended', 'rejected')
      `).run(req.params.id);
    }
    await assignDefaultPackagesToNewDriver(req.params.id, driverId);
    const refreshedCenter = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;

    const created = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(driverId) as any;
    if (isAdminActor) {
      await pushNotification({
        recipientRole: 'center_manager',
        recipientId: req.params.id,
        eventType: 'driver_assigned',
        titleEn: 'New Instructor Added & Center Activated',
        titleAr: 'تمت إضافة مدرب جديد وتفعيل المركز',
        messageEn: `Drevo Admin added vetted instructor ${created.name} and activated your training center.`,
        messageAr: `قامت إدارة Drevo بإضافة المدرب المعتمد ${created.name_ar || created.name} وتفعيل مركزك.`,
      });
    } else {
      await pushNotification({
        recipientRole: 'admin',
        recipientId: 'admin',
        eventType: 'driver_assigned',
        titleEn: `New Instructor Added by ${center.name}`,
        titleAr: `إضافة مدرب جديد من مركز ${center.name_ar || center.name}`,
        messageEn: `${center.name} (${center.org_code}) added instructor ${created.name} (${resolvedDriverArea.en}).`,
        messageAr: `قام مركز ${center.name_ar || center.name} (${center.org_code}) بإضافة المدرب ${created.name_ar || created.name}.`,
      });
    }

    res.json({ success: true, driver: await mapDriverRow(created, refreshedCenter), center: await mapCenterRow(refreshedCenter) });
  });

  api.put('/api/centers/:id/drivers/:driverId', access.centerStaff, async (req, res) => {
    const actor = getActorContext(req);
    const isAdminActor = actor.role === 'admin';
    const center = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    const current = await db
      .prepare("SELECT * FROM instructors WHERE id = ? AND center_id = ? AND COALESCE(NULLIF(TRIM(provider_type), ''), 'center_driver') = 'center_driver'")
      .get(req.params.driverId, req.params.id) as any;

    if (!current) {
      return res.status(404).json({ error: 'Driver not found in this training center' });
    }

    const d = req.body || {};

    let nextName = current.name;
    if (d.name !== undefined) {
      const nc = validateEgyptianPersonName(d.name, 'coach');
      if (!nc.valid) return res.status(400).json({ success: false, error: nc.errorEn, errorAr: nc.errorAr });
      nextName = nc.value;
    }
    let nextPhone = current.phone;
    if (d.phone !== undefined) {
      const mc = normalizeEgyptianMobile(d.phone);
      if (!mc.valid) return res.status(400).json({ success: false, error: mc.errorEn, errorAr: mc.errorAr });
      const phoneConflict = await findPhoneConflictForRole({
        localPhone: mc.local,
        targetRole: 'coach',
        excludeId: req.params.driverId,
        allowSameRoleSelfUpdate: true,
      });
      if (phoneConflict.conflict) {
        return res.status(409).json({
          success: false,
          code: phoneConflict.code,
          error: phoneConflict.errorEn,
          errorAr: phoneConflict.errorAr,
        });
      }
      nextPhone = mc.e164;
    }
    let nextVehicleModel = current.vehicle_model;
    if (d.vehicleModel !== undefined) {
      const vc = validateVehicleModel(d.vehicleModel);
      if (!vc.valid) return res.status(400).json({ success: false, error: vc.errorEn, errorAr: vc.errorAr });
      nextVehicleModel = vc.value;
    }
    let nextVehicleYear = current.vehicle_year;
    if (d.vehicleYear !== undefined) {
      const vyc = validateVehicleYear(d.vehicleYear);
      if (!vyc.valid) return res.status(400).json({ success: false, error: vyc.errorEn, errorAr: vyc.errorAr });
      nextVehicleYear = vyc.value;
    }
    let nextLicense = current.license_number;
    if (d.licenseNumber !== undefined) {
      const lc = validateEgyptianLicenseNumber(d.licenseNumber);
      if (!lc.valid) return res.status(400).json({ success: false, error: lc.errorEn, errorAr: lc.errorAr });
      const credConflict = await findInstructorCredentialConflict({
        licenseNumber: lc.value,
        excludeInstructorId: req.params.driverId,
      });
      if (credConflict.conflict) {
        return res.status(409).json({
          success: false,
          code: credConflict.code,
          error: credConflict.errorEn,
          errorAr: credConflict.errorAr,
        });
      }
      nextLicense = lc.value;
    }
    let nextAvatar = current.avatar;
    if (d.avatar !== undefined) {
      const avc = validateSafeMediaUrl(d.avatar, current.avatar);
      if (!avc.valid) return res.status(400).json({ success: false, error: avc.errorEn, errorAr: avc.errorAr });
      nextAvatar = avc.value;
    }
    let nextBio = current.bio;
    if (d.bio !== undefined) {
      const bc = validateSafeText(d.bio, { labelEn: 'Bio', labelAr: 'النبذة', maxLen: 500 });
      if (!bc.valid) return res.status(400).json({ success: false, error: bc.errorEn, errorAr: bc.errorAr });
      nextBio = bc.value || current.bio;
    }
    let nextBioAr = current.bio_ar;
    if (d.bioAr !== undefined) {
      const bac = validateSafeText(d.bioAr, { labelEn: 'Bio (Arabic)', labelAr: 'النبذة بالعربية', maxLen: 500 });
      if (!bac.valid) return res.status(400).json({ success: false, error: bac.errorEn, errorAr: bac.errorAr });
      nextBioAr = bac.value || current.bio_ar;
    }

    // Center managers may update their own instructors' profile/vehicle/shifts/slots, while Admin retains exclusive control over verified/status.
    // Auto-heal stuck pending/unverified drivers when their parent center is already approved (never overriding suspended/rejected).
    const isCenterApproved = Boolean(center && (center.status === 'approved' || center.status === 'active'));
    const isStuckPendingUnderApprovedCenter =
      isCenterApproved &&
      current.status !== 'suspended' &&
      current.status !== 'rejected' &&
      (!current.verified || !current.status || current.status === 'pending');
    const resolvedVerified =
      isAdminActor && d.verified !== undefined
        ? d.verified
          ? 1
          : 0
        : isStuckPendingUnderApprovedCenter
        ? 1
        : current.verified;
    const resolvedStatus =
      isAdminActor && d.status !== undefined
        ? d.status
        : isStuckPendingUnderApprovedCenter
        ? 'active'
        : current.status;

    const nextPhotos = Array.isArray(d.galleryPhotos)
      ? d.galleryPhotos
      : Array.isArray(d.imageUrls)
      ? d.imageUrls
      : JSON.parse(current.gallery_photos_json || '[]');
    const nextReels = Array.isArray(d.videoReels)
      ? d.videoReels
      : Array.isArray(d.videoLinks)
      ? d.videoLinks.filter(Boolean).map((url: string, idx: number) => ({
          id: `reel-${req.params.driverId}-${Date.now()}-${idx}`,
          title: `Driving Lesson Preview #${idx + 1}`,
          titleAr: `فيديو تعريفي للقيادة #${idx + 1}`,
          duration: '00:45',
          thumbnail: nextPhotos[0] || nextAvatar,
          videoUrl: url,
          viewsCount: 0,
          topic: 'Practical Teaching & Vehicle Tour',
          topicAr: 'شرح عملي وجولة داخل السيارة',
        }))
      : JSON.parse(current.video_reels_json || '[]');
    const nextAreaEn =
      d.locationArea !== undefined ? resolveAreaBilingualLabels(d.locationArea).en : current.location_area;
    const nextAreaAr =
      d.locationAreaAr !== undefined && d.locationAreaAr !== d.locationArea
        ? d.locationAreaAr
        : d.locationArea !== undefined
        ? resolveAreaBilingualLabels(d.locationArea).ar
        : current.location_area_ar;

    const nextDriverLat =
      d.coordinates?.lat !== undefined
        ? Number(d.coordinates.lat)
        : d.lat !== undefined
        ? Number(d.lat)
        : current.lat;
    const nextDriverLng =
      d.coordinates?.lng !== undefined
        ? Number(d.coordinates.lng)
        : d.lng !== undefined
        ? Number(d.lng)
        : current.lng;
    const nextDriverPointsJson = Array.isArray(d.points) ? JSON.stringify(d.points) : (current.points_json || '[]');

    const nextSessionDurationMinutes =
      d.sessionDurationMinutes !== undefined
        ? normalizeSessionDurationMinutes(
            d.sessionDurationMinutes,
            center?.session_duration_minutes || 120
          )
        : resolveSessionDurationMinutes(
            { sessionDurationMinutes: current.session_duration_minutes },
            center ? { sessionDurationMinutes: center.session_duration_minutes } : null,
            120
          );

    await db.prepare(`
      UPDATE instructors SET
        name = ?, name_ar = ?, gender = ?, avatar = ?, phone = ?,
        vehicle_model = ?, vehicle_year = ?, transmission = ?,
        location_area = ?, location_area_ar = ?, address = ?, address_ar = ?,
        lat = ?, lng = ?, points_json = ?, hourly_rate_egp = ?,
        bio = ?, bio_ar = ?, verified = ?, status = ?,
        license_number = ?, rokhsa_expiry = ?,
        experience_years = ?, qualifications_json = ?,
        gallery_photos_json = ?, video_reels_json = ?,
        working_hours_json = ?, available_slots_json = ?,
        session_duration_minutes = ?
      WHERE id = ? AND center_id = ?
    `).run(
      nextName,
      d.nameAr ?? current.name_ar,
      d.gender !== undefined ? (d.gender === 'female' ? 'female' : 'male') : (current.gender || 'male'),
      nextAvatar,
      nextPhone,
      nextVehicleModel,
      nextVehicleYear,
      d.transmission ?? current.transmission,
      nextAreaEn,
      nextAreaAr,
      d.address !== undefined ? d.address : (current.address || ''),
      d.addressAr !== undefined ? d.addressAr : (current.address_ar || ''),
      nextDriverLat,
      nextDriverLng,
      nextDriverPointsJson,
      d.hourlyRateEgp !== undefined ? Number(d.hourlyRateEgp) : current.hourly_rate_egp,
      nextBio,
      nextBioAr,
      resolvedVerified,
      resolvedStatus,
      nextLicense,
      d.rokhsaExpiry ?? current.rokhsa_expiry,
      d.experienceYears !== undefined ? Number(d.experienceYears) : current.experience_years,
      d.qualifications ? JSON.stringify(d.qualifications) : current.qualifications_json,
      JSON.stringify(nextPhotos),
      JSON.stringify(nextReels),
      d.workingHours ? JSON.stringify(d.workingHours) : current.working_hours_json,
      d.availableSlots ? JSON.stringify(d.availableSlots) : current.available_slots_json,
      nextSessionDurationMinutes,
      req.params.driverId,
      req.params.id
    );

    const updated = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.driverId) as any;
    if (!isAdminActor && updated) {
      await pushNotification({
        recipientRole: 'admin',
        recipientId: 'admin',
        eventType: 'driver_assigned',
        titleEn: `Instructor Updated by ${center?.name || 'Center'}`,
        titleAr: `تحديث بيانات مدرب في ${center?.name_ar || center?.name || 'المركز'}`,
        messageEn: `${center?.name || 'Center'} updated instructor ${updated.name}.`,
        messageAr: `قام المركز بتحديث بيانات المدرب ${updated.name_ar || updated.name}.`,
      });
    }
    res.json({ success: true, driver: await mapDriverRow(updated, center) });
  });

  api.delete('/api/centers/:id/drivers/:driverId', access.centerAdmin, async (req, res) => {
    const actor = getActorContext(req);
    const isAdminActor = actor.role === 'admin';
    const center = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(req.params.id) as any;
    const current = await db
      .prepare("SELECT * FROM instructors WHERE id = ? AND center_id = ? AND provider_type = 'center_driver' AND deleted_at IS NULL")
      .get(req.params.driverId, req.params.id) as any;

    if (!current) {
      return res.status(404).json({
        success: false,
        error: 'Instructor not found in this training center',
        errorAr: 'لم يتم العثور على هذا المدرب في المركز',
      });
    }

    await db.prepare('DELETE FROM instructor_package_assignments WHERE instructor_id = ? AND center_id = ?').run(
      req.params.driverId,
      req.params.id
    );
    const open = await db
      .prepare("SELECT 1 AS x FROM sessions WHERE instructor_id = ? AND status IN ('held','requested','confirmed','reschedule_requested','in_progress') LIMIT 1")
      .get(req.params.driverId);
    if (open) throw conflict('COACH_HAS_LESSONS', 'This coach still has upcoming lessons. Move or cancel them first.', 'لدى هذا المدرب حصص قادمة. انقلها أو ألغها أولاً.');
    // Kept as a closed record because past lessons and payments refer to it.
    await db.prepare("UPDATE instructors SET status = 'deleted', verified = 0, deleted_at = now(), phone = 'deleted:' || id, national_id = '', license_number = '' WHERE id = ?").run(req.params.driverId);
    await revokeAllSessions('instructor', req.params.driverId);

    if (!isAdminActor) {
      await pushNotification({
        recipientRole: 'admin',
        recipientId: 'admin',
        eventType: 'driver_assigned',
        titleEn: `Instructor Removed by ${center?.name || 'Center'}`,
        titleAr: `حذف مدرب من ${center?.name_ar || center?.name || 'المركز'}`,
        messageEn: `${center?.name || 'Center'} removed instructor ${current.name}.`,
        messageAr: `قام المركز بحذف المدرب ${current.name_ar || current.name}.`,
      });
    }

    res.json({ success: true, deletedId: req.params.driverId });
  });

  // 6b. Center Training Packages CRUD (Tenant-Scoped)
  api.get('/api/centers/:id/packages', access.centerStaff, async (req, res) => {
    const rows = await db
      .prepare('SELECT * FROM center_packages WHERE center_id = ? ORDER BY sort_order ASC, created_at ASC')
      .all(req.params.id) as any[];
    res.json(rows.map(mapCenterPackageRow));
  });

  api.post('/api/centers/:id/packages', access.centerStaff, async (req, res) => {
    const center = await db.prepare('SELECT id FROM training_centers WHERE id = ?').get(req.params.id) as any;
    if (!center) {
      return res.status(404).json({ success: false, error: 'Training center not found', errorAr: 'المركز غير موجود' });
    }
    const check = validateCenterPackagePayload(req.body);
    if (!check.valid || !check.sanitized) {
      return res.status(400).json({ success: false, error: check.errorEn, errorAr: check.errorAr });
    }
    const s = check.sanitized;
    const nowTs = new Date().toISOString();
    const maxOrderRow = await db
      .prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM center_packages WHERE center_id = ?')
      .get(req.params.id) as { m: number };
    const sortOrder = req.body?.sortOrder !== undefined ? s.sortOrder : Number(maxOrderRow?.m ?? -1) + 1;
    const pkgId = `cpkg-${crypto.randomUUID()}`;

    await db.prepare(`
      INSERT INTO center_packages (
        id, center_id, title, title_ar, description, description_ar,
        session_duration_minutes, sessions_count, price_egp,
        learn_items_json, transmission, active, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      pkgId,
      req.params.id,
      s.title,
      s.titleAr,
      s.description,
      s.descriptionAr,
      s.sessionDurationMinutes,
      s.sessionsCount,
      s.priceEgp,
      JSON.stringify(s.learnItems),
      s.transmission,
      s.active ? 1 : 0,
      sortOrder,
      nowTs,
      nowTs
    );

    // Materialize default assignment rows for existing drivers in this center (NULL overrides = inherit live)
    const existingDrivers = await db
      .prepare("SELECT id FROM instructors WHERE center_id = ? AND provider_type = 'center_driver'")
      .all(req.params.id) as Array<{ id: string }>;
    if (existingDrivers.length > 0) {
      const assignStmt = db.prepare(`
        INSERT INTO instructor_package_assignments (
          id, center_id, instructor_id, package_id, enabled, updated_at
        ) VALUES (?, ?, ?, ?, 1, ?) ON CONFLICT DO NOTHING
      `);
      for (const drv of existingDrivers) {
        await assignStmt.run(`ipa-${drv.id}-${pkgId}`, req.params.id, drv.id, pkgId, nowTs);
      }
    }

    const created = await db.prepare('SELECT * FROM center_packages WHERE id = ?').get(pkgId) as any;
    res.json({ success: true, package: mapCenterPackageRow(created) });
  });

  api.put('/api/centers/:id/packages/:packageId', access.centerStaff, async (req, res) => {
    const existingRow = await db
      .prepare('SELECT * FROM center_packages WHERE id = ? AND center_id = ?')
      .get(req.params.packageId, req.params.id) as any;
    if (!existingRow) {
      return res.status(404).json({ success: false, error: 'Package not found in this center', errorAr: 'الباقة غير موجودة في هذا المركز' });
    }
    const existing = mapCenterPackageRow(existingRow);
    const check = validateCenterPackagePayload(req.body, existing);
    if (!check.valid || !check.sanitized) {
      return res.status(400).json({ success: false, error: check.errorEn, errorAr: check.errorAr });
    }
    const s = check.sanitized;
    const nowTs = new Date().toISOString();

    await db.prepare(`
      UPDATE center_packages SET
        title = ?, title_ar = ?, description = ?, description_ar = ?,
        session_duration_minutes = ?, sessions_count = ?, price_egp = ?,
        learn_items_json = ?, transmission = ?, active = ?, sort_order = ?, updated_at = ?
      WHERE id = ? AND center_id = ?
    `).run(
      s.title,
      s.titleAr,
      s.description,
      s.descriptionAr,
      s.sessionDurationMinutes,
      s.sessionsCount,
      s.priceEgp,
      JSON.stringify(s.learnItems),
      s.transmission,
      s.active ? 1 : 0,
      s.sortOrder,
      nowTs,
      req.params.packageId,
      req.params.id
    );

    const updated = await db.prepare('SELECT * FROM center_packages WHERE id = ?').get(req.params.packageId) as any;
    res.json({ success: true, package: mapCenterPackageRow(updated) });
  });

  api.delete('/api/centers/:id/packages/:packageId', access.centerAdmin, async (req, res) => {
    const existingRow = await db
      .prepare('SELECT id FROM center_packages WHERE id = ? AND center_id = ?')
      .get(req.params.packageId, req.params.id) as any;
    if (!existingRow) {
      return res.status(404).json({ success: false, error: 'Package not found in this center', errorAr: 'الباقة غير موجودة في هذا المركز' });
    }
    await db.prepare('DELETE FROM instructor_package_assignments WHERE package_id = ? AND center_id = ?').run(
      req.params.packageId,
      req.params.id
    );
    await db.prepare('DELETE FROM center_packages WHERE id = ? AND center_id = ?').run(
      req.params.packageId,
      req.params.id
    );
    res.json({ success: true, deletedId: req.params.packageId });
  });

  // 6c. Per-Instructor Package Assignments & Overrides (Tenant-Scoped)
  api.get('/api/centers/:id/drivers/:driverId/packages', access.centerStaff, async (req, res) => {
    const driver = await db
      .prepare("SELECT id, center_id, provider_type FROM instructors WHERE id = ? AND center_id = ? AND provider_type = 'center_driver' AND deleted_at IS NULL")
      .get(req.params.driverId, req.params.id) as any;
    if (!driver) {
      return res.status(404).json({ success: false, error: 'Instructor not found in this training center', errorAr: 'لم يتم العثور على هذا المدرب في المركز' });
    }
    res.json({
      success: true,
      packages: await getEffectivePackagesForInstructor(driver, { includeDisabled: true }),
    });
  });

  api.put('/api/centers/:id/drivers/:driverId/packages', access.centerStaff, async (req, res) => {
    const driver = await db
      .prepare("SELECT id, center_id, provider_type FROM instructors WHERE id = ? AND center_id = ? AND provider_type = 'center_driver' AND deleted_at IS NULL")
      .get(req.params.driverId, req.params.id) as any;
    if (!driver) {
      return res.status(404).json({ success: false, error: 'Instructor not found in this training center', errorAr: 'لم يتم العثور على هذا المدرب في المركز' });
    }

    const assignments = Array.isArray(req.body?.assignments) ? req.body.assignments : null;
    if (!assignments) {
      return res.status(400).json({ success: false, error: 'assignments array is required', errorAr: 'بيانات الباقات غير صالحة' });
    }

    const centerPkgRows = await db
      .prepare('SELECT id FROM center_packages WHERE center_id = ?')
      .all(req.params.id) as Array<{ id: string }>;
    const validPkgIds = new Set(centerPkgRows.map((p) => String(p.id)));
    const nowTs = new Date().toISOString();

    const deleteStmt = db.prepare(
      'DELETE FROM instructor_package_assignments WHERE center_id = ? AND instructor_id = ? AND package_id = ?'
    );
    const upsertStmt = db.prepare(`
      INSERT INTO instructor_package_assignments (
        id, center_id, instructor_id, package_id, enabled,
        custom_title, custom_title_ar, custom_session_duration_minutes,
        custom_sessions_count, custom_price_egp, custom_learn_items_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(instructor_id, package_id) DO UPDATE SET
        enabled = excluded.enabled,
        custom_title = excluded.custom_title,
        custom_title_ar = excluded.custom_title_ar,
        custom_session_duration_minutes = excluded.custom_session_duration_minutes,
        custom_sessions_count = excluded.custom_sessions_count,
        custom_price_egp = excluded.custom_price_egp,
        custom_learn_items_json = excluded.custom_learn_items_json,
        updated_at = excluded.updated_at
    `);

    for (const item of assignments) {
      const pkgId = String(item?.packageId || '');
      if (!validPkgIds.has(pkgId)) continue;

      if (item.resetToDefault) {
        await deleteStmt.run(req.params.id, req.params.driverId, pkgId);
        continue;
      }

      const enabled = item.enabled !== false ? 1 : 0;
      const customTitle =
        typeof item.customTitle === 'string' && item.customTitle.trim()
          ? item.customTitle.trim().slice(0, 120)
          : null;
      const customTitleAr =
        typeof item.customTitleAr === 'string' && item.customTitleAr.trim()
          ? item.customTitleAr.trim().slice(0, 120)
          : null;

      let customDuration: number | null = null;
      if (item.customSessionDurationMinutes !== null && item.customSessionDurationMinutes !== undefined && item.customSessionDurationMinutes !== '') {
        const dVal = Number(item.customSessionDurationMinutes);
        if (!Number.isFinite(dVal) || dVal < 30 || dVal > 360) {
          return res.status(400).json({
            success: false,
            error: 'Custom session duration must be between 30 and 360 minutes.',
            errorAr: 'مدة الحصة المخصصة يجب أن تكون بين 30 و360 دقيقة.',
          });
        }
        customDuration = Math.round(dVal);
      }

      let customSessions: number | null = null;
      if (item.customSessionsCount !== null && item.customSessionsCount !== undefined && item.customSessionsCount !== '') {
        const sVal = Number(item.customSessionsCount);
        if (!Number.isFinite(sVal) || !Number.isInteger(sVal) || sVal < 1 || sVal > 100) {
          return res.status(400).json({
            success: false,
            error: 'Custom number of sessions must be a whole number between 1 and 100.',
            errorAr: 'عدد الحصص المخصص يجب أن يكون بين 1 و100.',
          });
        }
        customSessions = sVal;
      }

      let customPrice: number | null = null;
      if (item.customPriceEgp !== null && item.customPriceEgp !== undefined && item.customPriceEgp !== '') {
        const pVal = Number(item.customPriceEgp);
        if (!Number.isFinite(pVal) || pVal <= 0 || pVal > 500000) {
          return res.status(400).json({
            success: false,
            error: 'Custom price must be greater than 0 EGP.',
            errorAr: 'السعر المخصص يجب أن يكون أكبر من 0 ج.م.',
          });
        }
        customPrice = Math.round(pVal);
      }

      let customLearnItemsJson: string | null = null;
      if (Array.isArray(item.customLearnItems)) {
        const cleaned = sanitizeLearnItems(item.customLearnItems);
        if (cleaned.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'Custom learning checklist must contain at least one item.',
            errorAr: 'قائمة ما سيتعلمه المتدرب يجب أن تحتوي على عنصر واحد على الأقل.',
          });
        }
        customLearnItemsJson = JSON.stringify(cleaned);
      }

      await upsertStmt.run(
        `ipa-${req.params.driverId}-${pkgId}`,
        req.params.id,
        req.params.driverId,
        pkgId,
        enabled,
        customTitle,
        customTitleAr,
        customDuration,
        customSessions,
        customPrice,
        customLearnItemsJson,
        nowTs
      );
    }

    res.json({
      success: true,
      packages: await getEffectivePackagesForInstructor(driver, { includeDisabled: true }),
    });
  });

  // 7. Center Assigned Bookings & Schedule (Tenant-Scoped)
}
