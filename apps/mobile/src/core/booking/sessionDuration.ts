import type { ShiftId } from '../types';
import { translate } from '../../helpers/translate';

export const SESSION_DURATION_PRESETS = [30, 45, 60, 90, 120] as const;

export function normalizeSessionDurationMinutes(
  value: unknown,
  fallback = 120
): number {
  const safeFallback =
    Number.isFinite(Number(fallback)) && Number(fallback) >= 15 && Number(fallback) <= 240
      ? Math.round(Number(fallback))
      : 120;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return safeFallback;
  }
  return Math.min(240, Math.max(15, Math.round(parsed)));
}

export function resolveSessionDurationMinutes(
  primary?: { sessionDurationMinutes?: number | null; durationMinutes?: number | null } | null,
  center?: { sessionDurationMinutes?: number | null } | null,
  fallback = 120
): number {
  const primaryVal = Number(primary?.sessionDurationMinutes ?? primary?.durationMinutes);
  if (Number.isFinite(primaryVal) && primaryVal >= 15 && primaryVal <= 240) {
    return Math.round(primaryVal);
  }
  const centerVal = Number(center?.sessionDurationMinutes);
  if (Number.isFinite(centerVal) && centerVal >= 15 && centerVal <= 240) {
    return Math.round(centerVal);
  }
  return normalizeSessionDurationMinutes(fallback, 120);
}

export function calculatePackageSessionsCount(
  totalHours: number,
  durationMinutes: number
): number {
  const dur = normalizeSessionDurationMinutes(durationMinutes, 120);
  const safeHours = Number.isFinite(Number(totalHours)) && Number(totalHours) > 0 ? Number(totalHours) : 2;
  const totalMinutes = Math.max(15, safeHours * 60);
  return Math.max(1, Math.round(totalMinutes / dur));
}

export function sessionDurationToHours(durationMinutes: number): number {
  const dur = normalizeSessionDurationMinutes(durationMinutes, 120);
  return Number((dur / 60).toFixed(2));
}

export function formatSessionDurationLabel(
  durationMinutes: number,
  isRtl: boolean,
  compact = false
): string {
  const dur = normalizeSessionDurationMinutes(durationMinutes, 120);
  if (dur === 30) {
    return translate('common.ui_30_min');
  }
  if (dur === 45) {
    return translate('common.ui_45_min');
  }
  if (dur === 60) {
    if (compact) return translate('common.ui_1_hr');
    return translate('common.ui_1_hour_60m');
  }
  if (dur === 90) {
    if (compact) return translate('common.ui_1_5_hrs');
    return translate('common.ui_1_5_hours_90m');
  }
  if (dur === 120) {
    if (compact) return translate('common.ui_2_hrs');
    return translate('common.ui_2_hours_120m');
  }
  if (dur % 60 === 0) {
    const hrs = dur / 60;
    return translate('common.ui_value0_hours', { value0: String(hrs) });
  }
  return translate('common.ui_value0_min_2', { value0: String(dur) });
}

export function formatMinutesTo12h(totalMins: number): string {
  const wrapped = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function generateShiftTimeSlots(
  shiftId: ShiftId,
  durationMinutes: number
): string[] {
  const dur = normalizeSessionDurationMinutes(durationMinutes, 120);

  if (dur === 120) {
    if (shiftId === 'morning') {
      return ['08:30 AM - 10:30 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM'];
    }
    if (shiftId === 'evening') {
      return ['04:30 PM - 06:30 PM', '07:00 PM - 09:00 PM', '09:30 PM - 11:30 PM'];
    }
    return ['12:30 AM - 02:30 AM', '03:00 AM - 05:00 AM', '05:30 AM - 07:30 AM'];
  }

  const bounds =
    shiftId === 'morning'
      ? { start: 8 * 60 + 30, end: 16 * 60 }
      : shiftId === 'evening'
      ? { start: 16 * 60 + 30, end: 24 * 60 }
      : { start: 30, end: 8 * 60 };

  const bufferMins = dur >= 90 ? 30 : 15;
  const step = dur + bufferMins;
  const slots: string[] = [];

  for (let cursor = bounds.start; cursor + dur <= bounds.end && slots.length < 8; cursor += step) {
    slots.push(`${formatMinutesTo12h(cursor)} - ${formatMinutesTo12h(cursor + dur)}`);
  }

  if (slots.length === 0) {
    slots.push(
      `${formatMinutesTo12h(bounds.start)} - ${formatMinutesTo12h(bounds.start + dur)}`
    );
  }

  return slots;
}

export function generateAllDailyTimeSlots(
  durationMinutes: number,
  includeNight = false
): string[] {
  const morning = generateShiftTimeSlots('morning', durationMinutes);
  const evening = generateShiftTimeSlots('evening', durationMinutes);
  if (!includeNight) {
    return [...morning, ...evening];
  }
  return [...morning, ...evening, ...generateShiftTimeSlots('night', durationMinutes)];
}
