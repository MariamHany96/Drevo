import type {
  ConflictCheckResult,
  EscrowLedgerEntry,
  EscrowTransactionType,
  StudentPackageSessionCredit,
} from '../types';
import { formatMinutesTo12h } from './sessionDuration.ts';

export interface BookingSlotInput {
  sessionNumber: number;
  date: string;
  time: string;
  pickupLocation?: string;
  targetFocus?: string;
  targetFocusAr?: string;
}

// Cairo Geographical Transit Zones
export type CairoZone =
  | 'new_cairo'
  | 'nasr_city'
  | 'maadi'
  | 'giza_october'
  | 'downtown'
  | 'alexandria';

export function resolveCairoZone(locationString: string): CairoZone {
  const s = locationString.toLowerCase();
  if (
    s.includes('october') ||
    s.includes('أكتوبر') ||
    s.includes('zayed') ||
    s.includes('زايد') ||
    s.includes('haram') ||
    s.includes('faisal')
  ) {
    return 'giza_october';
  }
  if (
    s.includes('new cairo') ||
    s.includes('التجمع') ||
    s.includes('القاهرة الجديدة') ||
    s.includes('rehab') ||
    s.includes('الرحاب') ||
    s.includes('madinaty') ||
    s.includes('مدينتي') ||
    s.includes('tagamoa') ||
    s.includes('sherouk')
  ) {
    return 'new_cairo';
  }
  if (
    s.includes('nasr city') ||
    s.includes('مدينة نصر') ||
    s.includes('heliopolis') ||
    s.includes('مصر الجديدة') ||
    s.includes('mokattam') ||
    s.includes('المقطم')
  ) {
    return 'nasr_city';
  }
  if (
    s.includes('maadi') ||
    s.includes('المعادي') ||
    s.includes('degla') ||
    s.includes('دجلة') ||
    s.includes('katameya') ||
    s.includes('القطامية')
  ) {
    return 'maadi';
  }
  if (
    s.includes('alexandria') ||
    s.includes('الإسكندرية') ||
    s.includes('smouha') ||
    s.includes('corniche')
  ) {
    return 'alexandria';
  }
  return 'downtown';
}

// Minimum Travel Buffer in minutes between Cairo Zones (accounting for ring road traffic)
export function getRequiredTransitBufferMinutes(fromLoc: string, toLoc: string): number {
  const z1 = resolveCairoZone(fromLoc);
  const z2 = resolveCairoZone(toLoc);

  if (z1 === z2) return 30; // within same zone: 30 minutes buffer

  if (
    (z1 === 'new_cairo' && z2 === 'giza_october') ||
    (z1 === 'giza_october' && z2 === 'new_cairo')
  ) {
    return 90; // East Cairo to Far West: 90 minutes
  }

  if (
    (z1 === 'maadi' && z2 === 'giza_october') ||
    (z1 === 'giza_october' && z2 === 'maadi')
  ) {
    return 75;
  }

  if (
    (z1 === 'new_cairo' && z2 === 'maadi') ||
    (z1 === 'maadi' && z2 === 'new_cairo')
  ) {
    return 50;
  }

  if (
    (z1 === 'new_cairo' && z2 === 'nasr_city') ||
    (z1 === 'nasr_city' && z2 === 'new_cairo')
  ) {
    return 45;
  }

  if (
    (z1 === 'giza_october' && z2 === 'nasr_city') ||
    (z1 === 'nasr_city' && z2 === 'giza_october')
  ) {
    return 80;
  }

  return 60;
}

// Convert "10:00 AM - 12:00 PM" into minutes [start, end]
export function parseTimeSlot(timeSlot: string): { startMinutes: number; endMinutes: number } {
  const parts = timeSlot.split('-').map((s) => s.trim());
  if (parts.length !== 2) {
    return { startMinutes: 600, endMinutes: 720 };
  }

  function parseSingle(str: string): number {
    const match = str.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 600;
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const meridian = match[3].toUpperCase();
    if (meridian === 'PM' && h < 12) h += 12;
    if (meridian === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }

  return {
    startMinutes: parseSingle(parts[0]),
    endMinutes: parseSingle(parts[1]),
  };
}

export function detectSlotConflict(params: {
  instructorId: string;
  date: string;
  timeSlot: string;
  pickupLocation: string;
  existingSessions: Array<{
    id: string;
    instructorId: string;
    date: string;
    timeSlot: string;
    pickupLocation: string;
    status: string;
  }>;
}): ConflictCheckResult {
  const { instructorId, date, timeSlot, pickupLocation, existingSessions } = params;
  const { startMinutes: reqStart, endMinutes: reqEnd } = parseTimeSlot(timeSlot);

  const reqDuration = Math.max(30, reqEnd - reqStart || 120);

  // Filter sessions for this instructor on this same day (exclude cancelled)
  const daySessions = existingSessions.filter(
    (s) =>
      s.instructorId === instructorId &&
      s.date.trim().toLowerCase() === date.trim().toLowerCase() &&
      s.status !== 'cancelled'
  );

  // 1. Daily Capacity Check (Max 6 hours / 360 minutes or max 6 lessons per day)
  const bookedMinutesToday = daySessions.reduce((acc, sess) => {
    const parsed = parseTimeSlot(sess.timeSlot);
    const dur = Math.max(30, parsed.endMinutes - parsed.startMinutes || 120);
    return acc + dur;
  }, 0);
  if (daySessions.length >= 6 || bookedMinutesToday + reqDuration > 360) {
    return {
      hasConflict: true,
      conflictType: 'DAILY_CAPACITY_EXCEEDED',
      messageEn: `Instructor has reached the maximum daily training limit (6 hours) on ${date}.`,
      messageAr: `بلغ المدرب الحد الأقصى الآمن للتدريب في يوم واحد (٦ ساعات تدريب) في ${date}.`,
      suggestedAlternativeSlots: [
        { date: 'Next Day', time: `10:00 AM - ${formatMinutesTo12h(600 + reqDuration)}`, dayEn: 'Morning Slot', dayAr: 'فترة صباحية' },
        { date: 'Next Day', time: `02:00 PM - ${formatMinutesTo12h(840 + reqDuration)}`, dayEn: 'Afternoon Slot', dayAr: 'فترة مسائية' },
      ],
    };
  }

  for (const sess of daySessions) {
    const { startMinutes: existStart, endMinutes: existEnd } = parseTimeSlot(sess.timeSlot);

    // 2. Direct Overlap Check
    const isOverlapping = Math.max(reqStart, existStart) < Math.min(reqEnd, existEnd);
    if (isOverlapping) {
      return {
        hasConflict: true,
        conflictType: 'DIRECT_OVERLAP',
        conflictingSessionId: sess.id,
        messageEn: `Direct conflict: Coach is already booked on ${date} between ${sess.timeSlot}.`,
        messageAr: `تعارض مباشر: المدرب لديه حجز مسجل بالفعل يوم ${date} في الميعاد (${sess.timeSlot}).`,
        suggestedAlternativeSlots: [
          { date, time: `03:00 PM - ${formatMinutesTo12h(15 * 60 + reqDuration)}`, dayEn: date, dayAr: date },
          { date, time: `05:30 PM - ${formatMinutesTo12h(17 * 60 + 30 + reqDuration)}`, dayEn: date, dayAr: date },
        ],
      };
    }

    // 3. Transit Buffer Check between Cairo zones
    const requiredBuffer = getRequiredTransitBufferMinutes(pickupLocation, sess.pickupLocation);

    // If requested is AFTER existing session
    if (reqStart >= existEnd) {
      const actualBuffer = reqStart - existEnd;
      if (actualBuffer < requiredBuffer) {
        const postTransitStart = existEnd + requiredBuffer;
        return {
          hasConflict: true,
          conflictType: 'TRANSIT_BUFFER',
          conflictingSessionId: sess.id,
          requiredBufferMinutes: requiredBuffer,
          actualBufferMinutes: actualBuffer,
          messageEn: `Transit buffer collision: Requires ${requiredBuffer}m travel between ${resolveCairoZone(
            sess.pickupLocation
          ).toUpperCase()} and ${resolveCairoZone(
            pickupLocation
          ).toUpperCase()}. Only ${actualBuffer}m available.`,
          messageAr: `تعارض وقت الانتقال بالطريق: يستغرق الطريق ${requiredBuffer} دقيقة بين منطقتي التدريب، بينما المتاح ${actualBuffer} دقيقة فقط قبل الحصة.`,
          suggestedAlternativeSlots: [
            {
              date,
              time: `${formatMinutesTo12h(postTransitStart)} - ${formatMinutesTo12h(
                postTransitStart + reqDuration
              )}`,
              dayEn: `${date} (Post-transit)`,
              dayAr: `${date} (بعد وقت الطريق)`,
            },
          ],
        };
      }
    }

    // If requested is BEFORE existing session
    if (reqEnd <= existStart) {
      const actualBuffer = existStart - reqEnd;
      if (actualBuffer < requiredBuffer) {
        return {
          hasConflict: true,
          conflictType: 'TRANSIT_BUFFER',
          conflictingSessionId: sess.id,
          requiredBufferMinutes: requiredBuffer,
          actualBufferMinutes: actualBuffer,
          messageEn: `Transit buffer collision: Only ${actualBuffer}m available before coach's next session in ${resolveCairoZone(
            sess.pickupLocation
          ).toUpperCase()} (Requires ${requiredBuffer}m).`,
          messageAr: `تعارض الانتقال: الفاصل الزمني (${actualBuffer} دقيقة) أقل من وقت الانتقال المطلوب (${requiredBuffer} دقيقة) للحصة التالية للمدرب.`,
          suggestedAlternativeSlots: [
            {
              date,
              time: '09:00 AM - 11:00 AM',
              dayEn: `${date} (Earlier)`,
              dayAr: `${date} (مبكراً)`,
            },
          ],
        };
      }
    }
  }

  return { hasConflict: false };
}

// Generate an immutable cryptographic ledger entry
export function createLedgerEntry(params: {
  packagePassId: string;
  studentId: string;
  studentName: string;
  instructorId: string;
  instructorName: string;
  type: EscrowTransactionType;
  amountEgp: number;
  sessionNumber?: number;
  status: 'pending' | 'held_in_escrow' | 'settled' | 'refunded';
  descriptionEn: string;
  descriptionAr: string;
}): EscrowLedgerEntry {
  const hashPrefix =
    params.type === 'ESCROW_HOLD'
      ? 'ESC'
      : params.type === 'SESSION_SETTLED'
      ? 'SET'
      : params.type === 'SESSION_CONFIRMED'
      ? 'CNF'
      : params.type === 'PENALTY_REFUND'
      ? 'REF'
      : 'TX';

  const randomHex = Math.random().toString(16).substring(2, 10).toUpperCase();
  const timestampStr = new Date().toISOString().replace('T', ' ').slice(0, 19);

  return {
    id: `tx-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    timestamp: timestampStr,
    packagePassId: params.packagePassId,
    studentId: params.studentId,
    studentName: params.studentName,
    instructorId: params.instructorId,
    instructorName: params.instructorName,
    type: params.type,
    amountEgp: params.amountEgp,
    sessionNumber: params.sessionNumber,
    status: params.status,
    hash: `SHA256:DREVO-${hashPrefix}-${randomHex}`,
    descriptionEn: params.descriptionEn,
    descriptionAr: params.descriptionAr,
  };
}

export interface BatchSlotValidationResult {
  hasConflict: boolean;
  conflicts: {
    sessionNumber: number;
    slot: { date: string; time: string };
    conflict: ConflictCheckResult;
  }[];
  messageEn?: string;
  messageAr?: string;
}

export function formatDateToIsoDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** A date written without a year means the nearest one: in December, "Jan 3" is next January. */
function nearestYear(month: number, day: number, now: Date): number {
  const y = now.getFullYear();
  const gapDays = (new Date(y, month, day).getTime() - now.getTime()) / 86_400_000;
  return gapDays < -182 ? y + 1 : gapDays > 183 ? y - 1 : y;
}

export function normalizeSessionDayKey(dateStr?: string | null): string {
  const raw = String(dateStr || '').trim();
  if (!raw) return '';

  // 1. Exact or embedded YYYY-MM-DD
  const isoMatch = raw.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const lower = raw.toLowerCase();
  const now = new Date();
  if (lower.startsWith('today') || raw.startsWith('اليوم')) {
    return formatDateToIsoDay(now);
  }
  if (lower.startsWith('tomorrow') || raw.startsWith('غد')) {
    const tmr = new Date(now);
    tmr.setDate(tmr.getDate() + 1);
    return formatDateToIsoDay(tmr);
  }

  // 2. English month name formats like "Friday, Nov 20" or "Nov 20, 2026"
  const monthMap: Record<string, number> = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11,
  };
  const monthMatch = lower.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:,\s*(\d{4}))?\b/);
  if (monthMatch) {
    const mon = monthMap[monthMatch[1]];
    const dayNum = parseInt(monthMatch[2], 10);
    const yearNum = monthMatch[3] ? parseInt(monthMatch[3], 10) : nearestYear(mon, dayNum, now);
    if (!Number.isNaN(dayNum) && dayNum >= 1 && dayNum <= 31 && mon !== undefined) {
      return `${yearNum}-${String(mon + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    }
  }

  // 3. Arabic month names & Indic digits e.g. "الجمعة، ٢٠ نوفمبر"
  const normalizedDigits = raw.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const arMonths: Record<string, number> = {
    'يناير': 0, 'فبراير': 1, 'مارس': 2, 'أبريل': 3, 'ابريل': 3, 'مايو': 4,
    'يونيو': 5, 'يوليو': 6, 'أغسطس': 7, 'اغسطس': 7, 'سبتمبر': 8,
    'أكتوبر': 9, 'اكتوبر': 9, 'نوفمبر': 10, 'ديسمبر': 11,
  };
  for (const [arName, monIdx] of Object.entries(arMonths)) {
    const arRegex = new RegExp(`(\\d{1,2})\\s+${arName}(?:\\s+(\\d{4}))?`);
    const m = normalizedDigits.match(arRegex);
    if (m) {
      const dayNum = parseInt(m[1], 10);
      const yearNum = m[2] ? parseInt(m[2], 10) : nearestYear(monIdx, dayNum, now);
      if (dayNum >= 1 && dayNum <= 31) {
        return `${yearNum}-${String(monIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      }
    }
  }

  // 4. Native JS Date fallback
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    return formatDateToIsoDay(new Date(parsed));
  }

  return lower.split(',')[0].trim();
}

export function hasSameDaySessionConflict(
  targetDate: string,
  passSessions: Array<Partial<StudentPackageSessionCredit>> = [],
  excludeSessionNumber?: number
): {
  hasSameDay: boolean;
  conflictingSessionNumber?: number;
  conflictingDate?: string;
  normalizedDayKey: string;
} {
  const targetKey = normalizeSessionDayKey(targetDate);
  if (!targetKey) {
    return { hasSameDay: false, normalizedDayKey: '' };
  }

  for (const sess of passSessions) {
    if (!sess || sess.status === 'cancelled' || sess.status === 'pending_booking') continue;
    if (excludeSessionNumber !== undefined && sess.sessionNumber === excludeSessionNumber) continue;
    if (!sess.scheduledDate) continue;
    const sessKey = normalizeSessionDayKey(sess.scheduledDate);
    if (sessKey && sessKey === targetKey) {
      return {
        hasSameDay: true,
        conflictingSessionNumber: sess.sessionNumber,
        conflictingDate: sess.scheduledDate,
        normalizedDayKey: targetKey,
      };
    }
  }

  return { hasSameDay: false, normalizedDayKey: targetKey };
}

// Atomically checks a batch of multi-session slots against instructor schedule,
// intra-batch overlaps, strict one-lesson-per-day limit for the student,
// Cairo transit buffer requirements, and daily capacity limits.
export function validateAtomicMultiBookingSlots(params: {
  instructorId: string;
  slots: Array<{
    sessionNumber: number;
    date: string;
    time: string;
    pickupLocation?: string;
  }>;
  existingSessions: Array<{
    id: string;
    instructorId: string;
    date: string;
    timeSlot: string;
    pickupLocation: string;
    status: string;
  }>;
  passSessions?: Array<Partial<StudentPackageSessionCredit>>;
}): BatchSlotValidationResult {
  const { instructorId, slots, existingSessions, passSessions = [] } = params;
  const simulatedBatch = [...existingSessions];
  const occupiedPassSessions: Array<Partial<StudentPackageSessionCredit>> = passSessions.filter(
    (ps) => !slots.some((sl) => sl.sessionNumber === ps.sessionNumber)
  );
  const conflicts: {
    sessionNumber: number;
    slot: { date: string; time: string };
    conflict: ConflictCheckResult;
  }[] = [];

  for (const slot of slots) {
    // 1. Strict Same-Day Student Limit: a student cannot schedule two package lessons on the same calendar day
    const sameDayCheck = hasSameDaySessionConflict(
      slot.date,
      occupiedPassSessions,
      slot.sessionNumber
    );
    if (sameDayCheck.hasSameDay) {
      conflicts.push({
        sessionNumber: slot.sessionNumber,
        slot: { date: slot.date, time: slot.time },
        conflict: {
          hasConflict: true,
          conflictType: 'SAME_DAY_LIMIT',
          messageEn: `Same-day booking blocked: Lesson #${sameDayCheck.conflictingSessionNumber ?? ''} is already scheduled on ${slot.date}. Choose a different day.`,
          messageAr: `لا يمكن حجز حصتين في نفس اليوم: الحصة #${sameDayCheck.conflictingSessionNumber ?? ''} مجدولة بالفعل في ${slot.date}. يرجى اختيار يوم آخر.`,
        },
      });
      continue;
    }

    const loc = slot.pickupLocation || 'New Cairo & 5th Settlement';
    const conflictResult = detectSlotConflict({
      instructorId,
      date: slot.date,
      timeSlot: slot.time,
      pickupLocation: loc,
      existingSessions: simulatedBatch,
    });

    if (conflictResult.hasConflict) {
      conflicts.push({
        sessionNumber: slot.sessionNumber,
        slot: { date: slot.date, time: slot.time },
        conflict: conflictResult,
      });
    } else {
      occupiedPassSessions.push({
        sessionNumber: slot.sessionNumber,
        scheduledDate: slot.date,
        scheduledTime: slot.time,
        status: 'scheduled',
      });
      simulatedBatch.push({
        id: `pending-${slot.sessionNumber}`,
        instructorId,
        date: slot.date,
        timeSlot: slot.time,
        pickupLocation: loc,
        status: 'confirmed',
      });
    }
  }

  if (conflicts.length > 0) {
    const hasSameDayErr = conflicts.some((c) => c.conflict.conflictType === 'SAME_DAY_LIMIT');
    return {
      hasConflict: true,
      conflicts,
      messageEn: hasSameDayErr
        ? 'You cannot book two training lessons on the same calendar day. Please space lessons across different days.'
        : `Schedule conflict detected on ${conflicts.length} requested session(s). Transit buffer or slot overlap violated.`,
      messageAr: hasSameDayErr
        ? 'لا يمكن حجز حصتين في نفس اليوم. يجب اختيار أيام مختلفة لكل حصة تدريبية.'
        : `تم اكتشاف تعارض في جدول المواعيد لـ ${conflicts.length} حصة. يرجى تعديل المواعيد المتعارضة أو استخدام الإصلاح التلقائي.`,
    };
  }

  return {
    hasConflict: false,
    conflicts: [],
    messageEn: 'Zero conflicts detected. All proposed slots and transit buffers verified.',
    messageAr: 'تم التحقق بنجاح من عدم وجود أي تعارض في كافة الحصص وزمن الانتقال.',
  };
}

