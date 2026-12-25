import type {
  CenterDriverWorkingHour,
  Instructor,
  InstructorAvailableSlot,
  ShiftId,
} from '../types';
import {
  generateShiftTimeSlots,
  normalizeSessionDurationMinutes,
} from './sessionDuration.ts';

export interface ShiftDefinition {
  id: ShiftId;
  labelEn: string;
  labelAr: string;
  shortLabelEn: string;
  shortLabelAr: string;
  rangeEn: string;
  rangeAr: string;
  startTime24: string;
  endTime24: string;
  startMin: number; // inclusive minutes from 00:00
  endMin: number; // exclusive minutes from 00:00 (max 1440)
  defaultSlots: string[];
}

export const SHIFT_DEFINITIONS: ShiftDefinition[] = [
  {
    id: 'morning',
    labelEn: 'Morning (8am-4pm)',
    labelAr: 'الفترة الصباحية (٨ ص – ٤ م)',
    shortLabelEn: 'Morning',
    shortLabelAr: 'صباحي',
    rangeEn: '8am–4pm',
    rangeAr: '٨ ص – ٤ م',
    startTime24: '08:00',
    endTime24: '16:00',
    startMin: 8 * 60, // 480
    endMin: 16 * 60, // 960
    defaultSlots: ['08:30 AM - 10:30 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM'],
  },
  {
    id: 'evening',
    labelEn: 'Afternoon (4pm-12am)',
    labelAr: 'فترة العصر والمساء (٤ م – ١٢ ص)',
    shortLabelEn: 'Afternoon',
    shortLabelAr: 'مسائي',
    rangeEn: '4pm–12am',
    rangeAr: '٤ م – ١٢ ص',
    startTime24: '16:00',
    endTime24: '24:00',
    startMin: 16 * 60, // 960
    endMin: 24 * 60, // 1440
    defaultSlots: ['04:30 PM - 06:30 PM', '07:00 PM - 09:00 PM', '09:30 PM - 11:30 PM'],
  },
  {
    id: 'night',
    labelEn: 'Night (12am-8am)',
    labelAr: 'الفترة الليلية (١٢ ص – ٨ ص)',
    shortLabelEn: 'Night',
    shortLabelAr: 'ليلي',
    rangeEn: '12am–8am',
    rangeAr: '١٢ ص – ٨ ص',
    startTime24: '00:00',
    endTime24: '08:00',
    startMin: 0,
    endMin: 8 * 60, // 480
    defaultSlots: ['12:30 AM - 02:30 AM', '03:00 AM - 05:00 AM', '05:30 AM - 07:30 AM'],
  },
];

export function normalizeShiftId(raw?: string | null): ShiftId | 'all' {
  if (!raw || raw === 'all') return 'all';
  const v = raw.trim().toLowerCase();
  if (v === 'morning' || v === 'day') return 'morning';
  if (v === 'evening' || v === 'afternoon') return 'evening';
  if (v === 'night') return 'night';
  return 'all';
}

export const SHIFT_MAP: Record<ShiftId, ShiftDefinition> = {
  morning: SHIFT_DEFINITIONS[0],
  evening: SHIFT_DEFINITIONS[1],
  night: SHIFT_DEFINITIONS[2],
};

export interface UpcomingDateOption {
  isoDate: string; // YYYY-MM-DD
  dayEn: string; // Sunday..Saturday
  dayAr: string;
  shortDayEn: string; // Sun..Sat
  shortDayAr: string;
  dayNumber: string; // 1..31
  monthShortEn: string;
  monthShortAr: string;
  isToday: boolean;
  isTomorrow: boolean;
  badgeEn?: string;
  badgeAr?: string;
  displayLabelEn: string; // e.g. "Tomorrow · Wed 18"
  displayLabelAr: string; // e.g. "غداً · الأربعاء ١٨"
  compactDateEn: string; // e.g. "Wed, Nov 18"
  compactDateAr: string; // e.g. "الأربعاء ١٨ نوفمبر"
}

const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const ORDERED_WEEK_DAYS: Array<{ dayEn: string; dayAr: string; shortAr: string }> = [
  { dayEn: 'Saturday', dayAr: 'السبت', shortAr: 'سبت' },
  { dayEn: 'Sunday', dayAr: 'الأحد', shortAr: 'أحد' },
  { dayEn: 'Monday', dayAr: 'الإثنين', shortAr: 'إثنين' },
  { dayEn: 'Tuesday', dayAr: 'الثلاثاء', shortAr: 'ثلاثاء' },
  { dayEn: 'Wednesday', dayAr: 'الأربعاء', shortAr: 'أربعاء' },
  { dayEn: 'Thursday', dayAr: 'الخميس', shortAr: 'خميس' },
  { dayEn: 'Friday', dayAr: 'الجمعة', shortAr: 'جمعة' },
];

export function formatIsoLocalDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getUpcomingDates(count = 14, baseDate?: Date): UpcomingDateOption[] {
  const start = baseDate ? new Date(baseDate) : new Date();
  start.setHours(0, 0, 0, 0);

  const list: UpcomingDateOption[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const wd = d.getDay();
    const dayEn = WEEKDAYS_EN[wd];
    const dayAr = WEEKDAYS_AR[wd];
    const shortDayEn = WEEKDAYS_SHORT_EN[wd];
    const shortDayAr = dayAr;
    const dayNumber = String(d.getDate());
    const monthIdx = d.getMonth();
    const monthShortEn = MONTHS_EN[monthIdx];
    const monthShortAr = MONTHS_AR[monthIdx];
    const isoDate = formatIsoLocalDate(d);
    const isToday = i === 0;
    const isTomorrow = i === 1;
    const badgeEn = isToday ? 'Today' : isTomorrow ? 'Tomorrow' : undefined;
    const badgeAr = isToday ? 'اليوم' : isTomorrow ? 'غداً' : undefined;
    const compactDateEn = `${shortDayEn}, ${monthShortEn} ${dayNumber}`;
    const compactDateAr = `${dayAr} ${dayNumber} ${monthShortAr}`;

    list.push({
      isoDate,
      dayEn,
      dayAr,
      shortDayEn,
      shortDayAr,
      dayNumber,
      monthShortEn,
      monthShortAr,
      isToday,
      isTomorrow,
      badgeEn,
      badgeAr,
      displayLabelEn: badgeEn ? `${badgeEn} (${compactDateEn})` : compactDateEn,
      displayLabelAr: badgeAr ? `${badgeAr} (${compactDateAr})` : compactDateAr,
      compactDateEn,
      compactDateAr,
    });
  }
  return list;
}

export function buildDateOptionFromIso(isoDate: string): UpcomingDateOption | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, day] = isoDate.split('-').map(Number);
  const target = new Date(y, m - 1, day);
  target.setHours(0, 0, 0, 0);
  if (Number.isNaN(target.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const wd = target.getDay();
  const dayEn = WEEKDAYS_EN[wd];
  const dayAr = WEEKDAYS_AR[wd];
  const shortDayEn = WEEKDAYS_SHORT_EN[wd];
  const dayNumber = String(target.getDate());
  const monthIdx = target.getMonth();
  const monthShortEn = MONTHS_EN[monthIdx];
  const monthShortAr = MONTHS_AR[monthIdx];
  const isToday = diffDays === 0;
  const isTomorrow = diffDays === 1;
  const badgeEn = isToday ? 'Today' : isTomorrow ? 'Tomorrow' : undefined;
  const badgeAr = isToday ? 'اليوم' : isTomorrow ? 'غداً' : undefined;
  const compactDateEn = `${shortDayEn}, ${monthShortEn} ${dayNumber}`;
  const compactDateAr = `${dayAr} ${dayNumber} ${monthShortAr}`;

  return {
    isoDate,
    dayEn,
    dayAr,
    shortDayEn,
    shortDayAr: dayAr,
    dayNumber,
    monthShortEn,
    monthShortAr,
    isToday,
    isTomorrow,
    badgeEn,
    badgeAr,
    displayLabelEn: badgeEn ? `${badgeEn} (${compactDateEn})` : compactDateEn,
    displayLabelAr: badgeAr ? `${badgeAr} (${compactDateAr})` : compactDateAr,
    compactDateEn,
    compactDateAr,
  };
}

export function parseTimeToMinutes(timeStr: string, isEnd = false): number | null {
  if (!timeStr) return null;
  const cleaned = timeStr.trim();
  if (cleaned === '24:00' || cleaned === '24:00:00') return 1440;
  const m = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? '0');
  const ampm = m[3]?.toUpperCase();
  if (Number.isNaN(h) || Number.isNaN(min)) return null;
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  let total = h * 60 + min;
  if (isEnd && total === 0) {
    total = 1440;
  }
  return total;
}

export function parseSlotRangeMinutes(
  timeRange: string,
  fallbackDurationMinutes = 120
): { start: number; end: number } | null {
  if (!timeRange) return null;
  const lower = timeRange.toLowerCase();
  if (lower.includes('morning')) return { start: 8 * 60, end: 16 * 60 };
  if (lower.includes('afternoon') || lower.includes('evening')) return { start: 16 * 60, end: 24 * 60 };
  if (lower.includes('night')) return { start: 0, end: 8 * 60 };
  const dur = normalizeSessionDurationMinutes(fallbackDurationMinutes, 120);
  const parts = timeRange.split(/[-–]/).map((p) => p.trim());
  if (parts.length < 2) {
    const single = parseTimeToMinutes(parts[0], false);
    if (single === null) return null;
    return { start: single, end: single + dur };
  }
  const start = parseTimeToMinutes(parts[0], false);
  let end = parseTimeToMinutes(parts[1], true);
  if (start === null || end === null) return null;
  if (end <= start && end === 0) end = 1440;
  if (end <= start) end += 1440;
  return { start, end };
}

export function doesTimeRangeOverlapShift(
  startMinRaw: number,
  endMinRaw: number,
  shiftId: ShiftId
): boolean {
  const shift = SHIFT_MAP[shiftId];
  const start = startMinRaw;
  let end = endMinRaw;
  if (end <= start) {
    if (end === 0) {
      end = 1440;
    } else {
      end += 1440;
    }
  }

  const slotDuration = Math.max(15, end - start);
  const minOverlap = Math.min(60, slotDuration);

  const checkSegment = (segStart: number, segEnd: number) => {
    const overlap = Math.min(segEnd, shift.endMin) - Math.max(segStart, shift.startMin);
    return overlap >= minOverlap;
  };

  if (end > 1440) {
    // Wraps across midnight: check [start, 1440] and [0, end - 1440]
    return checkSegment(start, 1440) || checkSegment(0, end - 1440);
  }
  return checkSegment(start, end);
}

export function inferShiftsFromTimeRange(startTime: string, endTime: string): ShiftId[] {
  const s = parseTimeToMinutes(startTime, false);
  const e = parseTimeToMinutes(endTime, true);
  if (s === null || e === null) return [];
  const matched: ShiftId[] = [];
  for (const def of SHIFT_DEFINITIONS) {
    if (doesTimeRangeOverlapShift(s, e, def.id)) {
      matched.push(def.id);
    }
  }
  return matched;
}

export function inferShiftsFromWorkingHour(wh: CenterDriverWorkingHour): ShiftId[] {
  if (!wh || !wh.enabled) return [];
  if (Array.isArray(wh.shifts) && wh.shifts.length > 0) {
    return wh.shifts.filter((s): s is ShiftId => s === 'morning' || s === 'evening' || s === 'night');
  }
  return inferShiftsFromTimeRange(wh.startTime, wh.endTime);
}

export function normalizeSlotMatchesDate(
  slot: InstructorAvailableSlot,
  targetDate?: UpcomingDateOption
): boolean {
  if (!targetDate) return true;
  const dayEn = String(slot.dayEn || '').toLowerCase();
  const dateStr = String(slot.dateString || '').toLowerCase();
  if (dateStr === targetDate.isoDate.toLowerCase()) return true;
  if (targetDate.isTomorrow && dateStr === 'tomorrow') return true;
  if (targetDate.isToday && dateStr === 'today') return true;
  if (dayEn && dayEn === targetDate.dayEn.toLowerCase()) return true;
  if (dateStr.includes(targetDate.dayEn.toLowerCase())) return true;
  if (dateStr.includes(`${targetDate.monthShortEn.toLowerCase()} ${targetDate.dayNumber}`)) return true;
  return false;
}

export function getDriverAvailableShiftsForDay(
  instructor: Pick<Instructor, 'id' | 'availableSlots' | 'workingHours'>,
  targetDate?: UpcomingDateOption,
  bookedSlotKeys?: Set<string>
): ShiftId[] {
  const workingHours = instructor.workingHours || [];
  const slots = instructor.availableSlots || [];
  const found = new Set<ShiftId>();

  // 1. Evaluate structured weekly workingHours (with explicit 3-shift selections or start/end time ranges)
  for (const wh of workingHours) {
    if (!wh.enabled) continue;
    const dayMatch =
      !targetDate ||
      String(wh.day || '').trim().toLowerCase().slice(0, 3) ===
        targetDate.dayEn.toLowerCase().slice(0, 3);
    if (!dayMatch) continue;
    const whShifts = inferShiftsFromWorkingHour(wh);
    for (const s of whShifts) found.add(s);
  }

  // 2. Evaluate explicit unbooked open slots
  for (const sl of slots) {
    if (sl.isBooked || sl.isBlocked) continue;
    if (bookedSlotKeys) {
      const k = `${String(sl.dateString || '').toLowerCase()}::${String(sl.timeSlot || '').toLowerCase()}`;
      const kIso = targetDate ? `${targetDate.isoDate.toLowerCase()}::${String(sl.timeSlot || '').toLowerCase()}` : '';
      if (bookedSlotKeys.has(k) || (kIso && bookedSlotKeys.has(kIso))) continue;
    }
    if (targetDate && !normalizeSlotMatchesDate(sl, targetDate)) continue;
    const range = parseSlotRangeMinutes(sl.timeSlot);
    if (!range) continue;
    for (const def of SHIFT_DEFINITIONS) {
      if (doesTimeRangeOverlapShift(range.start, range.end, def.id)) {
        found.add(def.id);
      }
    }
  }

  // Note: preserve display order morning -> evening -> night
  return SHIFT_DEFINITIONS.map((d) => d.id).filter((id) => found.has(id));
}

export function doesInstructorMatchDateAndShift(
  instructor: Pick<Instructor, 'id' | 'availableSlots' | 'workingHours'>,
  selectedDate: UpcomingDateOption | null, // null === Any Date
  selectedShift: ShiftId | 'all',
  bookedSlotKeys?: Set<string>
): boolean {
  const hasAnyScheduleData =
    (instructor.workingHours && instructor.workingHours.length > 0) ||
    (instructor.availableSlots && instructor.availableSlots.length > 0);

  if (selectedDate === null && selectedShift === 'all') {
    if (!hasAnyScheduleData) return true;
    return getDriverAvailableShiftsForDay(instructor, undefined, bookedSlotKeys).length > 0;
  }

  if (!hasAnyScheduleData) {
    // Legacy/incomplete profile with no schedule configured at all: default to morning/evening only if day/shift unrestricted; otherwise false so empty profiles don't falsely claim 24/7 availability
    return selectedShift === 'all' && selectedDate === null;
  }

  const shiftsForDay = getDriverAvailableShiftsForDay(
    instructor,
    selectedDate || undefined,
    bookedSlotKeys
  );

  if (selectedShift === 'all') {
    return shiftsForDay.length > 0;
  }
  return shiftsForDay.includes(selectedShift);
}

export function getShiftCountsForDate(
  instructors: Array<Pick<Instructor, 'id' | 'availableSlots' | 'workingHours'>>,
  selectedDate: UpcomingDateOption | null
): Record<ShiftId, number> {
  const counts: Record<ShiftId, number> = {
    morning: 0,
    evening: 0,
    night: 0,
  };
  for (const inst of instructors) {
    const shifts = getDriverAvailableShiftsForDay(inst, selectedDate || undefined);
    for (const s of shifts) {
      counts[s] += 1;
    }
  }
  return counts;
}

export interface AlternateScheduleSuggestion {
  type: 'same_date_other_shift' | 'other_date_same_shift' | 'nearest_open';
  dateOption: UpcomingDateOption;
  shiftId: ShiftId;
  count: number;
}

export function getAlternateAvailability(
  instructors: Array<Pick<Instructor, 'id' | 'availableSlots' | 'workingHours'>>,
  selectedDate: UpcomingDateOption | null,
  selectedShift: ShiftId | 'all',
  upcomingDates: UpcomingDateOption[]
): {
  sameDateOtherShifts: AlternateScheduleSuggestion[];
  otherDatesSameShift: AlternateScheduleSuggestion[];
  nearestOpenOptions: AlternateScheduleSuggestion[];
} {
  const sameDateOtherShifts: AlternateScheduleSuggestion[] = [];
  const otherDatesSameShift: AlternateScheduleSuggestion[] = [];
  const nearestOpenOptions: AlternateScheduleSuggestion[] = [];

  if (instructors.length === 0) {
    return { sameDateOtherShifts, otherDatesSameShift, nearestOpenOptions };
  }

  const targetDate = selectedDate || upcomingDates[1] || upcomingDates[0];

  // 1. Other shifts on the exact chosen date
  if (targetDate) {
    for (const def of SHIFT_DEFINITIONS) {
      if (selectedShift !== 'all' && def.id === selectedShift) continue;
      const count = instructors.filter((inst) =>
        doesInstructorMatchDateAndShift(inst, targetDate, def.id)
      ).length;
      if (count > 0) {
        sameDateOtherShifts.push({
          type: 'same_date_other_shift',
          dateOption: targetDate,
          shiftId: def.id,
          count,
        });
      }
    }
  }

  // 2. Other upcoming days that match the student's chosen shift
  if (selectedShift !== 'all') {
    for (const d of upcomingDates) {
      if (selectedDate && d.isoDate === selectedDate.isoDate) continue;
      const count = instructors.filter((inst) =>
        doesInstructorMatchDateAndShift(inst, d, selectedShift)
      ).length;
      if (count > 0) {
        otherDatesSameShift.push({
          type: 'other_date_same_shift',
          dateOption: d,
          shiftId: selectedShift,
          count,
        });
      }
      if (otherDatesSameShift.length >= 4) break;
    }
  }

  // 3. Nearest overall open date+shift combinations if both above are sparse
  if (sameDateOtherShifts.length === 0 && otherDatesSameShift.length === 0) {
    for (const d of upcomingDates.slice(0, 7)) {
      for (const def of SHIFT_DEFINITIONS) {
        const count = instructors.filter((inst) =>
          doesInstructorMatchDateAndShift(inst, d, def.id)
        ).length;
        if (count > 0) {
          nearestOpenOptions.push({
            type: 'nearest_open',
            dateOption: d,
            shiftId: def.id,
            count,
          });
        }
        if (nearestOpenOptions.length >= 4) break;
      }
      if (nearestOpenOptions.length >= 4) break;
    }
  }

  return { sameDateOtherShifts, otherDatesSameShift, nearestOpenOptions };
}

export function buildWorkingHoursFromDayShifts(
  daySelections: Array<{ dayEn: string; dayAr: string; enabled: boolean; shifts: ShiftId[] }>
): CenterDriverWorkingHour[] {
  return daySelections.map((d) => {
    const activeShifts = d.enabled ? d.shifts : [];
    let startTime = '08:00';
    let endTime = '16:00';
    if (activeShifts.includes('morning') && activeShifts.includes('evening') && activeShifts.includes('night')) {
      startTime = '00:00';
      endTime = '24:00';
    } else if (activeShifts.includes('morning') && activeShifts.includes('evening')) {
      startTime = '08:00';
      endTime = '24:00';
    } else if (activeShifts.includes('night') && activeShifts.includes('morning')) {
      startTime = '00:00';
      endTime = '16:00';
    } else if (activeShifts.includes('evening') && activeShifts.includes('night')) {
      startTime = '16:00';
      endTime = '08:00';
    } else if (activeShifts.length === 1) {
      const def = SHIFT_MAP[activeShifts[0]];
      startTime = def.startTime24;
      endTime = def.endTime24;
    }
    return {
      day: d.dayEn,
      dayAr: d.dayAr,
      enabled: d.enabled && activeShifts.length > 0,
      startTime,
      endTime,
      shifts: activeShifts,
    };
  });
}

export function buildAvailableSlotsFromWorkingHours(
  prefixId: string,
  workingHours: CenterDriverWorkingHour[],
  daysAhead = 7,
  durationMinutes = 120
): InstructorAvailableSlot[] {
  const upcoming = getUpcomingDates(daysAhead);
  const generated: InstructorAvailableSlot[] = [];
  const dur = normalizeSessionDurationMinutes(durationMinutes, 120);

  for (const dateOpt of upcoming) {
    const wh = workingHours.find(
      (w) =>
        w.enabled &&
        String(w.day || '').trim().toLowerCase().slice(0, 3) ===
          dateOpt.dayEn.toLowerCase().slice(0, 3)
    );
    if (!wh) continue;
    const shifts = inferShiftsFromWorkingHour(wh);
    for (const shiftId of shifts) {
      const dynamicSlots = generateShiftTimeSlots(shiftId, dur);
      const timeSlot = dynamicSlots[0] || SHIFT_MAP[shiftId].defaultSlots[0];
      generated.push({
        id: `slot-${prefixId}-${dateOpt.isoDate}-${shiftId}`,
        dayEn: dateOpt.dayEn,
        dayAr: dateOpt.dayAr,
        dateString: dateOpt.isTomorrow ? 'Tomorrow' : dateOpt.compactDateEn,
        timeSlot,
        isBooked: false,
      });
    }
  }
  return generated;
}

export const DEFAULT_WORKING_HOURS_3_SHIFTS: CenterDriverWorkingHour[] = buildWorkingHoursFromDayShifts([
  { dayEn: 'Saturday', dayAr: 'السبت', enabled: true, shifts: ['morning', 'evening'] },
  { dayEn: 'Sunday', dayAr: 'الأحد', enabled: true, shifts: ['morning', 'evening'] },
  { dayEn: 'Monday', dayAr: 'الإثنين', enabled: true, shifts: ['morning', 'evening'] },
  { dayEn: 'Tuesday', dayAr: 'الثلاثاء', enabled: true, shifts: ['morning', 'evening'] },
  { dayEn: 'Wednesday', dayAr: 'الأربعاء', enabled: true, shifts: ['morning', 'evening'] },
  { dayEn: 'Thursday', dayAr: 'الخميس', enabled: true, shifts: ['morning', 'evening'] },
  { dayEn: 'Friday', dayAr: 'الجمعة', enabled: false, shifts: [] },
]);

const WEEKDAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function isTimeSlotWithinWorkingHours(
  workingHours: CenterDriverWorkingHour[] | undefined,
  isoDateOrDateStr: string,
  timeSlot: string
): boolean {
  if (!workingHours || workingHours.length === 0) return true;

  // Determine weekday name from YYYY-MM-DD or generic date string
  let weekdayEn = '';
  const isoMatch = String(isoDateOrDateStr || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    if (!Number.isNaN(d.getTime())) {
      weekdayEn = WEEKDAY_NAMES_EN[d.getDay()];
    }
  } else {
    const parsed = Date.parse(String(isoDateOrDateStr || ''));
    if (!Number.isNaN(parsed)) {
      weekdayEn = WEEKDAY_NAMES_EN[new Date(parsed).getDay()];
    } else {
      const lower = String(isoDateOrDateStr || '').toLowerCase();
      const found = WEEKDAY_NAMES_EN.find((w) => lower.includes(w.toLowerCase()));
      if (found) weekdayEn = found;
    }
  }

  if (!weekdayEn) return true;

  const dayEntry = workingHours.find(
    (w) =>
      String(w.day || '').trim().toLowerCase().slice(0, 3) ===
      weekdayEn.toLowerCase().slice(0, 3)
  );
  if (!dayEntry || !dayEntry.enabled) return false;

  const range = parseSlotRangeMinutes(timeSlot);
  if (!range) return true;

  const activeShifts = inferShiftsFromWorkingHour(dayEntry);
  if (activeShifts.length === 0) return false;

  return activeShifts.some((shiftId) => doesTimeRangeOverlapShift(range.start, range.end, shiftId));
}

