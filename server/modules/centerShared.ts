import crypto from 'node:crypto';
import type { Request } from 'express';
import { db } from '../db/client.ts';
import { calculateCustomerPrice } from '../../src/core/booking/pricingPolicy.ts';
import { normalizeSessionDurationMinutes, resolveSessionDurationMinutes } from '../../src/core/booking/sessionDuration.ts';
import { dispatchWhatsappMessage } from '../services/whatsappProvider.ts';
import { pushNotification } from '../services/notificationHub.ts';

/** The caller as the centre code expects it, built only from the verified session. */
export function getActorContext(req: Request) {
  const a = req.actor;
  const role = !a
    ? 'anonymous'
    : a.type === 'center_user'
    ? 'center_manager'
    : a.type === 'instructor'
    ? a.instructor?.provider_type === 'center_driver' ? 'center_driver' : 'independent_driver'
    : a.type;
  return { role, centerId: a?.centerId ?? '', driverId: a?.type === 'instructor' ? a.id : '', userId: a?.id ?? '' };
}
export const canSeeCenter = (req: Request, centerId: string) =>
  req.actor?.type === 'admin' || (req.actor?.type === 'center_user' && req.actor.centerId === centerId);

/** What anyone may see about a centre: no contacts, documents, notes, margins or revenue. */
export function publicCenter(c: any) {
  const packagePricing: Record<string, any> = {};
  for (const [k, v] of Object.entries<any>(c.packagePricing ?? {})) packagePricing[k] = { ...v, basePriceEgp: undefined };
  return {
    ...c, email: '', phone: '', contactPersonName: '', contactPersonPhone: '', documents: {}, adminNotes: '', agreementTerms: '',
    basePriceEgp: undefined, commissionRate: undefined, packagePricing, requestsCount: undefined, acceptedCount: undefined,
    rejectedCount: undefined, confirmedCount: undefined, completedCount: undefined, totalRevenueEgp: undefined,
  };
}

export async function getPlatformSetting(key: string, fallback: string): Promise<string> {
  const row = await db.prepare('SELECT value FROM platform_settings WHERE key = ?').get(key) as any;
  return row?.value ? String(row.value) : fallback;
}

export async function getPricingDisplayMode(): Promise<'package_value' | 'center_value'> {
  return await getPlatformSetting('pricing_display_mode', 'center_value') === 'package_value'
    ? 'package_value'
    : 'center_value';
}

export async function getCenterSlaSeconds(): Promise<number> {
  const parsed = Number(await getPlatformSetting('center_sla_seconds', '120'));
  return Number.isFinite(parsed) && parsed >= 5 ? parsed : 120;
}

export function computeCustomerPriceEgp(basePriceEgp: number, commissionRate: number): number {
  return calculateCustomerPrice(basePriceEgp, commissionRate);
}

export function sanitizePackagePricingMap(
  rawPricing: any,
  commissionRate: number,
  fallbackBase10h: number = 3000
): Record<string, { packageId: string; hours: number; title?: string; titleAr?: string; basePriceEgp: number; customerPriceEgp: number }> {
  const result: Record<string, any> = {};
  if (rawPricing && typeof rawPricing === 'object') {
    for (const [key, val] of Object.entries(rawPricing)) {
      if (!val || typeof val !== 'object') continue;
      const v = val as any;
      const hours = Number(v.hours) || parseInt(String(key).replace(/\D/g, ''), 10) || 10;
      const basePriceEgp = Math.max(0, Number(v.basePriceEgp) || Math.round((fallbackBase10h * hours) / 10));
      result[key] = {
        packageId: String(v.packageId || key),
        hours,
        title: v.title || `${hours} Hours Package`,
        titleAr: v.titleAr || `باقة ${hours} ساعة تدريبية`,
        basePriceEgp,
        customerPriceEgp: computeCustomerPriceEgp(basePriceEgp, commissionRate),
      };
    }
  }
  return result;
}

export function resolveAreaFallbackCoords(areaStr?: string): { lat: number; lng: number } {
  const area = (areaStr || '').toLowerCase();
  if (area.includes('maadi') || area.includes('المعادي') || area.includes('degla')) return { lat: 29.958, lng: 31.272 };
  if (area.includes('nasr') || area.includes('مدينة نصر') || area.includes('heliopolis') || area.includes('مصر الجديدة')) return { lat: 30.075, lng: 31.334 };
  if (area.includes('zayed') || area.includes('زايد') || area.includes('october') || area.includes('أكتوبر')) return { lat: 30.041, lng: 31.002 };
  if (area.includes('dokki') || area.includes('دقي') || area.includes('مهندسين')) return { lat: 30.052, lng: 31.205 };
  if (area.includes('zamalek') || area.includes('الزمالك') || area.includes('downtown')) return { lat: 30.061, lng: 31.219 };
  return { lat: 30.0195, lng: 31.4285 };
}

export function parseCoordinatesJson(rawJson: any, fallbackArea?: string): { lat: number; lng: number } {
  try {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson || '{}') : rawJson;
    if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && !isNaN(parsed.lat) && !isNaN(parsed.lng)) {
      return { lat: Number(parsed.lat), lng: Number(parsed.lng) };
    }
  } catch {}
  return resolveAreaFallbackCoords(fallbackArea);
}

export async function mapCenterRow(r: any) {
  const drivers = await db
    .prepare("SELECT id, status, verified FROM instructors WHERE center_id = ? AND provider_type = 'center_driver'")
    .all(r.id) as any[];
  const reqs = await db
    .prepare('SELECT id, status, amount_egp FROM center_booking_requests WHERE center_id = ?')
    .all(r.id) as any[];

  const acceptedCount = reqs.filter((q) =>
    ['accepted', 'awaiting_driver_selection', 'driver_proposed', 'confirmed', 'completed'].includes(q.status)
  ).length;
  const rejectedCount = reqs.filter((q) => q.status === 'rejected').length;
  const confirmedCount = reqs.filter((q) => q.status === 'confirmed').length;
  const completedCount = reqs.filter((q) => q.status === 'completed').length;
  const totalRevenueEgp = reqs
    .filter((q) => ['confirmed', 'completed'].includes(q.status))
    .reduce((sum, q) => sum + (Number(q.amount_egp) || 0), 0);

  const basePriceEgp = Number(r.base_price_egp ?? 3000);
  const commissionRate = Number(r.commission_rate ?? 0.15);
  const customerPriceEgp =
    Number(r.customer_price_egp) > 0
      ? Number(r.customer_price_egp)
      : computeCustomerPriceEgp(basePriceEgp, commissionRate);

  return {
    id: r.id,
    orgCode: r.org_code,
    name: r.name,
    nameAr: r.name_ar,
    logoUrl: r.logo_url,
    email: r.email,
    phone: r.phone,
    contactPersonName: r.contact_person_name,
    contactPersonPhone: r.contact_person_phone,
    locationArea: r.location_area,
    locationAreaAr: r.location_area_ar,
    address: r.address || '',
    addressAr: r.address_ar || r.address || '',
    coordinates: parseCoordinatesJson(r.coordinates_json, r.location_area),
    points: JSON.parse(r.points_json || '[]'),
    serviceAreas: JSON.parse(r.service_areas_json || '[]'),
    servicesOffered: JSON.parse(r.services_offered_json || '[]'),
    transmissionsOffered: JSON.parse(r.transmissions_offered_json || '["automatic"]'),
    declaredInstructorsCount: r.declared_instructors_count,
    basePriceEgp,
    commissionRate,
    customerPriceEgp,
    packagePricing: JSON.parse(r.package_pricing_json || '{}'),
    agreementTerms: r.agreement_terms || '',
    documents: JSON.parse(r.documents_json || '{}'),
    status: r.status,
    adminNotes: r.admin_notes || '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    driversCount: drivers.length,
    activeDriversCount: drivers.filter((d) => d.status === 'active').length,
    requestsCount: reqs.length,
    acceptedCount,
    rejectedCount,
    confirmedCount,
    completedCount,
    totalRevenueEgp,
    sessionDurationMinutes: normalizeSessionDurationMinutes(r.session_duration_minutes, 120),
  };
}

export async function mapDriverRow(r: any, centerRow?: any) {
  const sessionsCount = (
    await db.prepare('SELECT COUNT(*) as c FROM sessions WHERE instructor_id = ?').get(r.id) as any
  )?.c || 0;

  const driverPoints = JSON.parse(r.points_json || '[]');
  const centerPoints = centerRow ? JSON.parse(centerRow.points_json || '[]') : [];
  const resolvedPoints = Array.isArray(driverPoints) && driverPoints.length > 0
    ? driverPoints
    : Array.isArray(centerPoints)
    ? centerPoints
    : [];
  const centerCoords = centerRow ? parseCoordinatesJson(centerRow.coordinates_json, centerRow.location_area) : null;
  const resolvedCoords =
    r.lat !== null && r.lat !== undefined && !isNaN(Number(r.lat)) && r.lng !== null && r.lng !== undefined && !isNaN(Number(r.lng))
      ? { lat: Number(r.lat), lng: Number(r.lng) }
      : centerCoords || resolveAreaFallbackCoords(r.location_area);

  return {
    id: r.id,
    name: r.name,
    nameAr: r.name_ar,
    gender: r.gender === 'female' ? 'female' : 'male',
    avatar: r.avatar,
    rating: Number(r.rating || 0),
    reviewsCount: r.reviews_count || 0,
    phone: r.phone,
    vehicleModel: r.vehicle_model,
    vehicleYear: r.vehicle_year,
    transmission: r.transmission,
    locationArea: r.location_area,
    locationAreaAr: r.location_area_ar,
    address: r.address || centerRow?.address || '',
    addressAr: r.address_ar || centerRow?.address_ar || r.address || '',
    lat: resolvedCoords.lat,
    lng: resolvedCoords.lng,
    coordinates: resolvedCoords,
    points: resolvedPoints,
    hourlyRateEgp: r.hourly_rate_egp,
    bio: r.bio,
    bioAr: r.bio_ar,
    verified: Boolean(r.verified),
    status: r.status,
    badges: JSON.parse(r.badges_json || '[]'),
    nationalIdNumber: r.national_id,
    licenseNumber: r.license_number,
    rokhsaExpiry: r.rokhsa_expiry,
    criminalRecordChecked: Boolean(r.criminal_record_checked),
    completedLessons: r.completed_lessons || 0,
    passRate: Number(r.pass_rate || 0),
    matchScore: r.match_score || 0,
    cancellationRate: Number(r.cancellation_rate || 0),
    penaltyFinesTotalEgp: r.penalty_fines_total_egp || 0,
    rejectionCount30Days: r.rejection_count_30d || 0,
    availableSlots: JSON.parse(r.available_slots_json || '[]'),
    videoReels: JSON.parse(r.video_reels_json || '[]'),
    galleryPhotos: JSON.parse(r.gallery_photos_json || '[]'),
    adminNotes: r.admin_notes || undefined,
    providerType: r.provider_type || 'independent',
    centerId: r.center_id || undefined,
    centerName: centerRow?.name || undefined,
    centerNameAr: centerRow?.name_ar || undefined,
    experienceYears: r.experience_years,
    qualifications: JSON.parse(r.qualifications_json || '[]'),
    workingHours: JSON.parse(r.working_hours_json || '[]'),
    totalBookingsCount: sessionsCount,
    sessionDurationMinutes: resolveSessionDurationMinutes(
      { sessionDurationMinutes: r.session_duration_minutes },
      centerRow ? { sessionDurationMinutes: centerRow.session_duration_minutes } : null,
      120
    ),
  };
}

export async function mapRequestRow(r: any) {
  const centerRow =
    r.center_id && r.center_id !== 'auto'
      ? (await db.prepare('SELECT address, address_ar, coordinates_json, points_json, location_area, session_duration_minutes FROM training_centers WHERE id = ?').get(r.center_id) as any)
      : null;
  let parsedSelectedPoint: any = undefined;
  try {
    if (r.selected_point_json && r.selected_point_json !== '{}') {
      const p = JSON.parse(r.selected_point_json);
      if (p && p.id) parsedSelectedPoint = p;
    }
  } catch {}

  return {
    id: r.id,
    providerType: r.provider_type || 'training_center',
    centerId: r.center_id,
    centerName: r.center_name,
    centerNameAr: r.center_name_ar,
    centerLogo: r.center_logo || '',
    centerAddress: centerRow?.address || undefined,
    centerAddressAr: centerRow?.address_ar || undefined,
    centerCoordinates: centerRow ? parseCoordinatesJson(centerRow.coordinates_json, centerRow.location_area) : undefined,
    centerPoints: centerRow ? JSON.parse(centerRow.points_json || '[]') : undefined,
    studentId: r.student_id,
    studentName: r.student_name,
    studentPhone: r.student_phone,
    packageId: r.package_id || undefined,
    packageTitle: r.package_title,
    packageTitleAr: r.package_title_ar,
    amountEgp: r.amount_egp,
    serviceType: r.service_type,
    transmission: r.transmission,
    locationArea: r.location_area,
    locationAreaAr: r.location_area_ar,
    preferredDate: r.preferred_date,
    preferredTime: r.preferred_time,
    notes: r.notes || '',
    status: r.status,
    proposedDrivers: JSON.parse(r.proposed_drivers_json || '[]'),
    selectedDriverId: r.selected_driver_id || undefined,
    selectedDriverName: r.selected_driver_name || undefined,
    selectedSlot: r.selected_slot_json ? JSON.parse(r.selected_slot_json) : undefined,
    selectedPoint: parsedSelectedPoint,
    rejectionReason: r.rejection_reason || undefined,
    cancelledBy: r.cancelled_by || undefined,
    assignedSessionId: r.assigned_session_id || undefined,
    broadcastGroupId: r.broadcast_group_id || undefined,
    broadcastTotalTargets: r.broadcast_total_targets || 1,
    claimedByRequestId: r.claimed_by_request_id || undefined,
    packagePassId: r.package_pass_id || undefined,
    totalSessions: Number(r.total_sessions || 5),
    completedSessions: Number(r.completed_sessions || 0),
    sessionDurationMinutes: normalizeSessionDurationMinutes(
      r.session_duration_minutes ?? centerRow?.session_duration_minutes,
      120
    ),
    slaDeadlineAt: r.sla_deadline_at || undefined,
    whatsappEscalatedAt: r.whatsapp_escalated_at || undefined,
    whatsappStatus: r.whatsapp_status || 'pending',
    whatsappTargetPhone: r.whatsapp_target_phone || undefined,
    whatsappMessagePreview: r.whatsapp_message_preview || undefined,
    whatsappLink: r.whatsapp_link || undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function sanitizeRequestForRole(mapped: Awaited<ReturnType<typeof mapRequestRow>>, role: string) {
  if (role === 'student') {
    return {
      ...mapped,
      centerName: '',
      centerNameAr: '',
      centerLogo: '',
      whatsappTargetPhone: undefined,
      whatsappMessagePreview: undefined,
      whatsappLink: undefined,
    };
  }
  return mapped;
}

/** What a coach may know about a student who has not chosen them yet. */
export const firstNameOf = (name: unknown) => String(name || '').trim().split(/\s+/)[0];
/** An open request as a coach sees it before the student has chosen them: enough to decide, nothing to reach the student with. */
export function hideStudentContact(mapped: Awaited<ReturnType<typeof mapRequestRow>>) {
  return {
    ...mapped,
    studentId: '',
    studentName: firstNameOf(mapped.studentName),
    studentPhone: '',
    whatsappTargetPhone: undefined,
    whatsappMessagePreview: undefined,
    whatsappLink: undefined,
  };
}

export async function escalateCenterRequestToWhatsapp(
  requestRow: any,
  triggerMode: 'auto_sla' | 'manual_admin' = 'auto_sla'
) {
  const center = await db
    .prepare('SELECT * FROM training_centers WHERE id = ?')
    .get(requestRow.center_id) as any;

  const targetPhone =
    requestRow.whatsapp_target_phone || center?.contact_person_phone || center?.phone || '';
  if (!targetPhone) return null;

  const contactName = center?.contact_person_name || 'Center Coordinator';
  const centerName = center?.name || requestRow.center_name || 'Training Center';
  const message =
    `Drevo Urgent Booking Reminder (${triggerMode === 'auto_sla' ? 'No Response SLA' : 'Admin Escalation'}): ` +
    `Hi ${contactName} (${centerName}), student ${requestRow.student_name} requested ` +
    `${requestRow.package_title} in ${requestRow.location_area} for ${requestRow.preferred_date} (${requestRow.preferred_time}). ` +
    `Please respond in the Drevo Center Web Portal immediately (Ref: ${requestRow.id}).`;

  const result = await dispatchWhatsappMessage(targetPhone, message);
  const nowIso = new Date().toISOString();
  const nowSql = nowIso;
  const logId = `walog-${Date.now()}-${crypto.randomInt(1e6)}`;

  await db.prepare(`
    INSERT INTO whatsapp_outbound_logs (
      id, request_id, center_id, center_name, contact_person_name, phone,
      message_preview, whatsapp_link, provider, delivery_mode, gateway_message_id, status, error_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    logId,
    requestRow.id,
    requestRow.center_id,
    centerName,
    contactName,
    result.normalizedPhone,
    message,
    result.whatsappLink,
    result.provider,
    result.deliveryMode,
    result.gatewayMessageId,
    result.status,
    result.error || null
  );

  const waStatus =
    result.status === 'sent'
      ? 'sent_live'
      : result.status === 'logged_sandbox'
      ? 'logged_sandbox'
      : 'failed';

  await db.prepare(`
    UPDATE center_booking_requests
    SET whatsapp_escalated_at = ?,
        whatsapp_status = ?,
        whatsapp_target_phone = ?,
        whatsapp_message_preview = ?,
        whatsapp_link = ?,
        updated_at = ?
    WHERE id = ?
  `).run(
    nowIso,
    waStatus,
    result.normalizedPhone,
    message,
    result.whatsappLink,
    nowSql,
    requestRow.id
  );

  await pushNotification({
    recipientRole: 'admin',
    recipientId: 'admin',
    requestId: requestRow.id,
    eventType: 'whatsapp_escalated',
    titleEn: `WhatsApp Escalation Sent to ${centerName}`,
    titleAr: `تم إرسال تنبيه واتساب تلقائي إلى ${center?.name_ar || centerName}`,
    messageEn: `No response received for ${requestRow.student_name}'s request. WhatsApp dispatched to ${contactName} (${result.normalizedPhone}).`,
    messageAr: `لم يرد المركز على طلب ${requestRow.student_name}. تم إرسال رسالة واتساب تلقائياً إلى ${contactName} (${result.normalizedPhone}).`,
  });

  await pushNotification({
    recipientRole: 'center_manager',
    recipientId: requestRow.center_id,
    requestId: requestRow.id,
    eventType: 'whatsapp_escalated',
    titleEn: `Urgent WhatsApp Follow-Up Dispatched (${result.normalizedPhone})`,
    titleAr: `تنبيه متابعة عاجل عبر واتساب (${result.normalizedPhone})`,
    messageEn: `Booking request from ${requestRow.student_name} is awaiting your response. An automated WhatsApp alert was sent to ${contactName}.`,
    messageAr: `طلب الحجز من ${requestRow.student_name} بانتظار ردكم. تم إرسال تنبيه واتساب إلى ${contactName}.`,
  });

  return { logId, ...result, waStatus };
}

export function mapCenterUserRow(row: any) {
  return { id: row.id, centerId: row.center_id, username: row.username, displayName: row.display_name, role: row.role === 'center_admin' ? 'center_admin' : 'center_staff', active: Boolean(row.active), createdAt: row.created_at };
}
