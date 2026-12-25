import { db } from '../db/client.ts';
import { badRequest, conflict, HttpError } from '../http/errors.ts';
import { detectSlotConflict, formatDateToIsoDay, normalizeSessionDayKey } from '../../src/core/booking/bookingEngine.ts';
import { parseTimeSlotStartMinutes } from '../../src/core/booking/cancellationPolicy.ts';
import { buildAvailableSlotsFromWorkingHours, isTimeSlotWithinWorkingHours } from '../../src/core/booking/shiftSchedule.ts';
import { formatMinutesTo12h, generateShiftTimeSlots } from '../../src/core/booking/sessionDuration.ts';

/** Statuses that occupy the coach's and the student's time. */
export const LIVE = "('held','requested','confirmed','reschedule_requested','in_progress')";
const MAX_DAYS_AHEAD = 120;
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export interface LessonTime { startsAt: string; endsAt: string; dayKey: string; date: string; timeSlot: string }

/** Turns the app's date and time text into exact instants. Unclear input is refused, never guessed. */
export function resolveLessonTime(date: unknown, timeSlot: unknown, durationMinutes: number, isoDate?: unknown, now = new Date()): LessonTime {
  const raw = String(isoDate || date || '').trim();
  let dayKey = normalizeSessionDayKey(raw);
  const weekday = DAYS.indexOf(raw.toLowerCase());
  if (weekday >= 0) {
    const d = new Date(now);
    d.setDate(d.getDate() + (((weekday - d.getDay() + 7) % 7) || 7));
    dayKey = formatDateToIsoDay(d);
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
  const start = parseTimeSlotStartMinutes(String(timeSlot ?? ''));
  if (!m || start === null) throw badRequest('Choose a valid lesson date and time.', 'اختر تاريخ ووقت صحيحين للحصة.', 'INVALID_LESSON_TIME');
  const starts = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Math.floor(start / 60), start % 60);
  if (starts.getMonth() !== Number(m[2]) - 1) throw badRequest('Choose a valid lesson date and time.', 'اختر تاريخ ووقت صحيحين للحصة.', 'INVALID_LESSON_TIME');
  if (starts.getTime() <= now.getTime()) throw badRequest('This time has already passed. Choose a later one.', 'هذا الموعد مضى بالفعل. اختر موعداً لاحقاً.', 'LESSON_IN_PAST');
  if (starts.getTime() - now.getTime() > MAX_DAYS_AHEAD * 86_400_000) throw badRequest('Lessons can be booked up to 120 days ahead.', 'يمكن الحجز حتى ١٢٠ يوماً مقدماً.', 'LESSON_TOO_FAR');
  const ends = new Date(starts.getTime() + durationMinutes * 60_000);
  return { startsAt: starts.toISOString(), endsAt: ends.toISOString(), dayKey, date: labelFor(starts), timeSlot: slotText(starts, ends) };
}

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
export const slotText = (s: Date, e: Date) => `${formatMinutesTo12h(minutesOf(s))} - ${formatMinutesTo12h(minutesOf(e))}`;
const labelFor = (d: Date) => `${d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} (${formatDateToIsoDay(d)})`;

export interface Busy { starts: number; ends: number }

export async function loadBusy(ids: string[]): Promise<Map<string, Busy[]>> {
  const out = new Map<string, Busy[]>();
  if (!ids.length) return out;
  const marks = ids.map(() => '?').join(',');
  const rows = await db
    .prepare(`SELECT instructor_id, starts_at, ends_at FROM sessions WHERE status IN ${LIVE} AND ends_at > now() AND instructor_id IN (${marks})
      UNION ALL SELECT instructor_id, starts_at, ends_at FROM blocked_schedule_slots WHERE ends_at > now() AND instructor_id IN (${marks})`)
    .all(...ids, ...ids);
  for (const r of rows) {
    const list = out.get(r.instructor_id) ?? [];
    list.push({ starts: Date.parse(r.starts_at), ends: Date.parse(r.ends_at) });
    out.set(r.instructor_id, list);
  }
  return out;
}

/** The coach's open times for the next week. They come from today's working hours, so they are never out of date, and are marked as booked from real lessons. */
export function applyBookings(row: any, busy: Busy[] = []): any[] {
  const hours = JSON.parse(row.working_hours_json || '[]');
  const slots = Array.isArray(hours) && hours.length ? buildAvailableSlotsFromWorkingHours(row.id, hours, 8, Number(row.session_duration_minutes) || 120).slice(0, 24) : JSON.parse(row.available_slots_json || '[]');
  if (!Array.isArray(slots)) return [];
  return slots.map((s: any) => {
    try {
      const t = resolveLessonTime(s.dateString, s.timeSlot, Number(row.session_duration_minutes) || 120);
      const a = Date.parse(t.startsAt), b = Date.parse(t.endsAt);
      return { ...s, isBooked: busy.some((x) => x.starts < b && x.ends > a), blockedForStudentName: undefined };
    } catch {
      return { ...s, isBooked: true, blockedForStudentName: undefined };
    }
  });
}

/**
 * Refuses a time the coach cannot take: outside working hours, blocked, overlapping,
 * without travel time, or over the daily limit. Call it while holding the coach's lock.
 */
export async function assertSlotFree(p: {
  instructor: any; date: unknown; isoDate?: unknown; timeSlot: unknown; durationMinutes: number; pickupLocation: string; excludeSessionId?: string;
}): Promise<LessonTime> {
  const t = resolveLessonTime(p.date, p.timeSlot, Number(p.durationMinutes) || 120, p.isoDate);
  const hours = JSON.parse(p.instructor.working_hours_json || '[]');
  if (Array.isArray(hours) && hours.length && !isTimeSlotWithinWorkingHours(hours, t.dayKey, t.timeSlot)) {
    throw conflict('INSTRUCTOR_UNAVAILABLE', `${p.instructor.name} does not work at this time.`, `الكابتن ${p.instructor.name_ar || p.instructor.name} غير متاح في هذا الموعد.`, { conflictType: 'INSTRUCTOR_UNAVAILABLE' });
  }
  const blocked = await db
    .prepare('SELECT 1 AS x FROM blocked_schedule_slots WHERE instructor_id = ? AND starts_at < ? AND ends_at > ? LIMIT 1')
    .get(p.instructor.id, t.endsAt, t.startsAt);
  const rows = await db
    .prepare(`SELECT id, starts_at, ends_at, pickup_location, status FROM sessions
      WHERE instructor_id = ? AND id <> ? AND (status IN ${LIVE} OR status = 'completed')
        AND starts_at > ?::timestamptz - interval '1 day' AND starts_at < ?::timestamptz + interval '1 day'`)
    .all(p.instructor.id, p.excludeSessionId ?? '', t.startsAt, t.startsAt);
  const overlap = rows.some((r) => r.status !== 'completed' && Date.parse(r.starts_at) < Date.parse(t.endsAt) && Date.parse(r.ends_at) > Date.parse(t.startsAt));
  if (blocked || overlap) throw slotTaken();
  const check = detectSlotConflict({
    instructorId: p.instructor.id, date: t.dayKey, timeSlot: t.timeSlot, pickupLocation: p.pickupLocation,
    existingSessions: rows.map((r) => {
      const s = new Date(r.starts_at), e = new Date(r.ends_at);
      return { id: r.id, instructorId: p.instructor.id, date: formatDateToIsoDay(s), timeSlot: slotText(s, e), pickupLocation: r.pickup_location, status: r.status };
    }),
  });
  if (check.hasConflict) {
    throw conflict(check.conflictType ?? 'SLOT_TAKEN', check.messageEn ?? 'This time is not available.', check.messageAr ?? 'هذا الموعد غير متاح.', {
      conflictType: check.conflictType, suggestedAlternativeSlots: check.suggestedAlternativeSlots,
    });
  }
  return t;
}

/** Every lesson time of one day, each checked with the same rules as a real booking. */
export async function openTimesFor(instructor: any, isoDate: string, durationMinutes: number) {
  const out: Array<{ label: string; shiftId: 'morning' | 'evening' | 'night'; open: boolean; reason?: 'past' | 'off' | 'taken' }> = [];
  for (const shiftId of ['morning', 'evening', 'night'] as const) {
    for (const label of generateShiftTimeSlots(shiftId, durationMinutes)) {
      try {
        await assertSlotFree({ instructor, date: isoDate, timeSlot: label, durationMinutes, pickupLocation: instructor.location_area });
        out.push({ label, shiftId, open: true });
      } catch (err) {
        if (!(err instanceof HttpError)) throw err;
        out.push({ label, shiftId, open: false, reason: err.code === 'LESSON_IN_PAST' ? 'past' : err.code === 'INSTRUCTOR_UNAVAILABLE' ? 'off' : 'taken' });
      }
    }
  }
  // Nights are listed only for coaches who work at night.
  return out.filter((t) => t.shiftId !== 'night' || t.open || t.reason === 'taken');
}

/** One lesson a day per student, and never two at once. */
export async function assertStudentFree(studentId: string, t: LessonTime, excludeSessionId = ''): Promise<void> {
  const rows = await db
    .prepare(`SELECT session_number, starts_at FROM sessions WHERE student_id = ? AND id <> ? AND status IN ${LIVE}`)
    .all(studentId, excludeSessionId);
  const same = rows.find((r) => formatDateToIsoDay(new Date(r.starts_at)) === t.dayKey);
  if (same) {
    throw conflict('SAME_DAY_LIMIT', 'You already have a lesson on this day. Choose a different day.', 'لديك حصة أخرى في نفس اليوم. اختر يوماً آخر.', { conflictType: 'SAME_DAY_LIMIT' });
  }
}

export const slotTaken = () =>
  conflict('SLOT_TAKEN', 'This time has just been booked. Please choose another.', 'تم حجز هذا الموعد للتو. يرجى اختيار موعد آخر.', { conflictType: 'DIRECT_OVERLAP' });
