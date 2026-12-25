import crypto from 'node:crypto';
import type { Request } from 'express';
import { db } from '../db/client.ts';
import { access, type Api } from '../http/router.ts';
import { badRequest, forbidden, HttpError } from '../http/errors.ts';
import { audit, createSession } from '../http/session.ts';
import { pushNotification } from '../services/notificationHub.ts';
import { endCoachAccess } from '../services/suspension.ts';
import { applyBookings, loadBusy } from '../services/schedule.ts';
import { getEffectivePackagesForInstructor, getEffectivePackagesMapForInstructors } from '../services/centerPackagesService.ts';
import { doesInstructorMatchDateAndShift, getShiftCountsForDate, getAlternateAvailability, getUpcomingDates } from '../../src/core/booking/shiftSchedule.ts';
import { normalizeSessionDurationMinutes, resolveSessionDurationMinutes } from '../../src/core/booking/sessionDuration.ts';
import type { ShiftId, Gender } from '../../src/core/types/index.ts';
import { doesInstructorMatchGenderPolicy, resolveInstructorGender, type InstructorGenderFilter } from '../../src/core/booking/genderFilter.ts';
import { doesAreaMatch, resolveAreaBilingualLabels } from '../../src/core/booking/areaMatcher.ts';
import {
  hasInjectionRisk, normalizeEgyptianMobile, validateEgyptCoordinates, validateEgyptianLicenseNumber, validateEgyptianNationalId,
  validateEgyptianPersonName, validateExperienceYears, validateGenderValue, validateSafeText, validateTransmissionValue,
  validateVehicleModel, validateVehicleYear,
} from '../../src/core/validation/egyptianValidation.ts';
import { findInstructorCredentialConflict, findPhoneConflictForRole, validateInstructorCreatePayload, validateSafeMediaUrl } from '../validation/accountValidation.ts';

const isVisible = (r: any) => r.status === 'active' && Boolean(r.verified);
/** Identity documents, phone and notes are for the coach, their centre and administrators. */
const seesPrivate = (req: Request, id: string) =>
  req.actor?.type === 'admin' || (req.actor?.type === 'instructor' && req.actor.id === id);

async function notifyAdminNewCoach(id: string, name: string) {
  await pushNotification({
    recipientRole: 'admin', recipientId: 'admin', bookingId: id, eventType: 'partner_status_changed',
    titleEn: `New coach application: ${name}`, titleAr: `طلب انضمام كابتن جديد: ${name}`,
    messageEn: 'Review the documents to approve or reject.', messageAr: 'راجع المستندات للموافقة أو الرفض.',
  });
}

const resolveCoords = (r: any) => {
  if (r.lat !== null && r.lat !== undefined && !isNaN(Number(r.lat))) {
    return { lat: Number(r.lat), lng: Number(r.lng) };
  }
  const area = (r.location_area || '').toLowerCase();
  if (area.includes('zayed') || area.includes('october') || area.includes('زايد') || area.includes('أكتوبر')) {
    return { lat: 30.0410, lng: 31.0020 };
  }
  if (area.includes('maadi') || area.includes('معادي')) {
    return { lat: 29.9580, lng: 31.2720 };
  }
  if (area.includes('nasr') || area.includes('heliopolis') || area.includes('نصر') || area.includes('الجديدة')) {
    return { lat: 30.0880, lng: 31.3340 };
  }
  if (area.includes('dokki') || area.includes('دقي') || area.includes('مهندسين')) {
    return { lat: 30.0520, lng: 31.2050 };
  }
  return undefined; // Unknown place: the apps then show no distance instead of a wrong one.
};

const splitRawAreaTokens = (raw?: string | null): string[] => {
  const clean = String(raw || '').trim();
  if (!clean || clean.toLowerCase() === 'all') return [];
  return clean
    .split(/[،,]+/)
    .map((part) => part.trim())
    .filter((part) => part && part.toLowerCase() !== 'all');
};

const isExplicitAllToken = (raw?: string | null): boolean => {
  const norm = String(raw || '').trim().toLowerCase();
  return norm === 'all' || norm === 'all cairo' || norm === 'كل المناطق';
};

const resolveRequestedStudentAreas = async (query: {
  area?: string;
  areaAr?: string;
  areas?: string;
  studentId?: string;
}): Promise<{ areas: string[]; isExplicitAll: boolean; studentLookupFailed: boolean }> => {
  if (
    isExplicitAllToken(query.areas) ||
    isExplicitAllToken(query.area) ||
    isExplicitAllToken(query.areaAr)
  ) {
    return { areas: [], isExplicitAll: true, studentLookupFailed: false };
  }

  const collected: string[] = [];
  if (query.areas && String(query.areas).trim()) {
    collected.push(...splitRawAreaTokens(query.areas));
  }
  if (collected.length === 0) {
    if (query.area && String(query.area).trim()) {
      collected.push(...splitRawAreaTokens(query.area));
    } else if (query.areaAr && String(query.areaAr).trim()) {
      collected.push(...splitRawAreaTokens(query.areaAr));
    }
  }
  if (collected.length === 0 && query.studentId && String(query.studentId).trim()) {
    const row = await db
      .prepare('SELECT area, area_ar FROM students WHERE id = ?')
      .get(String(query.studentId).trim()) as { area?: string; area_ar?: string } | undefined;
    if (!row) {
      return { areas: [], isExplicitAll: false, studentLookupFailed: true };
    }
    const rawArea = String(row.area || '').trim();
    const rawAreaAr = String(row.area_ar || '').trim();
    if (isExplicitAllToken(rawArea) || isExplicitAllToken(rawAreaAr)) {
      return { areas: [], isExplicitAll: true, studentLookupFailed: false };
    }
    if (rawArea) {
      collected.push(...splitRawAreaTokens(rawArea));
    } else if (rawAreaAr) {
      collected.push(...splitRawAreaTokens(rawAreaAr));
    } else {
      return { areas: [], isExplicitAll: false, studentLookupFailed: true };
    }
  }
  return { areas: collected, isExplicitAll: false, studentLookupFailed: false };
};

const hasSpecificAreaValue = (val?: string | null): boolean => {
  const norm = String(val || '').trim().toLowerCase();
  return (
    Boolean(norm) &&
    norm !== 'all' &&
    norm !== 'all areas' &&
    norm !== 'all egypt' &&
    norm !== 'cairo' &&
    norm !== 'egypt' &&
    norm !== 'القاهرة' &&
    norm !== 'مصر' &&
    !norm.startsWith('all cairo') &&
    !norm.includes('كل المناطق') &&
    !norm.includes('جميع المناطق')
  );
};

const isEgyptWideWildcard = (val?: string | null): boolean => {
  const norm = String(val || '').trim().toLowerCase();
  return (
    norm === 'all' ||
    norm === 'all areas' ||
    norm === 'all egypt' ||
    norm === 'egypt' ||
    norm === 'مصر' ||
    norm.includes('كل المناطق') ||
    norm.includes('جميع المناطق')
  );
};

const isGreaterCairoWildcard = (val?: string | null): boolean => {
  const norm = String(val || '').trim().toLowerCase();
  return (
    norm === 'cairo' ||
    norm === 'greater cairo' ||
    norm === 'القاهرة' ||
    norm === 'القاهره' ||
    norm === 'القاهرة الكبرى' ||
    norm === 'القاهره الكبري' ||
    norm.startsWith('all cairo')
  );
};

const isAlexandriaAreaToken = (val?: string | null): boolean => {
  const norm = String(val || '').trim().toLowerCase();
  return (
    norm.includes('alexandria') ||
    norm.includes('smouha') ||
    norm.includes('gleem') ||
    norm.includes('stanley') ||
    norm.includes('miami') ||
    norm.includes('sidi gaber') ||
    norm.includes('الإسكندرية') ||
    norm.includes('الاسكندرية') ||
    norm.includes('الاسكندريه') ||
    norm.includes('سموحة') ||
    norm.includes('سموحه') ||
    norm.includes('جليم')
  );
};

const extractPointAreaTokens = (pointsJson?: string | null): string[] => {
  if (!pointsJson) return [];
  try {
    const parsed = JSON.parse(pointsJson);
    if (!Array.isArray(parsed)) return [];
    const tokens: string[] = [];
    for (const pt of parsed) {
      if (!pt || typeof pt !== 'object') continue;
      for (const field of [pt.area, pt.areaAr, pt.locationArea, pt.address, pt.addressAr, pt.label, pt.labelAr]) {
        if (typeof field === 'string' && field.trim()) {
          tokens.push(...splitRawAreaTokens(field));
        }
      }
    }
    return tokens;
  } catch {
    return [];
  }
};

const doesCoachRowServeAreas = (
  r: any,
  centerInfo: any,
  requestedAreas: string[]
): boolean => {
  if (requestedAreas.length === 0) return true;

  const rawOwnTokens = [
    ...splitRawAreaTokens(r.location_area),
    ...splitRawAreaTokens(r.location_area_ar),
    ...extractPointAreaTokens(r.points_json),
  ];

  // Match strictly against the coach's own assigned area(s) when present so a parent center's
  // broader service_areas_json never pulls an Alexandria coach into Maadi/New Cairo.
  const ownSpecificTokens = rawOwnTokens.filter(hasSpecificAreaValue);
  if (ownSpecificTokens.length > 0) {
    return doesAreaMatch(ownSpecificTokens, requestedAreas, { allowWildcardRequest: false });
  }

  // If the coach explicitly serves all areas or Greater Cairo, match appropriately while isolating Alexandria.
  if (rawOwnTokens.some(isEgyptWideWildcard)) {
    return true;
  }
  if (rawOwnTokens.some(isGreaterCairoWildcard)) {
    return requestedAreas.some((reqArea) => !isAlexandriaAreaToken(reqArea));
  }

  let centerServiceAreas: string[] = [];
  if (centerInfo?.service_areas_json) {
    try {
      const parsed = JSON.parse(centerInfo.service_areas_json);
      if (Array.isArray(parsed)) centerServiceAreas = parsed.filter(Boolean);
    } catch {
      centerServiceAreas = [];
    }
  }
  const rawCenterTokens = [
    ...splitRawAreaTokens(centerInfo?.location_area),
    ...splitRawAreaTokens(centerInfo?.location_area_ar),
    ...centerServiceAreas.flatMap((a) => splitRawAreaTokens(a)),
    ...extractPointAreaTokens(centerInfo?.points_json),
  ];
  const fallbackCenterAreas = rawCenterTokens.filter(hasSpecificAreaValue);

  if (fallbackCenterAreas.length > 0) {
    return doesAreaMatch(fallbackCenterAreas, requestedAreas, { allowWildcardRequest: false });
  }
  if (rawCenterTokens.some(isEgyptWideWildcard)) {
    return true;
  }
  if (rawCenterTokens.some(isGreaterCairoWildcard)) {
    return requestedAreas.some((reqArea) => !isAlexandriaAreaToken(reqArea));
  }
  return false;
};

export function registerInstructorRoutes(api: Api) {
// Instructors Catalog
api.get('/api/instructors', access.public, async (req, res) => {
  const {
    transmission,
    area,
    areaAr,
    areas,
    studentId,
    providerType,
    audience,
    studentGender,
    instructorGender,
  } = req.query as {
    transmission?: string;
    area?: string;
    areaAr?: string;
    areas?: string;
    studentId?: string;
    providerType?: string;
    audience?: string;
    studentGender?: string;
    instructorGender?: string;
  };
  // Only administrators see unapproved coaches and private fields.
  const isStudentView = req.actor?.type !== 'admin' || audience === 'student';
  const normalizedStudentGender: Gender | undefined =
    studentGender === 'male' || studentGender === 'female' ? studentGender : undefined;
  const normalizedInstructorGender: InstructorGenderFilter =
    instructorGender === 'male' || instructorGender === 'female' ? instructorGender : 'all';

  for (const val of [area, areaAr, areas, studentId]) {
    if (val && hasInjectionRisk(String(val))) {
      return res.status(400).json({ error: 'Invalid area filter' });
    }
  }
  const areaResolution = await resolveRequestedStudentAreas({ area, areaAr, areas, studentId });
  if (areaResolution.studentLookupFailed) {
    return res.json([]);
  }
  const requestedAreas = areaResolution.areas;

  res.setHeader('Cache-Control', 'no-store');

  let sql = "SELECT * FROM instructors WHERE deleted_at IS NULL";
  const params: any[] = [];

  if (providerType && providerType !== 'all') {
    sql += " AND COALESCE(NULLIF(TRIM(provider_type), ''), CASE WHEN center_id IS NOT NULL AND TRIM(center_id) != '' THEN 'center_driver' ELSE 'independent' END) = ?";
    params.push(providerType);
  }
  if (transmission && transmission !== 'all') {
    sql += " AND (transmission = ? OR transmission = 'both')";
    params.push(transmission);
  }

  const rows = await db.prepare(sql).all(...params) as any[];
  const centersById = new Map<string, any>();
  const centerRows = await db
    .prepare('SELECT id, name, name_ar, status, location_area, location_area_ar, address, address_ar, coordinates_json, points_json, service_areas_json, base_price_egp, commission_rate, customer_price_egp, package_pricing_json, session_duration_minutes FROM training_centers')
    .all() as any[];
  for (const c of centerRows) centersById.set(c.id, c);

  const sessionCountsMap = new Map<string, number>();
  const sessionCountRows = await db
    .prepare("SELECT instructor_id, COUNT(*) as c FROM sessions WHERE status NOT IN ('cancelled','expired') GROUP BY instructor_id")
    .all() as any[];
  for (const sc of sessionCountRows) sessionCountsMap.set(sc.instructor_id, Number(sc.c) || 0);

  const isCenterDriverRow = (r: any): boolean => {
    const ptype = String(r.provider_type || '').trim().toLowerCase();
    return Boolean(r.center_id && String(r.center_id).trim()) && (!ptype || ptype === 'center_driver');
  };

  const statusFilteredRows = isStudentView
    ? rows.filter((r) => {
        if (isCenterDriverRow(r)) {
          const c = centersById.get(r.center_id);
          const centerActive = Boolean(c && (c.status === 'approved' || c.status === 'active'));
          if (!centerActive) return false;
          const rowStatus = String(r.status || '').trim().toLowerCase();
          if (rowStatus === 'suspended' || rowStatus === 'rejected') return false;
          return Boolean(r.verified) && rowStatus === 'active';
        }
        return Boolean(r.verified) && r.status === 'active';
      })
    : rows;

  const visibleRows =
    requestedAreas.length > 0
      ? statusFilteredRows.filter((r) =>
          doesCoachRowServeAreas(r, r.center_id ? centersById.get(r.center_id) : undefined, requestedAreas)
        )
      : statusFilteredRows;

  const busy = await loadBusy(visibleRows.map((r) => r.id));
  const assignedPackagesMap = await getEffectivePackagesMapForInstructors(visibleRows);

  const instructors = visibleRows
    .map((r) => {
      const coords = resolveCoords(r);
      const centerInfo = r.center_id ? centersById.get(r.center_id) : undefined;
      const galleryPhotos = JSON.parse(r.gallery_photos_json || '[]');
      const videoReels = JSON.parse(r.video_reels_json || '[]');
      const centerServiceAreas = centerInfo
        ? (JSON.parse(centerInfo.service_areas_json || '[]') as string[])
        : [];
      const ownAssignedAreas = splitRawAreaTokens(r.location_area).filter(hasSpecificAreaValue);
      const mergedServiceAreas =
        ownAssignedAreas.length > 0
          ? ownAssignedAreas
          : Array.from(
              new Set([centerInfo?.location_area, ...centerServiceAreas].filter(Boolean))
            );
      const badges = JSON.parse(r.badges_json || '[]');
      const gender: Gender = resolveInstructorGender({
        gender: r.gender === 'female' || r.gender === 'male' ? (r.gender as Gender) : undefined,
        name: r.name,
        nameAr: r.name_ar,
        badges,
      });

      const driverPoints = JSON.parse(r.points_json || '[]');
      const centerPoints = centerInfo ? JSON.parse(centerInfo.points_json || '[]') : [];
      const resolvedPoints = Array.isArray(driverPoints) && driverPoints.length > 0
        ? driverPoints
        : Array.isArray(centerPoints)
        ? centerPoints
        : [];
      const centerCoords = centerInfo ? JSON.parse(centerInfo.coordinates_json || '{}') : {};
      const resolvedInstructorCoords =
        r.lat !== null && r.lat !== undefined && !isNaN(Number(r.lat))
          ? coords
          : typeof centerCoords?.lat === 'number' && typeof centerCoords?.lng === 'number'
          ? { lat: Number(centerCoords.lat), lng: Number(centerCoords.lng) }
          : coords;

      return {
        id: r.id,
        name: r.name,
        nameAr: r.name_ar,
        gender,
        avatar: r.avatar,
        rating: r.rating,
        reviewsCount: r.reviews_count,
        phone: seesPrivate(req, r.id) ? r.phone : '',
        vehicleModel: r.vehicle_model,
        vehicleYear: r.vehicle_year,
        transmission: r.transmission,
        locationArea: r.location_area,
        locationAreaAr: r.location_area_ar,
        address: r.address || centerInfo?.address || '',
        addressAr: r.address_ar || centerInfo?.address_ar || '',
        coordinates: resolvedInstructorCoords,
        points: resolvedPoints,
        serviceAreas: mergedServiceAreas,
        hourlyRateEgp: r.hourly_rate_egp,
        bio: r.bio,
        bioAr: r.bio_ar,
        verified: Boolean(r.verified),
        status: r.status,
        badges,
        nationalIdNumber: seesPrivate(req, r.id) ? r.national_id : '',
        licenseNumber: seesPrivate(req, r.id) ? r.license_number : '',
        rokhsaExpiry: r.rokhsa_expiry,
        criminalRecordChecked: Boolean(r.criminal_record_checked),
        completedLessons: r.completed_lessons,
        totalBookingsCount: sessionCountsMap.get(r.id) || 0,
        passRate: r.pass_rate,
        matchScore: r.match_score,
        cancellationRate: r.cancellation_rate,
        penaltyFinesTotalEgp: seesPrivate(req, r.id) ? r.penalty_fines_total_egp : 0,
        rejectionCount30Days: r.rejection_count_30d,
        availableSlots: applyBookings(r, busy.get(r.id)),
        videoReels,
        videoLinks: videoReels.map((v: any) => v?.videoUrl || v).filter(Boolean),
        galleryPhotos,
        imageUrls: galleryPhotos,
        adminNotes: seesPrivate(req, r.id) ? r.admin_notes || null : null,
        providerType: isStudentView ? undefined : (r.provider_type || (r.center_id ? 'center_driver' : 'independent')),
        isCenterManaged: isCenterDriverRow(r),
        centerId: isStudentView ? undefined : (r.center_id || undefined),
        centerName: isStudentView ? undefined : (centerInfo?.name || undefined),
        centerNameAr: isStudentView ? undefined : (centerInfo?.name_ar || undefined),
        centerCustomerPriceEgp:
          isCenterDriverRow(r) && centerInfo
            ? Number(centerInfo.customer_price_egp) ||
              Math.round(Number(centerInfo.base_price_egp ?? 3000) * (1 + Number(centerInfo.commission_rate ?? 0.15)))
            : undefined,
        centerPackagePricing:
          isCenterDriverRow(r) && centerInfo
            ? JSON.parse(centerInfo.package_pricing_json || '{}')
            : undefined,
        experienceYears: r.experience_years,
        qualifications: JSON.parse(r.qualifications_json || '[]'),
        workingHours: JSON.parse(r.working_hours_json || '[]'),
        lat: resolvedInstructorCoords?.lat,
        lng: resolvedInstructorCoords?.lng,
        sessionDurationMinutes: resolveSessionDurationMinutes(
          { sessionDurationMinutes: r.session_duration_minutes },
          centerInfo ? { sessionDurationMinutes: centerInfo.session_duration_minutes } : null,
          120
        ),
        assignedPackages: assignedPackagesMap.get(r.id) || [],
      };
    })
    .filter((inst) =>
      normalizedInstructorGender !== 'all'
        ? doesInstructorMatchGenderPolicy(inst, normalizedStudentGender, normalizedInstructorGender)
        : true
    );

  res.json(instructors);
});

// Hybrid Student Recommendation Engine (Matches Location + Date & 3-Shift Availability across Admin-Verified Centers & Independent Coaches)
api.get('/api/recommendations', access.public, async (req, res) => {
  const {
    area = 'all',
    areaAr = '',
    areas = '',
    studentId = '',
    day = 'all',
    date = 'all',
    shift = 'all',
    time = 'all',
    transmission = 'all',
    studentGender = '',
    instructorGender = 'all',
  } = req.query as Record<string, string>;
  for (const val of [area, areaAr, areas, studentId]) {
    if (val && hasInjectionRisk(String(val))) {
      return res.status(400).json({ error: 'Invalid area filter' });
    }
  }
  const recAreaResolution = await resolveRequestedStudentAreas({ area, areaAr, areas, studentId });
  if (recAreaResolution.studentLookupFailed) {
    return res.json({ recommendations: [], appliedFilters: { area, areaAr, areas, studentId } });
  }
  const requestedAreas = recAreaResolution.areas;
  const normalizedStudentGender: Gender | undefined =
    studentGender === 'male' || studentGender === 'female' ? studentGender : undefined;
  const normalizedInstructorGender: InstructorGenderFilter =
    instructorGender === 'male' || instructorGender === 'female' ? instructorGender : 'all';

  res.setHeader('Cache-Control', 'no-store');
  const centersById = new Map<string, any>();
  const approvedCenters = await db
    .prepare("SELECT * FROM training_centers WHERE status IN ('approved', 'active')")
    .all() as any[];
  for (const c of approvedCenters) centersById.set(c.id, c);

  const allInstructorRows = await db.prepare('SELECT * FROM instructors WHERE deleted_at IS NULL').all() as any[];
  const rows = allInstructorRows.filter((r) => {
    const ptype = String(r.provider_type || '').trim().toLowerCase();
    const isCenterDrv = Boolean(r.center_id && String(r.center_id).trim()) && (!ptype || ptype === 'center_driver');
    if (isCenterDrv) {
      const c = centersById.get(r.center_id);
      if (!c) return false;
      const rowStatus = String(r.status || '').trim().toLowerCase();
      return rowStatus === 'active' && Boolean(r.verified);
    }
    return Boolean(r.verified) && r.status === 'active';
  });

  const activeSessions = await db
    .prepare("SELECT instructor_id, date, time_slot FROM sessions WHERE status NOT IN ('cancelled','expired')")
    .all() as any[];
  const sessionCountsMap = new Map<string, number>();
  const bookedKeysByDriver = new Map<string, Set<string>>();
  for (const s of activeSessions) {
    sessionCountsMap.set(s.instructor_id, (sessionCountsMap.get(s.instructor_id) || 0) + 1);
    const set = bookedKeysByDriver.get(s.instructor_id) || new Set<string>();
    set.add(`${String(s.date || '').toLowerCase()}::${String(s.time_slot || '').toLowerCase()}`);
    bookedKeysByDriver.set(s.instructor_id, set);
  }

  const parseMinutes = (t: string, isEnd = false): number | null => {
    const m = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!m) return null;
    let h = Number(m[1]);
    const min = Number(m[2]);
    const ap = m[3]?.toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    let total = h * 60 + min;
    if (isEnd && total === 0) total = 1440;
    return total;
  };

  const matchesLocation = (r: any, c: any): boolean =>
    doesCoachRowServeAreas(r, c, requestedAreas);

  const busy = await loadBusy(rows.map((r) => r.id));
  const upcomingDates = getUpcomingDates(14);
  const resolvedDateOption =
    date !== 'all'
      ? upcomingDates.find(
          (d) =>
            d.isoDate === date ||
            d.dayEn.toLowerCase() === date.toLowerCase() ||
            d.compactDateEn.toLowerCase() === date.toLowerCase()
        ) || null
      : day !== 'all'
      ? upcomingDates.find((d) => d.dayEn.toLowerCase() === day.toLowerCase()) || null
      : null;

  const normalizedShift: ShiftId | 'all' =
    shift === 'morning' || shift === 'evening' || shift === 'night' ? shift : 'all';

  const toScheduleModel = (r: any) => ({
    id: r.id,
    availableSlots: applyBookings(r, busy.get(r.id)),
    workingHours: JSON.parse(r.working_hours_json || '[]') as any[],
  });

  const matchesAvailability = (r: any): boolean => {
    const bookedSet = bookedKeysByDriver.get(r.id) || new Set<string>();
    const model = toScheduleModel(r);

    if (normalizedShift !== 'all' || resolvedDateOption !== null) {
      return doesInstructorMatchDateAndShift(model, resolvedDateOption, normalizedShift, bookedSet);
    }

    const slots = model.availableSlots;
    const workingHours = model.workingHours;

    if (day === 'all' && time === 'all') {
      if (slots.length > 0) return slots.some((s) => !s.isBooked && !s.isBlocked);
      if (workingHours.length > 0) return workingHours.some((wh) => wh.enabled);
      return true;
    }

    if (slots.length > 0) {
      const ok = slots.some((s) => {
        if (s.isBooked || s.isBlocked) return false;
        const slotBookedKey = `${String(s.dateString || '').toLowerCase()}::${String(s.timeSlot || '').toLowerCase()}`;
        if (bookedSet.has(slotBookedKey)) return false;
        const dOk =
          day === 'all' ||
          String(s.dayEn || '').toLowerCase().includes(day.toLowerCase()) ||
          String(s.dateString || '').toLowerCase().includes(day.toLowerCase());
        const tOk = time === 'all' || String(s.timeSlot || '').toLowerCase().includes(time.toLowerCase());
        return dOk && tOk;
      });
      if (ok) return true;
    }

    if (workingHours.length > 0) {
      const targetMin = time === 'all' ? null : parseMinutes(time, false);
      const recCenter = r.center_id ? centersById.get(r.center_id) : undefined;
      const driverDur = resolveSessionDurationMinutes(
        { sessionDurationMinutes: r.session_duration_minutes },
        recCenter ? { sessionDurationMinutes: recCenter.session_duration_minutes } : null,
        120
      );
      const ok = workingHours.some((wh) => {
        if (!wh.enabled) return false;
        const dOk = day === 'all' || String(wh.day || '').toLowerCase().includes(day.toLowerCase());
        if (!dOk) return false;
        if (targetMin === null) return true;
        const startMin = parseMinutes(String(wh.startTime || ''), false);
        const endMin = parseMinutes(String(wh.endTime || ''), true);
        if (startMin !== null && endMin !== null) {
          return targetMin >= startMin && targetMin + driverDur <= endMin;
        }
        return `${wh.startTime} - ${wh.endTime}`.toLowerCase().includes(time.toLowerCase());
      });
      if (ok) return true;
    }

    return slots.length === 0 && workingHours.length === 0;
  };

  const eligibleRows = rows.filter((r) => {
    if ((r.provider_type || 'independent') === 'center_driver') {
      if (!r.center_id || !centersById.has(r.center_id)) return false;
    }
    if (transmission !== 'all' && r.transmission !== 'both' && r.transmission !== transmission) {
      return false;
    }
    if (normalizedInstructorGender !== 'all') {
      const rowBadges = JSON.parse(r.badges_json || '[]');
      const rowCandidate = {
        gender: r.gender === 'female' || r.gender === 'male' ? (r.gender as Gender) : undefined,
        name: r.name,
        nameAr: r.name_ar,
        badges: rowBadges,
      };
      if (!doesInstructorMatchGenderPolicy(rowCandidate, normalizedStudentGender, normalizedInstructorGender)) {
        return false;
      }
    }
    return true;
  });

  const locationScopedRows = eligibleRows.filter((r) =>
    matchesLocation(r, r.center_id ? centersById.get(r.center_id) : null)
  );
  const shiftCounts = getShiftCountsForDate(
    locationScopedRows.map(toScheduleModel),
    resolvedDateOption
  );

  const scoredPool = locationScopedRows
    .filter((r) => matchesAvailability(r))
    .map((r) => {
      const load = (sessionCountsMap.get(r.id) || 0) + (r.completed_lessons || 0) * 0.25;
      const fairnessScore = Math.max(0, 30 - load * 3);
      const ratingScore = Number(r.rating || 5) * 10;
      return { r, score: fairnessScore + ratingScore };
    })
    .sort((a, b) => b.score - a.score);

  // Interleave center-managed instructors and independent instructors fairly so independents are never overloaded
  const centerBucket = scoredPool.filter((x) => (x.r.provider_type || 'independent') === 'center_driver');
  const indepBucket = scoredPool.filter((x) => (x.r.provider_type || 'independent') !== 'center_driver');
  const interleaved: any[] = [];
  const maxLen = Math.max(centerBucket.length, indepBucket.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < centerBucket.length) interleaved.push(centerBucket[i].r);
    if (i < indepBucket.length) interleaved.push(indepBucket[i].r);
  }

  const sanitizedCoaches = interleaved.map((r) => {
    const coords = resolveCoords(r);
    const centerInfo = r.center_id ? centersById.get(r.center_id) : undefined;
    const galleryPhotos = JSON.parse(r.gallery_photos_json || '[]');
    const videoReels = JSON.parse(r.video_reels_json || '[]');
    const driverPoints = JSON.parse(r.points_json || '[]');
    const centerPoints = centerInfo ? JSON.parse(centerInfo.points_json || '[]') : [];
    const resolvedPoints = Array.isArray(driverPoints) && driverPoints.length > 0
      ? driverPoints
      : Array.isArray(centerPoints)
      ? centerPoints
      : [];
    const centerCoords = centerInfo ? JSON.parse(centerInfo.coordinates_json || '{}') : {};
    const resolvedCoords =
      r.lat !== null && r.lat !== undefined && !isNaN(Number(r.lat))
        ? coords
        : typeof centerCoords?.lat === 'number' && typeof centerCoords?.lng === 'number'
        ? { lat: Number(centerCoords.lat), lng: Number(centerCoords.lng) }
        : coords;

    return {
      id: r.id,
      name: r.name,
      nameAr: r.name_ar,
      gender: r.gender === 'female' ? 'female' : 'male',
      avatar: r.avatar,
      rating: r.rating,
      reviewsCount: r.reviews_count,
      phone: seesPrivate(req, r.id) ? r.phone : '',
      vehicleModel: r.vehicle_model,
      vehicleYear: r.vehicle_year,
      transmission: r.transmission,
      locationArea: r.location_area,
      locationAreaAr: r.location_area_ar,
      address: r.address || centerInfo?.address || '',
      addressAr: r.address_ar || centerInfo?.address_ar || '',
      coordinates: resolvedCoords,
      points: resolvedPoints,
      hourlyRateEgp: r.hourly_rate_egp,
      isCenterManaged: (r.provider_type || 'independent') === 'center_driver',
      centerCustomerPriceEgp:
        (r.provider_type || 'independent') === 'center_driver' && centerInfo
          ? Number(centerInfo.customer_price_egp) ||
            Math.round(Number(centerInfo.base_price_egp ?? 3000) * (1 + Number(centerInfo.commission_rate ?? 0.15)))
          : undefined,
      centerPackagePricing:
        (r.provider_type || 'independent') === 'center_driver' && centerInfo
          ? JSON.parse(centerInfo.package_pricing_json || '{}')
          : undefined,
      bio: r.bio,
      bioAr: r.bio_ar,
      verified: Boolean(r.verified),
      status: r.status,
      badges: JSON.parse(r.badges_json || '[]'),
      completedLessons: r.completed_lessons,
      totalBookingsCount: sessionCountsMap.get(r.id) || 0,
      passRate: r.pass_rate,
      matchScore: r.match_score,
      availableSlots: applyBookings(r, busy.get(r.id)),
      videoReels,
      galleryPhotos,
      experienceYears: r.experience_years,
      qualifications: JSON.parse(r.qualifications_json || '[]'),
      workingHours: JSON.parse(r.working_hours_json || '[]'),
      lat: resolvedCoords?.lat,
      lng: resolvedCoords?.lng,
      sessionDurationMinutes: resolveSessionDurationMinutes(
        { sessionDurationMinutes: r.session_duration_minutes },
        centerInfo ? { sessionDurationMinutes: centerInfo.session_duration_minutes } : null,
        120
      ),
    };
  });

  const alternatives =
    sanitizedCoaches.length === 0
      ? getAlternateAvailability(
          locationScopedRows.map(toScheduleModel),
          resolvedDateOption,
          normalizedShift,
          upcomingDates
        )
      : null;

  res.json({
    coaches: sanitizedCoaches,
    matchedCount: sanitizedCoaches.length,
    approvedCentersCount: approvedCenters.length,
    shiftCounts,
    alternatives,
  });
});

// Single Instructor Detail
api.get('/api/instructors/:id', access.public, async (req, res) => {
  const r = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.id) as any;
  if (!r || r.deleted_at || (!isVisible(r) && !seesPrivate(req, r.id))) return res.status(404).json({ error: 'Instructor not found' });
  const busy = await loadBusy([r.id]);

  const coords = resolveCoords(r);
  const centerInfo = r.center_id
    ? (await db.prepare('SELECT address, address_ar, coordinates_json, points_json, session_duration_minutes FROM training_centers WHERE id = ?').get(r.center_id) as any)
    : null;
  const driverPoints = JSON.parse(r.points_json || '[]');
  const centerPoints = centerInfo ? JSON.parse(centerInfo.points_json || '[]') : [];
  const resolvedPoints = Array.isArray(driverPoints) && driverPoints.length > 0 ? driverPoints : centerPoints;
  res.json({
    id: r.id,
    name: r.name,
    nameAr: r.name_ar,
    gender: r.gender === 'female' ? 'female' : 'male',
    avatar: r.avatar,
    rating: r.rating,
    reviewsCount: r.reviews_count,
    phone: seesPrivate(req, r.id) ? r.phone : '',
    vehicleModel: r.vehicle_model,
    vehicleYear: r.vehicle_year,
    transmission: r.transmission,
    locationArea: r.location_area,
    locationAreaAr: r.location_area_ar,
    address: r.address || centerInfo?.address || '',
    addressAr: r.address_ar || centerInfo?.address_ar || '',
    coordinates: coords,
    points: resolvedPoints,
    hourlyRateEgp: r.hourly_rate_egp,
    bio: r.bio,
    bioAr: r.bio_ar,
    verified: Boolean(r.verified),
    status: r.status,
    badges: JSON.parse(r.badges_json || '[]'),
    nationalIdNumber: seesPrivate(req, r.id) ? r.national_id : '',
    licenseNumber: seesPrivate(req, r.id) ? r.license_number : '',
    rokhsaExpiry: r.rokhsa_expiry,
    criminalRecordChecked: Boolean(r.criminal_record_checked),
    completedLessons: r.completed_lessons,
    passRate: r.pass_rate,
    matchScore: r.match_score,
    cancellationRate: r.cancellation_rate,
    penaltyFinesTotalEgp: seesPrivate(req, r.id) ? r.penalty_fines_total_egp : 0,
    rejectionCount30Days: r.rejection_count_30d,
    availableSlots: applyBookings(r, busy.get(r.id)),
    videoReels: JSON.parse(r.video_reels_json || '[]'),
    galleryPhotos: JSON.parse(r.gallery_photos_json || '[]'),
    adminNotes: seesPrivate(req, r.id) ? r.admin_notes || null : null,
    lat: coords?.lat,
    lng: coords?.lng,
    sessionDurationMinutes: resolveSessionDurationMinutes(
      { sessionDurationMinutes: r.session_duration_minutes },
      centerInfo ? { sessionDurationMinutes: centerInfo.session_duration_minutes } : null,
      120
    ),
    assignedPackages: await getEffectivePackagesForInstructor(r),
  });
});

// Student-Facing: Active Assigned Center Packages for a Specific Instructor
api.get('/api/instructors/:id/packages', access.public, async (req, res) => {
  const instructor = await db
    .prepare('SELECT id, center_id, provider_type FROM instructors WHERE id = ?')
    .get(req.params.id) as any;
  if (!instructor) return res.status(404).json({ success: false, error: 'Instructor not found' });
  res.json({
    success: true,
    instructorId: instructor.id,
    packages: await getEffectivePackagesForInstructor(instructor),
  });
});

api.post('/api/instructors', access.verifiedPhone, async (req, res) => {
  const byAdmin = req.actor?.type === 'admin';
  if (!byAdmin && req.actor?.type !== 'phone') throw forbidden();
  // The phone comes from the verified code, never from the form.
  const inst = { ...req.body, id: `inst-${crypto.randomUUID()}`, ...(byAdmin ? {} : { phone: req.actor!.phone }) };
  const validation = await validateInstructorCreatePayload(inst, { allowSelfUpdate: false });
  if (!validation.valid || !validation.sanitized) {
    return res.status(validation.status || 400).json({
      success: false,
      code: validation.code,
      error: validation.errorEn,
      errorAr: validation.errorAr,
    });
  }

  const v = validation.sanitized;
  const galleryPhotos = Array.isArray(inst.galleryPhotos)
    ? inst.galleryPhotos
    : Array.isArray(inst.imageUrls)
    ? inst.imageUrls
    : [];
  const videoReels = Array.isArray(inst.videoReels)
    ? inst.videoReels
    : Array.isArray(inst.videoLinks)
    ? inst.videoLinks.filter(Boolean).map((url: string, idx: number) => ({
        id: `reel-${v.id}-${idx + 1}`,
        title: `Driving Lesson Preview #${idx + 1}`,
        titleAr: `فيديو تعريفي للقيادة #${idx + 1}`,
        duration: '01:15',
        thumbnail: galleryPhotos[0] || v.avatar || '',
        videoUrl: url,
        topic: 'Practical Teaching & Vehicle Tour',
        topicAr: 'شرح عملي وجولة داخل السيارة',
      }))
    : [];

  await db.prepare(`
    INSERT INTO instructors (
      id, name, name_ar, gender, avatar, rating, reviews_count, phone,
      vehicle_model, vehicle_year, transmission, location_area, location_area_ar,
      hourly_rate_egp, bio, bio_ar, verified, status, badges_json,
      national_id, license_number, rokhsa_expiry, criminal_record_checked,
      completed_lessons, pass_rate, match_score, cancellation_rate,
      penalty_fines_total_egp, rejection_count_30d, available_slots_json, admin_notes,
      video_reels_json, gallery_photos_json,
      provider_type, center_id, experience_years, qualifications_json, working_hours_json,
      lat, lng, address, address_ar, points_json, session_duration_minutes
    ) VALUES (
      @id, @name, @nameAr, @gender, @avatar, @rating, @reviewsCount, @phone,
      @vehicleModel, @vehicleYear, @transmission, @locationArea, @locationAreaAr,
      @hourlyRateEgp, @bio, @bioAr, @verified, @status, @badgesJson,
      @nationalId, @licenseNumber, @rokhsaExpiry, @criminalRecordChecked,
      @completedLessons, @passRate, @matchScore, @cancellationRate,
      @penaltyFinesTotalEgp, @rejectionCount30Days, @availableSlotsJson, @adminNotes,
      @videoReelsJson, @galleryPhotosJson,
      @providerType, @centerId, @experienceYears, @qualificationsJson, @workingHoursJson,
      @lat, @lng, @address, @addressAr, @pointsJson, @sessionDurationMinutes
    )
  `).run({
    id: v.id,
    name: v.name,
    nameAr: v.nameAr,
    gender: v.gender,
    avatar: v.avatar,
    rating: 0,
    reviewsCount: 0,
    phone: v.phone,
    vehicleModel: v.vehicleModel,
    vehicleYear: v.vehicleYear,
    transmission: v.transmission,
    locationArea: resolveAreaBilingualLabels(v.locationArea).en,
    locationAreaAr:
      inst.locationAreaAr && inst.locationAreaAr !== inst.locationArea
        ? String(inst.locationAreaAr).slice(0, 160)
        : resolveAreaBilingualLabels(v.locationArea).ar,
    hourlyRateEgp:
      byAdmin && inst.adminOverrideRate && inst.hourlyRateEgp
        ? Number(inst.hourlyRateEgp)
        : Math.round(
            ((
              await db
                .prepare('SELECT MIN(CAST(price_egp AS DOUBLE PRECISION) / NULLIF(hours, 0)) as rate FROM packages WHERE active = 1')
                .get() as any
            )?.rate || 320)
          ),
    bio: v.bio,
    bioAr: v.bioAr,
    verified: 0,
    status: 'pending',
    badgesJson: '[]',
    nationalId: v.nationalIdNumber,
    licenseNumber: v.licenseNumber,
    rokhsaExpiry: String(inst.rokhsaExpiry || '').slice(0, 20),
    criminalRecordChecked: 0,
    completedLessons: 0,
    passRate: 0,
    matchScore: 0,
    cancellationRate: 0,
    penaltyFinesTotalEgp: 0,
    rejectionCount30Days: 0,
    availableSlotsJson: JSON.stringify(inst.availableSlots || []),
    adminNotes: null,
    videoReelsJson: JSON.stringify(videoReels),
    galleryPhotosJson: JSON.stringify(galleryPhotos),
    providerType: 'independent',
    centerId: null,
    experienceYears: v.experienceYears,
    qualificationsJson: JSON.stringify(inst.qualifications || []),
    workingHoursJson: JSON.stringify(inst.workingHours || []),
    lat: v.lat,
    lng: v.lng,
    address: v.address,
    addressAr: v.addressAr,
    pointsJson: JSON.stringify(Array.isArray(inst.points) ? inst.points : []),
    sessionDurationMinutes: normalizeSessionDurationMinutes(inst.sessionDurationMinutes, 120),
  });
  await notifyAdminNewCoach(v.id, v.name);
  const session = byAdmin ? null : await createSession('instructor', v.id);
  res.status(201).json({ success: true, id: v.id, phone: v.phone, status: 'pending', token: session?.token });
});

// Update Instructor Status (e.g. approve onboarding, suspend, request missing docs)
api.put('/api/instructors/:id/status', access.admin, async (req, res) => {
  const { status, verified, notes } = req.body;
  const current = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.id) as any;
  if (!current) return res.status(404).json({ error: 'Instructor not found' });

  const newStatus = status !== undefined ? status : current.status;
  if (!['pending', 'active', 'suspended', 'rejected', 'docs_requested'].includes(newStatus)) throw badRequest('Unknown coach status.');
  const newVerified = newStatus === 'active' ? 1 : verified !== undefined ? (verified ? 1 : 0) : current.verified;
  const newNotes = notes !== undefined ? notes : current.admin_notes;

  await db.prepare(`
    UPDATE instructors
    SET status = ?,
        verified = ?,
        admin_notes = ?
    WHERE id = ?
  `).run(newStatus, newVerified, newNotes, req.params.id);

  if (newStatus === 'suspended') await endCoachAccess(req.params.id);
  await audit(req.actor!, 'instructor.status', 'instructor', req.params.id, { from: current.status, to: newStatus });
  res.json({ success: true, id: req.params.id, status: newStatus, verified: Boolean(newVerified), adminNotes: newNotes });
});

// Update Instructor Weekly Working Shifts & Available Slots
api.put('/api/instructors/:id/schedule', access.instructorSelf, async (req, res) => {
  const current = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.id) as any;
  if (!current) return res.status(404).json({ error: 'Instructor not found' });

  const { workingHours, availableSlots, sessionDurationMinutes } = req.body || {};
  const nextWorkingHoursJson = Array.isArray(workingHours)
    ? JSON.stringify(workingHours)
    : current.working_hours_json;
  const nextAvailableSlotsJson = Array.isArray(availableSlots)
    ? JSON.stringify(availableSlots)
    : current.available_slots_json;
  const nextSessionDurationMinutes =
    sessionDurationMinutes !== undefined
      ? normalizeSessionDurationMinutes(sessionDurationMinutes, 120)
      : normalizeSessionDurationMinutes(current.session_duration_minutes, 120);

  await db.prepare(`
    UPDATE instructors
    SET working_hours_json = ?,
        available_slots_json = ?,
        session_duration_minutes = ?
    WHERE id = ?
  `).run(nextWorkingHoursJson, nextAvailableSlotsJson, nextSessionDurationMinutes, req.params.id);

  res.json({
    success: true,
    id: req.params.id,
    workingHours: JSON.parse(nextWorkingHoursJson || '[]'),
    availableSlots: JSON.parse(nextAvailableSlotsJson || '[]'),
    sessionDurationMinutes: nextSessionDurationMinutes,
  });
});

// Safe partial update of instructor profile (avatar, location, photos, videos, bio, vehicle, shifts)
api.put('/api/instructors/:id', access.instructorSelf, async (req, res) => {
  const current = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.id) as any;
  if (!current) return res.status(404).json({ success: false, error: 'Instructor not found' });

  const byAdmin = req.actor?.type === 'admin';
  const d = req.body || {};
  if (!byAdmin && d.phone !== undefined && normalizeEgyptianMobile(d.phone).e164 !== current.phone) {
    throw new HttpError(403, 'PHONE_LOCKED', 'Contact support to change your sign-in number.', 'تواصل مع الدعم لتغيير رقم الدخول.');
  }
  // New identity documents need a fresh review.
  const identityChanged = !byAdmin && ((d.nationalIdNumber !== undefined && d.nationalIdNumber !== '' && d.nationalIdNumber !== current.national_id) || (d.licenseNumber !== undefined && d.licenseNumber !== '' && d.licenseNumber !== current.license_number));
  if (!byAdmin && d.nationalIdNumber === '') delete d.nationalIdNumber;
  if (!byAdmin && d.licenseNumber === '') delete d.licenseNumber;

  let nextName = current.name;
  if (d.name !== undefined) {
    const nc = validateEgyptianPersonName(d.name, 'coach');
    if (!nc.valid) return res.status(400).json({ success: false, error: nc.errorEn, errorAr: nc.errorAr });
    nextName = nc.value;
  }

  let nextNameAr = current.name_ar;
  if (d.nameAr !== undefined) {
    const nac = validateEgyptianPersonName(d.nameAr, 'coach');
    if (!nac.valid) return res.status(400).json({ success: false, error: nac.errorEn, errorAr: nac.errorAr });
    nextNameAr = nac.value;
  }

  let nextPhone = current.phone;
  if (d.phone !== undefined) {
    const mc = normalizeEgyptianMobile(d.phone);
    if (!mc.valid) return res.status(400).json({ success: false, error: mc.errorEn, errorAr: mc.errorAr });
    const phoneConflict = await findPhoneConflictForRole({
      localPhone: mc.local,
      targetRole: 'coach',
      excludeId: req.params.id,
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

  let nextGender = current.gender || 'male';
  if (d.gender !== undefined) {
    const gc = validateGenderValue(d.gender, true);
    if (!gc.valid) return res.status(400).json({ success: false, error: gc.errorEn, errorAr: gc.errorAr });
    nextGender = gc.value || 'male';
  }

  let nextAvatar = current.avatar;
  if (d.avatar !== undefined) {
    const avc = validateSafeMediaUrl(d.avatar, current.avatar);
    if (!avc.valid) return res.status(400).json({ success: false, error: avc.errorEn, errorAr: avc.errorAr });
    nextAvatar = avc.value;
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

  let nextTransmission = current.transmission;
  if (d.transmission !== undefined) {
    const tc = validateTransmissionValue(d.transmission, true);
    if (!tc.valid) return res.status(400).json({ success: false, error: tc.errorEn, errorAr: tc.errorAr });
    nextTransmission = tc.value;
  }

  let nextNationalId = current.national_id;
  let derivedAge: number | undefined;
  if (d.nationalIdNumber !== undefined) {
    const nidc = validateEgyptianNationalId(d.nationalIdNumber, { minAge: 21, maxAge: 70 });
    if (!nidc.valid) return res.status(400).json({ success: false, error: nidc.errorEn, errorAr: nidc.errorAr });
    nextNationalId = nidc.value;
    derivedAge = nidc.age;
  }

  let nextLicense = current.license_number;
  if (d.licenseNumber !== undefined) {
    const lc = validateEgyptianLicenseNumber(d.licenseNumber);
    if (!lc.valid) return res.status(400).json({ success: false, error: lc.errorEn, errorAr: lc.errorAr });
    nextLicense = lc.value;
  }

  if (d.nationalIdNumber !== undefined || d.licenseNumber !== undefined) {
    const credConflict = await findInstructorCredentialConflict({
      nationalId: d.nationalIdNumber !== undefined ? nextNationalId : undefined,
      licenseNumber: d.licenseNumber !== undefined ? nextLicense : undefined,
      excludeInstructorId: req.params.id,
    });
    if (credConflict.conflict) {
      return res.status(409).json({
        success: false,
        code: credConflict.code,
        error: credConflict.errorEn,
        errorAr: credConflict.errorAr,
      });
    }
  }

  let nextExp = current.experience_years;
  if (d.experienceYears !== undefined) {
    const ec = validateExperienceYears(d.experienceYears, derivedAge);
    if (!ec.valid) return res.status(400).json({ success: false, error: ec.errorEn, errorAr: ec.errorAr });
    nextExp = ec.value;
  }

  let nextBio = current.bio;
  if (d.bio !== undefined) {
    const bc = validateSafeText(d.bio, { labelEn: 'Bio (English)', labelAr: 'النبذة التعريفية', maxLen: 500 });
    if (!bc.valid) return res.status(400).json({ success: false, error: bc.errorEn, errorAr: bc.errorAr });
    nextBio = bc.value || current.bio;
  }

  let nextBioAr = current.bio_ar;
  if (d.bioAr !== undefined) {
    const bac = validateSafeText(d.bioAr, { labelEn: 'Bio (Arabic)', labelAr: 'النبذة التعريفية بالعربية', maxLen: 500 });
    if (!bac.valid) return res.status(400).json({ success: false, error: bac.errorEn, errorAr: bac.errorAr });
    nextBioAr = bac.value || current.bio_ar;
  }

  const nextLocationEn =
    d.locationArea !== undefined
      ? resolveAreaBilingualLabels(d.locationArea).en
      : current.location_area;
  const nextLocationAr =
    d.locationAreaAr !== undefined && d.locationAreaAr !== d.locationArea
      ? d.locationAreaAr
      : d.locationArea !== undefined
      ? resolveAreaBilingualLabels(d.locationArea).ar
      : current.location_area_ar;

  const existingPhotos = JSON.parse(current.gallery_photos_json || '[]');
  const nextPhotos = Array.isArray(d.galleryPhotos)
    ? d.galleryPhotos
    : Array.isArray(d.imageUrls)
    ? d.imageUrls
    : existingPhotos;

  const existingReels = JSON.parse(current.video_reels_json || '[]');
  const nextReels = Array.isArray(d.videoReels)
    ? d.videoReels
    : Array.isArray(d.videoLinks)
    ? d.videoLinks.filter(Boolean).map((url: string, idx: number) => ({
        id: `reel-${req.params.id}-${Date.now()}-${idx}`,
        title: `Driving Lesson Preview #${idx + 1}`,
        titleAr: `فيديو تعريفي للقيادة #${idx + 1}`,
        duration: '00:45',
        thumbnail: nextPhotos[0] || nextAvatar,
        videoUrl: url,
        viewsCount: 0,
        topic: 'Practical Teaching & Vehicle Tour',
        topicAr: 'شرح عملي وجولة داخل السيارة',
      }))
    : existingReels;

  let nextLat = current.lat;
  let nextLng = current.lng;
  const candLat = d.lat !== undefined ? d.lat : d.coordinates?.lat;
  const candLng = d.lng !== undefined ? d.lng : d.coordinates?.lng;
  if (candLat !== undefined && candLng !== undefined) {
    const coordCheck = validateEgyptCoordinates(candLat, candLng);
    if (!coordCheck.valid) {
      return res.status(400).json({ success: false, error: coordCheck.errorEn, errorAr: coordCheck.errorAr });
    }
    nextLat = coordCheck.value.lat;
    nextLng = coordCheck.value.lng;
  }

  let nextAddress: string = current.address || '';
  if (d.address !== undefined) {
    const addrCheck = validateSafeText(d.address, { labelEn: 'Address', labelAr: 'العنوان', maxLen: 220 });
    if (!addrCheck.valid) {
      return res.status(400).json({ success: false, error: addrCheck.errorEn, errorAr: addrCheck.errorAr });
    }
    nextAddress = addrCheck.value;
  }

  let nextAddressAr: string = d.address !== undefined ? nextAddress : (current.address_ar || '');
  if (d.addressAr !== undefined) {
    const addrArCheck = validateSafeText(d.addressAr, { labelEn: 'Address (Arabic)', labelAr: 'العنوان بالعربية', maxLen: 220 });
    if (!addrArCheck.valid) {
      return res.status(400).json({ success: false, error: addrArCheck.errorEn, errorAr: addrArCheck.errorAr });
    }
    nextAddressAr = addrArCheck.value;
  }
  const nextPointsJson = Array.isArray(d.points)
    ? JSON.stringify(d.points)
    : (current.points_json || '[]');

  const nextSessionDurationMinutes =
    d.sessionDurationMinutes !== undefined
      ? normalizeSessionDurationMinutes(d.sessionDurationMinutes, 120)
      : normalizeSessionDurationMinutes(current.session_duration_minutes, 120);

  await db.prepare(`
    UPDATE instructors SET
      name = ?, name_ar = ?, gender = ?, avatar = ?, phone = ?,
      vehicle_model = ?, vehicle_year = ?, transmission = ?,
      location_area = ?, location_area_ar = ?, hourly_rate_egp = ?,
      bio = ?, bio_ar = ?, verified = ?, status = ?,
      badges_json = ?, national_id = ?, license_number = ?, rokhsa_expiry = ?,
      experience_years = ?, qualifications_json = ?,
      gallery_photos_json = ?, video_reels_json = ?,
      working_hours_json = ?, available_slots_json = ?,
      lat = ?, lng = ?, address = ?, address_ar = ?, points_json = ?,
      session_duration_minutes = ?
    WHERE id = ?
  `).run(
    nextName,
    nextNameAr,
    nextGender,
    nextAvatar,
    nextPhone,
    nextVehicleModel,
    nextVehicleYear,
    nextTransmission,
    nextLocationEn,
    nextLocationAr,
    byAdmin && d.hourlyRateEgp !== undefined ? Number(d.hourlyRateEgp) : current.hourly_rate_egp,
    nextBio,
    nextBioAr,
    identityChanged ? 0 : byAdmin && d.verified !== undefined ? (d.verified ? 1 : 0) : current.verified,
    identityChanged ? 'pending' : byAdmin ? d.status ?? current.status : current.status,
    byAdmin && Array.isArray(d.badges) ? JSON.stringify(d.badges) : current.badges_json,
    nextNationalId,
    nextLicense,
    d.rokhsaExpiry ?? current.rokhsa_expiry,
    nextExp,
    Array.isArray(d.qualifications) ? JSON.stringify(d.qualifications) : current.qualifications_json,
    JSON.stringify(nextPhotos),
    JSON.stringify(nextReels),
    Array.isArray(d.workingHours) ? JSON.stringify(d.workingHours) : current.working_hours_json,
    Array.isArray(d.availableSlots) ? JSON.stringify(d.availableSlots) : current.available_slots_json,
    nextLat,
    nextLng,
    nextAddress,
    nextAddressAr,
    nextPointsJson,
    nextSessionDurationMinutes,
    req.params.id
  );

  const updated = await db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.id) as any;
  if (updated.status === 'suspended') await endCoachAccess(req.params.id);
  const coords = resolveCoords(updated);
  const updatedPhotos = JSON.parse(updated.gallery_photos_json || '[]');
  const updatedReels = JSON.parse(updated.video_reels_json || '[]');
  res.json({
    success: true,
    instructor: {
      id: updated.id,
      name: updated.name,
      nameAr: updated.name_ar,
      gender: updated.gender || 'male',
      avatar: updated.avatar,
      rating: updated.rating,
      reviewsCount: updated.reviews_count,
      phone: updated.phone,
      vehicleModel: updated.vehicle_model,
      vehicleYear: updated.vehicle_year,
      transmission: updated.transmission,
      locationArea: updated.location_area,
      locationAreaAr: updated.location_area_ar,
      address: updated.address || '',
      addressAr: updated.address_ar || '',
      coordinates: coords,
      points: JSON.parse(updated.points_json || '[]'),
      hourlyRateEgp: updated.hourly_rate_egp,
      bio: updated.bio,
      bioAr: updated.bio_ar,
      verified: Boolean(updated.verified),
      status: updated.status,
      badges: JSON.parse(updated.badges_json || '[]'),
      nationalIdNumber: updated.national_id,
      licenseNumber: updated.license_number,
      rokhsaExpiry: updated.rokhsa_expiry,
      criminalRecordChecked: Boolean(updated.criminal_record_checked),
      completedLessons: updated.completed_lessons,
      passRate: updated.pass_rate,
      matchScore: updated.match_score,
      cancellationRate: updated.cancellation_rate,
      penaltyFinesTotalEgp: updated.penalty_fines_total_egp,
      rejectionCount30Days: updated.rejection_count_30d,
      availableSlots: JSON.parse(updated.available_slots_json || '[]'),
      videoReels: updatedReels,
      videoLinks: updatedReels.map((v: any) => v?.videoUrl || v).filter(Boolean),
      galleryPhotos: updatedPhotos,
      imageUrls: updatedPhotos,
      providerType: updated.provider_type || 'independent',
      centerId: updated.center_id || undefined,
      experienceYears: updated.experience_years,
      qualifications: JSON.parse(updated.qualifications_json || '[]'),
      workingHours: JSON.parse(updated.working_hours_json || '[]'),
      lat: coords?.lat,
      lng: coords?.lng,
      sessionDurationMinutes: normalizeSessionDurationMinutes(updated.session_duration_minutes, 120),
    },
  });
});

// Delete specific instructor
}
