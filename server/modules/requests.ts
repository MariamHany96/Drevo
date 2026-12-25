import crypto from 'node:crypto';
import type { Request } from 'express';
import { db, lock, withTransaction } from '../db/client.ts';
import { access, type Api } from '../http/router.ts';
import { badRequest, conflict, forbidden, HttpError } from '../http/errors.ts';
import { pushNotification } from '../services/notificationHub.ts';
import { assertSlotFree } from '../services/schedule.ts';
import { doesAreaMatch, isWildcardAllArea, resolveAreaBilingualLabels } from '../../src/core/booking/areaMatcher.ts';
import { resolveCenterPackagePrice } from '../../src/core/booking/pricingPolicy.ts';
import { calculatePackageSessionsCount, generateShiftTimeSlots, normalizeSessionDurationMinutes, resolveSessionDurationMinutes, sessionDurationToHours } from '../../src/core/booking/sessionDuration.ts';
import {
  canSeeCenter, computeCustomerPriceEgp, escalateCenterRequestToWhatsapp, getActorContext, getCenterSlaSeconds, getPricingDisplayMode,
  firstNameOf, hideStudentContact, mapDriverRow, mapRequestRow, parseCoordinatesJson, resolveAreaFallbackCoords, sanitizeRequestForRole,
} from './centerShared.ts';

function assertCenterOf(req: Request, centerId: string | null) {
  if (!centerId ? req.actor?.type !== 'admin' : !canSeeCenter(req, centerId)) throw forbidden();
}
function assertRequestAccess(req: Request, row: any) {
  const a = req.actor!;
  const ok =
    a.type === 'admin' ||
    (a.type === 'student' && row.student_id === a.id) ||
    (a.type === 'center_user' && row.center_id === a.centerId) ||
    (a.type === 'instructor' && row.selected_driver_id === a.id);
  if (!ok) throw forbidden();
}
const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : undefined);
function cleanRequestBody(body: any) {
  const b = body ?? {};
  const out = {
    centerId: clip(b.centerId, 80), broadcast: b.broadcast === true, packageId: clip(b.packageId, 80),
    packageTitle: undefined as string | undefined, packageTitleAr: undefined as string | undefined,
    sessionDurationMinutes: b.sessionDurationMinutes, serviceType: clip(b.serviceType, 120),
    transmission: ['automatic', 'manual'].includes(b.transmission) ? b.transmission : 'automatic',
    locationArea: clip(b.locationArea, 160), locationAreaAr: clip(b.locationAreaAr, 160),
    preferredDate: clip(b.preferredDate, 80), preferredTime: clip(b.preferredTime, 60), notes: clip(b.notes, 500) ?? '',
  };
  if (!out.preferredDate) throw badRequest('Choose a preferred date.', 'اختر اليوم المفضل.');
  return out;
}

/** First partner to accept wins. The lock makes two simultaneous accepts take turns. */
async function claimRequest(id: string, status: 'awaiting_driver_selection' | 'driver_proposed', data: { amountEgp?: number; proposals?: any[] } = {}) {
  await withTransaction(async () => {
    const first = await db.prepare('SELECT broadcast_group_id FROM center_booking_requests WHERE id = ?').get(id);
    const group = first?.broadcast_group_id as string | null;
    await lock(`request:${group ?? id}`);
    const latest = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(id);
    const taken = conflict('ALREADY_CLAIMED', 'Another partner accepted this request first.', 'سبقكم شريك آخر بقبول هذا الطلب.');
    if (!latest || !['pending', 'accepted', 'awaiting_driver_selection', 'driver_proposed'].includes(latest.status)) throw taken;
    if (latest.provider_type === 'independent' && latest.status !== 'pending') throw taken;
    await db
      .prepare(`UPDATE center_booking_requests
        SET status = ?, amount_egp = COALESCE(?, amount_egp), proposed_drivers_json = COALESCE(?, proposed_drivers_json),
            whatsapp_status = CASE WHEN whatsapp_status = 'pending' THEN 'not_needed' ELSE whatsapp_status END, updated_at = now()
        WHERE id = ?`)
      .run(status, data.amountEgp ?? null, data.proposals ? JSON.stringify(data.proposals) : null, id);
    if (group) {
      await db
        .prepare(`UPDATE center_booking_requests
          SET status = 'claimed_by_other', claimed_by_request_id = ?, rejection_reason = 'Accepted first by another partner',
              whatsapp_status = CASE WHEN whatsapp_status = 'pending' THEN 'not_needed' ELSE whatsapp_status END, updated_at = now()
          WHERE broadcast_group_id = ? AND id <> ? AND status = 'pending'`)
        .run(id, group, id);
    }
  });
}

export function registerRequestRoutes(api: Api) {
  api.get('/api/centers/:id/bookings', access.centerStaff, async (req, res) => {
    const rows = await db
      .prepare("SELECT * FROM sessions WHERE center_id = ? AND provider_type = 'training_center' ORDER BY created_at DESC")
      .all(req.params.id) as any[];

    res.json(
      rows.map((s) => ({
        id: s.id,
        requestId: s.request_id,
        studentId: s.student_id,
        studentName: s.student_name,
        studentPhone: s.student_phone,
        instructorId: s.instructor_id,
        instructorName: s.instructor_name,
        instructorAvatar: s.instructor_avatar,
        date: s.date,
        timeSlot: s.time_slot,
        durationMinutes: s.duration_minutes,
        status: s.status,
        pickupLocation: s.pickup_location,
        pickupLocationAr: s.pickup_location_ar,
        pickupCoordinates:
          s.pickup_lat !== null && s.pickup_lat !== undefined && s.pickup_lng !== null && s.pickup_lng !== undefined
            ? { lat: Number(s.pickup_lat), lng: Number(s.pickup_lng) }
            : undefined,
        selectedPoint:
          s.selected_point_json && s.selected_point_json !== '{}' ? JSON.parse(s.selected_point_json) : undefined,
        transmission: s.transmission,
        earningsEgp: s.earnings_egp,
        providerType: s.provider_type,
        centerId: s.center_id,
        centerName: s.center_name,
        studentLat: s.student_lat !== null && s.student_lat !== undefined ? Number(s.student_lat) : undefined,
        studentLng: s.student_lng !== null && s.student_lng !== undefined ? Number(s.student_lng) : undefined,
        studentLocationUpdatedAt: s.student_location_updated_at || undefined,
        liveLocationSharing: Boolean(s.live_location_sharing),
        sessionNumber: s.session_number !== null && s.session_number !== undefined ? Number(s.session_number) : undefined,
        createdAt: s.created_at,
      }))
    );
  });

  // 8. Drevo-to-Center Requests List (Tenant-filtered by centerId / studentId / driverId)
  api.get('/api/center-requests', access.signedIn, async (req, res) => {
    const { centerId, studentId, studentPhone, driverId, status } = req.query as Record<string, string>;

    // The caller only ever sees their own requests, whatever the query says.
    const me = req.actor!;
    let sql = 'SELECT * FROM center_booking_requests WHERE 1=1';
    const params: any[] = [];
    if (me.type === 'student') { sql += ' AND student_id = ?'; params.push(me.id); }
    if (me.type === 'center_user') { sql += ' AND center_id = ?'; params.push(me.centerId); }
    if (me.type === 'instructor') { sql += ' AND selected_driver_id = ?'; params.push(me.id); }
    if (centerId) {
      sql += ' AND center_id = ?';
      params.push(centerId);
    }
    if (studentId) {
      sql += ' AND student_id = ?';
      params.push(studentId);
    }
    if (driverId) {
      sql += ' AND selected_driver_id = ?';
      params.push(driverId);
    }
    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    sql += ' ORDER BY created_at DESC';

    const actor = getActorContext(req);
    let rows = await db.prepare(sql).all(...params) as any[];
    if (studentPhone) {
      const targetDigits = String(studentPhone).replace(/\D/g, '').slice(-10);
      if (targetDigits.length >= 8) {
        rows = rows.filter((row) => {
          const rowDigits = String(row.student_phone || '').replace(/\D/g, '').slice(-10);
          return rowDigits === targetDigits;
        });
      }
    }
    const mapped = await Promise.all(rows.map(async (row) => sanitizeRequestForRole(await mapRequestRow(row), actor.role)));

    // Collapse multi-center broadcast offers into 1 unified status card for student/client view
    if (!centerId && (actor.role === 'student' || req.query.audience === 'student')) {
      const grouped = new Map<string, Awaited<ReturnType<typeof mapRequestRow>>[]>();
      const standalone: Awaited<ReturnType<typeof mapRequestRow>>[] = [];
      for (const item of mapped) {
        if (item.broadcastGroupId) {
          const arr = grouped.get(item.broadcastGroupId) || [];
          arr.push(item);
          grouped.set(item.broadcastGroupId, arr);
        } else {
          standalone.push(item);
        }
      }

      const statusPriority: Record<string, number> = {
        confirmed: 7,
        completed: 6,
        driver_proposed: 5,
        awaiting_driver_selection: 4,
        accepted: 3,
        pending: 2,
        rejected: 1,
        cancelled: 0,
        claimed_by_other: -1,
      };

      const collapsed: Awaited<ReturnType<typeof mapRequestRow>>[] = [...standalone];
      for (const [, groupItems] of grouped.entries()) {
        const sorted = groupItems
          .slice()
          .sort((a, b) => (statusPriority[b.status] ?? 0) - (statusPriority[a.status] ?? 0));
        const winner = sorted[0];
        if (winner) {
          collapsed.push({
            ...winner,
            broadcastTotalTargets: Math.max(winner.broadcastTotalTargets || 1, groupItems.length),
          });
        }
      }

      collapsed.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      return res.json(collapsed);
    }

    res.json(mapped);
  });

  // 8b. Single Booking Request Status Tracking (resolves broadcast group winner cleanly)
  api.get('/api/center-requests/:id/status', access.signedIn, async (req, res) => {
    const actor = getActorContext(req);
    const row = await db
      .prepare('SELECT * FROM center_booking_requests WHERE id = ?')
      .get(req.params.id) as any;
    if (!row) {
      return res.status(404).json({ success: false, error: 'Booking request not found' });
    }
    assertRequestAccess(req, row);

    let resolved = await mapRequestRow(row);
    if (row.broadcast_group_id && req.actor!.type === 'student') {
      const groupRows = await Promise.all((
        await db
          .prepare('SELECT * FROM center_booking_requests WHERE broadcast_group_id = ?')
          .all(row.broadcast_group_id) as any[]
      ).map(mapRequestRow));

      const statusPriority: Record<string, number> = {
        confirmed: 7,
        completed: 6,
        driver_proposed: 5,
        awaiting_driver_selection: 4,
        accepted: 3,
        pending: 2,
        rejected: 1,
        cancelled: 0,
        claimed_by_other: -1,
      };
      const sorted = groupRows
        .slice()
        .sort((a, b) => (statusPriority[b.status] ?? 0) - (statusPriority[a.status] ?? 0));
      if (sorted[0]) {
        resolved = {
          ...sorted[0],
          broadcastTotalTargets: Math.max(sorted[0].broadcastTotalTargets || 1, groupRows.length),
        };
      }
    }

    const sanitized = sanitizeRequestForRole(resolved, actor.role || 'student');
    res.json({
      success: true,
      id: sanitized.id,
      status: sanitized.status,
      providerType: sanitized.providerType,
      broadcastGroupId: sanitized.broadcastGroupId,
      broadcastTotalTargets: sanitized.broadcastTotalTargets,
      proposedDrivers: sanitized.proposedDrivers || [],
      selectedDriverId: sanitized.selectedDriverId,
      confirmedSlot: sanitized.selectedSlot,
      assignedSessionId: sanitized.assignedSessionId,
      slaDeadlineAt: sanitized.slaDeadlineAt,
      updatedAt: sanitized.updatedAt,
      request: sanitized,
    });
  });

  // 9. Student Submits Request (Supports Specific Center OR Multi-Center Broadcast First-Accept-Wins)
  api.post('/api/center-requests', access.student, async (req, res) => {
    const actor = getActorContext(req);
    const student = req.actor!.student;
    const b = cleanRequestBody(req.body);
    let targetCenters: any[] = [];
    const isBroadcast = !b.centerId || b.centerId === 'auto' || b.broadcast === true;

    if (!isBroadcast) {
      const single = await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(b.centerId) as any;
      if (!single) {
        return res.status(404).json({
          success: false,
          error: 'Training center not found.',
          errorAr: 'لم يتم العثور على الجهة المحددة.',
        });
      }
      if (single.status !== 'approved') {
        return res.status(400).json({
          success: false,
          error: 'This training partner is not currently approved to accept new bookings.',
          errorAr: 'هذه الجهة غير مفعلة حالياً لاستقبال طلبات جديدة.',
        });
      }
      targetCenters = [single];
    } else {
      // Broadcast strictly to approved centers AND verified independent drivers covering the requested student area & transmission
      const approvedCenters = await db
        .prepare("SELECT * FROM training_centers WHERE status = 'approved' ORDER BY created_at DESC")
        .all() as any[];

      const activeIndependentDrivers = await db
        .prepare(
          "SELECT * FROM instructors WHERE provider_type = 'independent' AND status = 'active' AND verified = 1 ORDER BY rating DESC, reviews_count DESC"
        )
        .all() as any[];

      const hasSpecificArea =
        !isWildcardAllArea(b.locationArea) || !isWildcardAllArea(b.locationAreaAr);

      if (!hasSpecificArea) {
        return res.status(400).json({
          success: false,
          dispatchedCenterCount: 0,
          dispatchedDriverCount: 0,
          error: 'Please select your training area first so we only notify nearby centers and coaches.',
          errorAr: 'يرجى تحديد منطقتك أولاً ليتم إرسال الطلب للمراكز والمدربين المتاحين في نفس المنطقة فقط.',
        });
      }

      const requestedTrans = String(b.transmission || '').trim().toLowerCase();
      const matchingCenters = approvedCenters.filter((c) => {
        const areas = JSON.parse(c.service_areas_json || '[]') as string[];
        const trans = (JSON.parse(c.transmissions_offered_json || '[]') as string[]).map((t) =>
          String(t).trim().toLowerCase()
        );
        const areaMatch = doesAreaMatch(
          [c.location_area, c.location_area_ar, ...areas],
          [b.locationArea, b.locationAreaAr]
        );
        const transMatch =
          !requestedTrans ||
          requestedTrans === 'all' ||
          trans.length === 0 ||
          trans.includes(requestedTrans) ||
          trans.includes('both');
        return areaMatch && transMatch;
      });

      const matchingIndependentDrivers = activeIndependentDrivers.filter((d) => {
        const areaMatch = doesAreaMatch(
          [d.location_area, d.location_area_ar],
          [b.locationArea, b.locationAreaAr]
        );
        const dTrans = String(d.transmission || '').trim().toLowerCase();
        const transMatch =
          !requestedTrans ||
          requestedTrans === 'all' ||
          !dTrans ||
          dTrans === 'both' ||
          dTrans === requestedTrans;
        return areaMatch && transMatch;
      });

      // Strict area isolation: NEVER fall back to providers outside the student's chosen area
      if (matchingCenters.length === 0 && matchingIndependentDrivers.length === 0) {
        const areaLabelEn = b.locationArea || b.locationAreaAr || 'your selected area';
        const areaLabelAr = b.locationAreaAr || b.locationArea || 'منطقتك المختارة';
        return res.status(404).json({
          success: false,
          noCentersInArea: true,
          dispatchedCenterCount: 0,
          dispatchedDriverCount: 0,
          error: `No active training centers or independent coaches currently cover ${areaLabelEn}. Your request was not sent to other regions.`,
          errorAr: `لا توجد مراكز تدريب أو مدربون مستقلون مفعلون حالياً في منطقة (${areaLabelAr}). لم يتم إرسال الطلب لمناطق أخرى.`,
        });
      }

      targetCenters = matchingCenters;
      (req as any)._matchingIndependentDrivers = matchingIndependentDrivers;
    }

    const matchingIndependentDrivers: any[] = (req as any)._matchingIndependentDrivers || [];
    const totalTargets = targetCenters.length + matchingIndependentDrivers.length;

    const broadcastGroupId =
      totalTargets > 1 || isBroadcast
        ? `bcast-${Date.now()}-${crypto.randomInt(1e6)}`
        : null;
    const now = new Date().toISOString();
    const slaSeconds = await getCenterSlaSeconds();
    const slaDeadlineAt = new Date(Date.now() + slaSeconds * 1000).toISOString();
    const displayMode = await getPricingDisplayMode();
    const pkgRow = b.packageId
      ? (await db.prepare('SELECT * FROM packages WHERE id = ?').get(b.packageId) as any)
      : null;
    const requestedDurationMinutes =
      b.sessionDurationMinutes !== undefined
        ? normalizeSessionDurationMinutes(b.sessionDurationMinutes, 120)
        : null;
    const resolvedTotalSessions =
              (pkgRow?.hours
        ? calculatePackageSessionsCount(Number(pkgRow.hours), requestedDurationMinutes ?? 120)
        : Number(pkgRow?.target_lessons) || 5);

    const createdIds: string[] = [];
    let independentReqId: string | null = null;

    const insertStmt = db.prepare(`
      INSERT INTO center_booking_requests (
        id, provider_type, center_id, center_name, center_name_ar, center_logo,
        student_id, student_name, student_phone, package_id, package_title, package_title_ar,
        amount_egp, service_type, transmission, location_area, location_area_ar,
        preferred_date, preferred_time, notes, status, proposed_drivers_json,
        broadcast_group_id, broadcast_total_targets,
        total_sessions, completed_sessions, session_duration_minutes, sla_deadline_at, whatsapp_status, whatsapp_target_phone,
        created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, 'pending', '[]',
        ?, ?,
        ?, 0, ?, ?, ?, ?,
        ?, ?
      )
    `);

    await withTransaction(async () => {
      for (const [idx, tc] of targetCenters.entries()) {
        const id = `creq-${Date.now()}-${idx}-${crypto.randomInt(1e6)}`;
        const tcPackagePricing = JSON.parse(tc.package_pricing_json || '{}');
        const tcDuration =
          requestedDurationMinutes ?? normalizeSessionDurationMinutes(tc.session_duration_minutes, 120);
        const tcTotalSessions = pkgRow?.hours
          ? calculatePackageSessionsCount(Number(pkgRow.hours), tcDuration)
          : resolvedTotalSessions;
        const centerCustomerPrice =
          Number(tc.customer_price_egp) > 0
            ? Number(tc.customer_price_egp)
            : computeCustomerPriceEgp(Number(tc.base_price_egp ?? 3000), Number(tc.commission_rate ?? 0.15));
        const resolvedCenterTierPrice = resolveCenterPackagePrice(
          tcPackagePricing,
          pkgRow
            ? { id: pkgRow.id, hours: Number(pkgRow.hours) }
            : { id: b.packageId, hours: Math.max(10, Math.round(tcTotalSessions * sessionDurationToHours(tcDuration))) },
          centerCustomerPrice,
          Number(tc.commission_rate ?? 0.15)
        );
        const resolvedAmountEgp =
          displayMode === 'center_value'
            ? resolvedCenterTierPrice || centerCustomerPrice
            : Number(pkgRow?.price_egp) || 3200;

        await insertStmt.run(
          id,
          'training_center',
          tc.id,
          tc.name,
          tc.name_ar,
          tc.logo_url || '',
          student.id,
          student.name,
          student.phone,
          b.packageId || pkgRow?.id || 'pkg-foundation',
          b.packageTitle || pkgRow?.title || '10-Hour Core Foundation',
          b.packageTitleAr || pkgRow?.title_ar || 'باقة الأساسيات (١٠ ساعات)',
          resolvedAmountEgp,
          b.serviceType || 'Preferred Slot Broadcast',
          b.transmission || 'automatic',
          b.locationArea || tc.location_area,
          b.locationAreaAr || tc.location_area_ar,
          b.preferredDate,
          b.preferredTime || generateShiftTimeSlots('morning', tcDuration)[0],
          b.notes || '',
          broadcastGroupId,
          totalTargets,
          tcTotalSessions,
          tcDuration,
          slaDeadlineAt,
          'pending',
          tc.contact_person_phone || tc.phone || '',
          now,
          now
        );
        createdIds.push(id);
      }

      if (matchingIndependentDrivers.length > 0) {
        independentReqId = `ireq-${Date.now()}-${crypto.randomInt(1e6)}`;
        const fallbackArea = resolveAreaBilingualLabels(
          b.locationArea || b.locationAreaAr || matchingIndependentDrivers[0].location_area
        );
        const indepAmountEgp = Number(pkgRow?.price_egp) || 3200;
        const indepDur =
          requestedDurationMinutes ??
          normalizeSessionDurationMinutes(matchingIndependentDrivers[0]?.session_duration_minutes, 120);
        await insertStmt.run(
          independentReqId,
          'independent',
          null,
          'Local Independent Coaches',
          'المدربون المستقلون في منطقتك',
          '',
          student.id,
          student.name,
          student.phone,
          b.packageId || pkgRow?.id || 'pkg-foundation',
          b.packageTitle || pkgRow?.title || '10-Hour Core Foundation',
          b.packageTitleAr || pkgRow?.title_ar || 'باقة الأساسيات (١٠ ساعات)',
          indepAmountEgp,
          b.serviceType || 'Preferred Slot Broadcast',
          b.transmission || 'automatic',
          b.locationArea || fallbackArea.en,
          b.locationAreaAr || fallbackArea.ar,
          b.preferredDate,
          b.preferredTime || generateShiftTimeSlots('morning', indepDur)[0],
          b.notes || '',
          broadcastGroupId,
          totalTargets,
          resolvedTotalSessions,
          indepDur,
          slaDeadlineAt,
          'not_needed',
          '',
          now,
          now
        );
        createdIds.push(independentReqId);
      }
    });

    for (const [idx, tc] of targetCenters.entries()) {
      const reqId = createdIds[idx];
      await pushNotification({
        recipientRole: 'center_manager',
        recipientId: tc.id,
        requestId: reqId,
        eventType: 'new_request',
        titleEn:
          totalTargets > 1
            ? `Broadcast Offer (First Accept Wins): ${student.name}`
            : `New Drevo Booking Request (${student.name})`,
        titleAr:
          totalTargets > 1
            ? `طلب فوري (الأولوية لمن يقبل أولاً): ${student.name}`
            : `طلب تدريب جديد من Drevo (${student.name})`,
        messageEn: `${b.serviceType || 'Driving Lesson'} · ${b.transmission || 'automatic'} in ${b.locationArea || tc.location_area} (${b.preferredDate || 'Flexible'}). Auto-WhatsApp reminder in ${slaSeconds}s if unanswered.`,
        messageAr: `${b.serviceType || 'تدريب قيادة'} · ${b.locationAreaAr || tc.location_area_ar} (${b.preferredDate || 'مرن'}). سيتم إرسال تنبيه واتساب تلقائي خلال ${slaSeconds} ثانية في حال عدم الرد.`,
      });
    }

    if (independentReqId) {
      for (const drv of matchingIndependentDrivers) {
        await pushNotification({
          recipientRole: 'independent_driver',
          recipientId: drv.id,
          requestId: independentReqId!,
          eventType: 'new_request',
          titleEn: `New Student Request in ${b.locationArea || drv.location_area}`,
          titleAr: `طلب تدريب جديد في ${b.locationAreaAr || drv.location_area_ar}`,
          messageEn: `${firstNameOf(student.name)} needs ${b.transmission || 'automatic'} training (${b.preferredDate || 'Flexible'}). Accept first in your Requests inbox!`,
          messageAr: `${firstNameOf(student.name)} يطلب تدريب قيادة (${b.preferredDate || 'مرن'}). اقبل الطلب أولاً من قائمة الطلبات الواردة!`,
        });
      }
    }

    // Notify Admin immediately on every incoming Drive Request
    const areaEn = b.locationArea || targetCenters[0]?.location_area || matchingIndependentDrivers[0]?.location_area || 'Cairo';
    const areaAr = b.locationAreaAr || targetCenters[0]?.location_area_ar || matchingIndependentDrivers[0]?.location_area_ar || 'القاهرة';
    await pushNotification({
      recipientRole: 'admin',
      recipientId: 'admin',
      requestId: createdIds[0],
      eventType: 'new_request',
      titleEn: `New Drive Request (${student.name}) → ${targetCenters.length} Center(s) · ${matchingIndependentDrivers.length} Driver(s)`,
      titleAr: `طلب تدريب جديد (${student.name}) ← ${targetCenters.length} مركز · ${matchingIndependentDrivers.length} مدرب مستقل`,
      messageEn: `${areaEn} · ${b.preferredDate || 'Flexible'} (${b.preferredTime || ''}).`,
      messageAr: `${areaAr} · ${b.preferredDate || 'مرن'}.`,
    });

    const created = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(createdIds[0]);
    res.json({
      success: true,
      broadcastGroupId,
      dispatchedCenterCount: targetCenters.length,
      dispatchedDriverCount: matchingIndependentDrivers.length,
      totalTargets,
      request: sanitizeRequestForRole(await mapRequestRow(created), actor.role),
    });
  });

  // 10. Center Accepts or Rejects Incoming Request (Atomic First-Accept-Wins Lock)
  api.post('/api/center-requests/:id/respond', access.signedIn, async (req, res) => {
    const currentPre = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(req.params.id) as any;
    if (!currentPre) return res.status(404).json({ error: 'Booking request not found' });
    assertCenterOf(req, currentPre.center_id);

    if (!['accept', 'reject'].includes(req.body?.action)) throw badRequest('Choose accept or reject.');
    const { action, rejectionReason } = req.body as { action: 'accept' | 'reject'; rejectionReason?: string };
    const now = new Date().toISOString();

    if (action === 'accept') {
      await claimRequest(currentPre.id, 'awaiting_driver_selection');

      await pushNotification({
        recipientRole: 'student',
        recipientId: currentPre.student_id,
        requestId: currentPre.id,
        eventType: 'request_accepted',
        titleEn: 'Training Request Picked Up!',
        titleAr: 'تم استلام طلب التدريب والموافقة عليه!',
        messageEn: 'A verified coach partner picked up your request and is confirming available instructor slots for you.',
        messageAr: 'تم التقاط طلبك والموافقة عليه! جاري تجهيز ملف المدرب المعتمد والمواعيد المتاحة لاختيارك.',
      });
    } else {
      await db.prepare(`
        UPDATE center_booking_requests
        SET status = 'rejected', rejection_reason = ?, updated_at = ?
        WHERE id = ? AND status IN ('pending','accepted','awaiting_driver_selection','driver_proposed')
      `).run(rejectionReason || 'No instructors available for requested window', now, req.params.id);

      // Only notify student of rejection if no other partner in the broadcast group is still active/pending
      const stillOpenInGroup = currentPre.broadcast_group_id
        ? (await db
            .prepare(
              "SELECT COUNT(*) as c FROM center_booking_requests WHERE broadcast_group_id = ? AND id != ? AND status IN ('pending', 'accepted', 'awaiting_driver_selection', 'driver_proposed', 'confirmed')"
            )
            .get(currentPre.broadcast_group_id, currentPre.id) as any)?.c || 0
        : 0;

      if (stillOpenInGroup === 0) {
        await pushNotification({
          recipientRole: 'student',
          recipientId: currentPre.student_id,
          requestId: currentPre.id,
          eventType: 'request_rejected',
          titleEn: 'Training Request Update',
          titleAr: 'تحديث بخصوص طلب التدريب',
          messageEn: rejectionReason || 'Requested time window is currently unavailable. Please submit a new preferred time.',
          messageAr: rejectionReason || 'الموعد المطلوب غير متاح حالياً. يمكنك إرسال طلب بموعد بديل.',
        });
      }
    }

    const updated = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(req.params.id);
    res.json({ success: true, request: await mapRequestRow(updated) });
  });

  // 11. Center Proposes Confirmed-Availability Drivers & Slots (CRITICAL RULE ENFORCED)
  api.post('/api/center-requests/:id/propose-drivers', access.signedIn, async (req, res) => {
    const current = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(req.params.id) as any;
    if (!current) return res.status(404).json({ error: 'Booking request not found' });
    assertCenterOf(req, current.center_id);

    if (!['pending', 'accepted', 'awaiting_driver_selection', 'driver_proposed'].includes(current.status)) {
      return res.status(400).json({
        success: false,
        error: `Cannot propose drivers when request status is '${current.status}'`,
      });
    }

    const { proposals } = req.body as {
      proposals: Array<{
        driverId: string;
        confirmedSlots: Array<{ slotId: string; date: string; timeSlot: string; dayLabel?: string; confirmedAvailable: boolean }>;
      }>;
    };

    if (!Array.isArray(proposals) || proposals.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one driver with confirmed available time slots must be selected.',
        errorAr: 'يجب اختيار مدرب واحد على الأقل مع تأكيد مواعيده المتاحة.',
      });
    }

    const verifiedProposedDrivers: any[] = [];

    for (const prop of proposals) {
      const driver = await db
        .prepare("SELECT * FROM instructors WHERE id = ? AND center_id = ? AND provider_type = 'center_driver'")
        .get(prop.driverId, current.center_id) as any;

      if (!driver) {
        return res.status(403).json({
          success: false,
          error: `Driver ${prop.driverId} does not belong to this training center.`,
          errorAr: 'أحد المدربين المختارين غير تابع لهذا المركز التدريبي.',
        });
      }

      if (driver.status !== 'active') {
        return res.status(400).json({
          success: false,
          error: `Driver ${driver.name} is inactive/suspended and cannot be assigned.`,
          errorAr: `المدرب ${driver.name_ar || driver.name} غير نشط حالياً ولا يمكن ترشيحه.`,
        });
      }

      const confirmedSlots = (prop.confirmedSlots || []).filter((s) => s.confirmedAvailable === true);
      if (confirmedSlots.length === 0) {
        return res.status(400).json({
          success: false,
          error: `Driver ${driver.name} has no confirmed available slots.`,
          errorAr: `يجب تأكيد توفر موعد واحد على الأقل للمدرب ${driver.name_ar || driver.name}.`,
        });
      }

      // Verify each slot against driver's schedule and check for double-booking
      const driverSchedule = JSON.parse(driver.available_slots_json || '[]') as any[];
      for (const slot of confirmedSlots) {
        const matchingScheduleSlot = driverSchedule.find(
          (ds) => ds.id === slot.slotId || (ds.dateString === slot.date && ds.timeSlot === slot.timeSlot)
        );
        if (matchingScheduleSlot && (matchingScheduleSlot.isBooked || matchingScheduleSlot.isBlocked)) {
          return res.status(409).json({
            success: false,
            error: `Slot ${slot.date} (${slot.timeSlot}) for ${driver.name} is already marked booked/blocked.`,
            errorAr: `الموعد ${slot.date} (${slot.timeSlot}) للمدرب ${driver.name_ar || driver.name} محجوز بالفعل.`,
          });
        }

        await assertSlotFree({ instructor: driver, date: slot.date, timeSlot: slot.timeSlot, durationMinutes: driver.session_duration_minutes, pickupLocation: current.location_area });
      }

      const propCenter = await db
        .prepare('SELECT customer_price_egp, base_price_egp, commission_rate, package_pricing_json, address, address_ar, coordinates_json, points_json, location_area, session_duration_minutes FROM training_centers WHERE id = ?')
        .get(current.center_id) as any;
      const propCenterCustomerPrice = propCenter
        ? Number(propCenter.customer_price_egp) ||
          computeCustomerPriceEgp(Number(propCenter.base_price_egp ?? 3000), Number(propCenter.commission_rate ?? 0.15))
        : undefined;
      const propCenterPackagePricing = propCenter ? JSON.parse(propCenter.package_pricing_json || '{}') : undefined;
      const propCenterCoords = propCenter
        ? parseCoordinatesJson(propCenter.coordinates_json, propCenter.location_area)
        : undefined;
      const propCenterPoints = propCenter ? JSON.parse(propCenter.points_json || '[]') : [];
      const driverOwnedPoints = JSON.parse(driver.points_json || '[]');
      const resolvedProposedPoints =
        Array.isArray(driverOwnedPoints) && driverOwnedPoints.length > 0 ? driverOwnedPoints : propCenterPoints;
      const resolvedProposedCoords =
        driver.lat !== null && driver.lat !== undefined && !isNaN(Number(driver.lat))
          ? { lat: Number(driver.lat), lng: Number(driver.lng) }
          : propCenterCoords || resolveAreaFallbackCoords(driver.location_area);
      const driverDurationMinutes = resolveSessionDurationMinutes(
        { sessionDurationMinutes: driver.session_duration_minutes },
        propCenter ? { sessionDurationMinutes: propCenter.session_duration_minutes } : null,
        120
      );

      verifiedProposedDrivers.push({
        driverId: driver.id,
        driverName: driver.name,
        driverNameAr: driver.name_ar,
        gender: driver.gender === 'female' ? 'female' : 'male',
        avatar: driver.avatar,
        phone: '',
        vehicleModel: driver.vehicle_model,
        vehicleYear: driver.vehicle_year,
        transmission: driver.transmission,
        rating: Number(driver.rating || 0),
        reviewsCount: driver.reviews_count || 0,
        experienceYears: driver.experience_years,
        hourlyRateEgp: driver.hourly_rate_egp || 350,
        locationArea: driver.location_area,
        locationAreaAr: driver.location_area_ar,
        address: driver.address || propCenter?.address || '',
        addressAr: driver.address_ar || propCenter?.address_ar || '',
        coordinates: resolvedProposedCoords,
        points: resolvedProposedPoints,
        centerAddress: propCenter?.address || '',
        centerAddressAr: propCenter?.address_ar || '',
        centerCoordinates: propCenterCoords,
        centerPoints: propCenterPoints,
        bio: driver.bio || '',
        bioAr: driver.bio_ar || '',
        qualifications: JSON.parse(driver.qualifications_json || '[]'),
        badges: JSON.parse(driver.badges_json || '[]'),
        completedLessons: driver.completed_lessons || 0,
        passRate: Number(driver.pass_rate || 0),
        videoReels: JSON.parse(driver.video_reels_json || '[]'),
        galleryPhotos: JSON.parse(driver.gallery_photos_json || '[]'),
        centerCustomerPriceEgp: propCenterCustomerPrice,
        centerPackagePricing: propCenterPackagePricing,
        confirmedSlots,
        sessionDurationMinutes: driverDurationMinutes,
      });
    }

    const displayMode = await getPricingDisplayMode();
    const reqPkgRow = current.package_id
      ? (await db.prepare('SELECT * FROM packages WHERE id = ?').get(current.package_id) as any)
      : null;
    const proposingCenterRow = await db
      .prepare('SELECT customer_price_egp, base_price_egp, commission_rate, package_pricing_json FROM training_centers WHERE id = ?')
      .get(current.center_id) as any;
    const proposingCenterCustomerPrice = proposingCenterRow
      ? Number(proposingCenterRow.customer_price_egp) ||
        computeCustomerPriceEgp(
          Number(proposingCenterRow.base_price_egp ?? 3000),
          Number(proposingCenterRow.commission_rate ?? 0.15)
        )
      : undefined;
    const proposingCenterPackagePricing = proposingCenterRow
      ? JSON.parse(proposingCenterRow.package_pricing_json || '{}')
      : undefined;
    const resolvedProposedCenterAmount =
      displayMode === 'center_value'
        ? resolveCenterPackagePrice(
            proposingCenterPackagePricing,
            reqPkgRow
              ? { id: reqPkgRow.id, hours: Number(reqPkgRow.hours) }
              : { id: current.package_id, hours: Math.max(10, Math.round(Number(current.total_sessions || 5) * 2)) },
            proposingCenterCustomerPrice,
            Number(proposingCenterRow?.commission_rate ?? 0.15)
          ) || proposingCenterCustomerPrice || Number(current.amount_egp || 3200)
        : Number(reqPkgRow?.price_egp || current.amount_egp || 3200);

    await claimRequest(current.id, 'driver_proposed', { amountEgp: resolvedProposedCenterAmount, proposals: verifiedProposedDrivers });

    await pushNotification({
      recipientRole: 'student',
      recipientId: current.student_id,
      requestId: current.id,
      eventType: 'drivers_proposed',
      titleEn: `${verifiedProposedDrivers.length} Verified Driver Profile(s) Ready`,
      titleAr: `ملف ${verifiedProposedDrivers.length} مدرب معتمد جاهز للمراجعة`,
      messageEn: 'Your request is approved! View the instructor profile(s) and select your preferred time slot.',
      messageAr: 'تمت الموافقة على طلبك! استعرض ملف المدرب واختر الموعد المناسب لإتمام الحجز.',
    });

    const updated = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(current.id);
    res.json({ success: true, request: await mapRequestRow(updated) });
  });

  // 12b. Log Completed Training Session for a Confirmed Center Booking Request
  // 12c. Manual / Instant WhatsApp SLA Escalation Endpoint (Admin Trigger) & Logs
  api.post('/api/center-requests/:id/escalate-whatsapp', access.admin, async (req, res) => {
    const actor = getActorContext(req);
    if (actor.role !== 'admin') {
      return res.status(403).json({ error: 'Only Drevo Admins can manually escalate to WhatsApp.' });
    }
    const current = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(req.params.id) as any;
    if (!current) return res.status(404).json({ error: 'Booking request not found' });

    const dispatchResult = await escalateCenterRequestToWhatsapp(current, 'manual_admin');
    const updated = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(current.id);
    res.json({
      success: true,
      escalation: dispatchResult,
      request: await mapRequestRow(updated),
    });
  });

  api.get('/api/whatsapp/logs', access.signedIn, async (req, res) => {
    const actor = getActorContext(req);
    const { centerId } = req.query as { centerId?: string };
    let sql = 'SELECT * FROM whatsapp_outbound_logs WHERE 1=1';
    const params: any[] = [];
    if (actor.role !== 'admin') {
      if (!actor.centerId) throw forbidden();
      sql += ' AND center_id = ?';
      params.push(actor.centerId);
    } else if (centerId) {
      sql += ' AND center_id = ?';
      params.push(centerId);
    }
    sql += ' ORDER BY created_at DESC LIMIT 50';
    const rows = await db.prepare(sql).all(...params) as any[];
    res.json(
      rows.map((r) => ({
        id: r.id,
        requestId: r.request_id || undefined,
        centerId: r.center_id || undefined,
        centerName: r.center_name || undefined,
        contactPersonName: r.contact_person_name || undefined,
        phone: r.phone,
        messagePreview: r.message_preview,
        whatsappLink: r.whatsapp_link,
        provider: r.provider,
        deliveryMode: r.delivery_mode,
        gatewayMessageId: r.gateway_message_id || undefined,
        status: r.status,
        errorMessage: r.error_message || undefined,
        createdAt: r.created_at,
      }))
    );
  });

  // 14. Dedicated Center Driver View (Strictly Scoped to Assigned Driver Only)
  api.get('/api/drivers/:driverId/center-assignments', access.instructorSelf, async (req, res) => {
    const driver = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.driverId) as any;
    if (!driver) return res.status(404).json({ error: 'Driver not found' });

    const center = driver.center_id
      ? (await db.prepare('SELECT * FROM training_centers WHERE id = ?').get(driver.center_id) as any)
      : null;

    const assignedRequests = await Promise.all((
      await db
        .prepare('SELECT * FROM center_booking_requests WHERE selected_driver_id = ? ORDER BY updated_at DESC')
        .all(req.params.driverId) as any[]
    ).map(mapRequestRow));

    const sessions = await db
      .prepare('SELECT * FROM sessions WHERE instructor_id = ? ORDER BY created_at DESC')
      .all(req.params.driverId) as any[];

    res.json({
      driver: await mapDriverRow(driver, center),
      assignedRequests,
      sessions: sessions.map((s) => ({
        id: s.id,
        requestId: s.request_id || undefined,
        studentId: s.student_id,
        studentName: s.student_name,
        studentPhone: s.student_phone,
        date: s.date,
        timeSlot: s.time_slot,
        durationMinutes: s.duration_minutes || 120,
        status: s.status,
        pickupLocation: s.pickup_location,
        pickupLocationAr: s.pickup_location_ar,
        pickupCoordinates:
          s.pickup_lat !== null && s.pickup_lat !== undefined && s.pickup_lng !== null && s.pickup_lng !== undefined
            ? { lat: Number(s.pickup_lat), lng: Number(s.pickup_lng) }
            : undefined,
        selectedPoint:
          s.selected_point_json && s.selected_point_json !== '{}' ? JSON.parse(s.selected_point_json) : undefined,
        providerType: s.provider_type || 'independent',
        centerId: s.center_id || undefined,
        centerName: s.center_name || undefined,
        earningsEgp: s.earnings_egp,
        studentLat: s.student_lat !== null && s.student_lat !== undefined ? Number(s.student_lat) : undefined,
        studentLng: s.student_lng !== null && s.student_lng !== undefined ? Number(s.student_lng) : undefined,
        studentLocationUpdatedAt: s.student_location_updated_at || undefined,
        liveLocationSharing: Boolean(s.live_location_sharing),
        sessionNumber: s.session_number !== null && s.session_number !== undefined ? Number(s.session_number) : undefined,
      })),
    });
  });

  // 14b. Independent Driver Open Area Requests & First-Accept-Wins Response
  api.get('/api/drivers/:driverId/open-requests', access.instructorSelf, async (req, res) => {
    const driver = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.driverId) as any;
    if (!driver) return res.status(404).json({ error: 'Driver not found' });
    // The same rule as answering a request: only approved independent coaches see students' requests.
    if (driver.status !== 'active' || !driver.verified || driver.provider_type !== 'independent') {
      return res.json([]);
    }

    const openRows = await db
      .prepare(
        "SELECT * FROM center_booking_requests WHERE provider_type = 'independent' AND status IN ('pending', 'accepted', 'awaiting_driver_selection') ORDER BY created_at DESC"
      )
      .all() as any[];

    const driverTrans = String(driver.transmission || '').trim().toLowerCase();
    const matching = openRows.filter((r) => {
      const areaMatch = doesAreaMatch(
        [driver.location_area, driver.location_area_ar],
        [r.location_area, r.location_area_ar]
      );
      const reqTrans = String(r.transmission || '').trim().toLowerCase();
      const transMatch =
        !reqTrans ||
        reqTrans === 'all' ||
        !driverTrans ||
        driverTrans === 'both' ||
        driverTrans === reqTrans;
      return areaMatch && transMatch;
    });

    res.json((await Promise.all(matching.map(mapRequestRow))).map(hideStudentContact));
  });

  api.post('/api/driver-requests/:id/respond', access.signedIn, async (req, res) => {
    if (req.actor!.type !== 'instructor') throw forbidden();
    const driverId = req.actor!.id;
    const { action, preferredSlot } = req.body as {
      action: 'accept' | 'decline';
      preferredSlot?: { slotId?: string; date: string; timeSlot: string };
    };

    const driver = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(driverId) as any;
    if (!driver || driver.status !== 'active' || !driver.verified || driver.provider_type !== 'independent') throw forbidden();

    const currentPre = await db
      .prepare("SELECT * FROM center_booking_requests WHERE id = ? AND provider_type = 'independent'")
      .get(req.params.id) as any;
    if (!currentPre) {
      return res.status(404).json({ success: false, error: 'Independent broadcast request not found' });
    }

    if (action === 'decline') {
      return res.json({ success: true, declined: true });
    }

    const areaMatch = doesAreaMatch(
      [driver.location_area, driver.location_area_ar],
      [currentPre.location_area, currentPre.location_area_ar]
    );
    if (!areaMatch) {
      return res.status(403).json({
        success: false,
        error: 'Area mismatch: only coaches operating in the requested district may accept.',
        errorAr: 'لا يمكنك قبول الطلب لأن منطقتك تختلف عن منطقة المتدرب.',
      });
    }

    // Build confirmed available slots from driver's open schedule or requested slot
    const driverSchedule = JSON.parse(driver.available_slots_json || '[]') as any[];
    const unbookedScheduleSlots = driverSchedule
      .filter((s) => !s.isBooked && !s.isBlocked && s.dateString && s.timeSlot)
      .slice(0, 2)
      .map((s) => ({
        slotId: s.id || `slot-${Date.now()}-${crypto.randomInt(1e6)}`,
        date: s.dateString,
        timeSlot: s.timeSlot,
        confirmedAvailable: true,
      }));

    const indepDurationMinutes = normalizeSessionDurationMinutes(driver.session_duration_minutes, 120);
    const primaryDate = preferredSlot?.date || currentPre.preferred_date || 'Tomorrow';
    const primaryTime =
      preferredSlot?.timeSlot ||
      unbookedScheduleSlots[0]?.timeSlot ||
      currentPre.preferred_time ||
      generateShiftTimeSlots('morning', indepDurationMinutes)[0];
    const offered = [
      {
        slotId: preferredSlot?.slotId || `indslot-${Date.now()}`,
        date: primaryDate,
        timeSlot: primaryTime,
        confirmedAvailable: true,
      },
      ...unbookedScheduleSlots.filter(
        (u) => !(u.date === primaryDate && u.timeSlot === primaryTime)
      ),
    ];
    // Offer only times the coach can really take.
    const confirmedSlots: typeof offered = [];
    for (const o of offered) {
      try {
        const t = await assertSlotFree({ instructor: driver, date: o.date, timeSlot: o.timeSlot, durationMinutes: indepDurationMinutes, pickupLocation: currentPre.location_area });
        confirmedSlots.push({ ...o, date: t.date, timeSlot: t.timeSlot });
      } catch (err) { if (!(err instanceof HttpError)) throw err; }
    }
    if (!confirmedSlots.length) throw conflict('NO_FREE_SLOT', 'You are not free at the requested time. Add open times to your schedule, then accept.', 'أنت غير متاح في الموعد المطلوب. أضف مواعيد متاحة لجدولك ثم اقبل الطلب.');

    const indepDriverCoords =
      driver.lat !== null && driver.lat !== undefined && !isNaN(Number(driver.lat))
        ? { lat: Number(driver.lat), lng: Number(driver.lng) }
        : resolveAreaFallbackCoords(driver.location_area);
    const indepDriverPoints = JSON.parse(driver.points_json || '[]');

    const proposedDriverPayload = [
      {
        driverId: driver.id,
        driverName: driver.name,
        driverNameAr: driver.name_ar || driver.name,
        gender: driver.gender === 'female' ? 'female' : 'male',
        avatar: driver.avatar,
        phone: '',
        vehicleModel: driver.vehicle_model,
        vehicleYear: driver.vehicle_year,
        transmission: driver.transmission,
        rating: Number(driver.rating || 0),
        reviewsCount: driver.reviews_count || 0,
        experienceYears: driver.experience_years,
        hourlyRateEgp: driver.hourly_rate_egp || 350,
        locationArea: driver.location_area,
        locationAreaAr: driver.location_area_ar,
        address: driver.address || '',
        addressAr: driver.address_ar || '',
        coordinates: indepDriverCoords,
        points: Array.isArray(indepDriverPoints) ? indepDriverPoints : [],
        bio: driver.bio || '',
        bioAr: driver.bio_ar || '',
        qualifications: JSON.parse(driver.qualifications_json || '[]'),
        badges: JSON.parse(driver.badges_json || '[]'),
        completedLessons: driver.completed_lessons || 0,
        passRate: Number(driver.pass_rate || 0),
        videoReels: JSON.parse(driver.video_reels_json || '[]'),
        galleryPhotos: JSON.parse(driver.gallery_photos_json || '[]'),
        confirmedSlots,
        sessionDurationMinutes: indepDurationMinutes,
      },
    ];

    await claimRequest(currentPre.id, 'driver_proposed', { proposals: proposedDriverPayload });

    await pushNotification({
      recipientRole: 'student',
      recipientId: currentPre.student_id,
      requestId: currentPre.id,
      eventType: 'drivers_proposed',
      titleEn: `Coach ${driver.name} Accepted Your Request`,
      titleAr: `وافق الكابتن ${driver.name_ar || driver.name} على طلبك`,
      messageEn: `View ${driver.name}'s profile and confirm your booking slot.`,
      messageAr: `استعرض ملف الكابتن ${driver.name_ar || driver.name} وأكد موعد حجزك الآن.`,
    });

    const updated = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(currentPre.id);
    res.json({ success: true, request: hideStudentContact(await mapRequestRow(updated)) });
  });
}
