import { normalizeSessionDayKey } from './bookingEngine.ts';

export const FREE_CHANGE_CUTOFF_HOURS = 6;
export const LATE_CANCEL_CUTOFF_HOURS = 2;
export const LATE_CANCEL_REFUND_PERCENT = 50;

export type LessonPolicyTier = 'free' | 'late_fee' | 'locked';

export interface LessonChangePolicyResult {
  hoursUntilStart: number | null;
  minutesUntilStart: number | null;
  countdownEn: string;
  countdownAr: string;
  perLessonEgp: number;
  isPendingConfirmation: boolean;

  canCancel: boolean;
  cancelTier: LessonPolicyTier;
  cancelRefundPercent: 100 | 50 | 0;
  cancelCreditRestored: boolean;
  cancelWalletRefundEgp: number;
  coachCompensationEgp: number;
  cancelTitleEn: string;
  cancelTitleAr: string;
  cancelDescEn: string;
  cancelDescAr: string;

  canReschedule: boolean;
  rescheduleTier: 'free' | 'locked';
  rescheduleTitleEn: string;
  rescheduleTitleAr: string;
  rescheduleDescEn: string;
  rescheduleDescAr: string;
}

function toAsciiDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function parseTimeSlotStartMinutes(timeSlot?: string | null): number | null {
  const raw = toAsciiDigits(String(timeSlot || '').trim());
  if (!raw) return null;

  const firstPart = raw.split('-')[0]?.trim() || raw;
  const amPmMatch = firstPart.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM|ص|م)/i);
  if (amPmMatch) {
    let hour = parseInt(amPmMatch[1], 10);
    const minute = amPmMatch[2] ? parseInt(amPmMatch[2], 10) : 0;
    const token = amPmMatch[3].toUpperCase();
    const isPm = token === 'PM' || amPmMatch[3] === 'م';
    const isAm = token === 'AM' || amPmMatch[3] === 'ص';
    if (isPm && hour < 12) hour += 12;
    if (isAm && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return hour * 60 + minute;
    }
  }

  const match24 = firstPart.match(/(\d{1,2}):(\d{2})/);
  if (match24) {
    const hour = parseInt(match24[1], 10);
    const minute = parseInt(match24[2], 10);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return hour * 60 + minute;
    }
  }

  return null;
}

export function parseSessionStartDateTime(
  dateStr?: string | null,
  timeSlot?: string | null
): Date | null {
  const dayKey = normalizeSessionDayKey(dateStr);
  const isoMatch = dayKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!isoMatch) return null;

  const year = parseInt(isoMatch[1], 10);
  const month = parseInt(isoMatch[2], 10);
  const day = parseInt(isoMatch[3], 10);
  const startMinutes = parseTimeSlotStartMinutes(timeSlot) ?? 9 * 60;
  const hours = Math.floor(startMinutes / 60);
  const mins = startMinutes % 60;

  const d = new Date(year, month - 1, day, hours, mins, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function computePerLessonValueEgp(
  totalPaidEgp?: number | null,
  totalSessions?: number | null,
  fallbackEgp = 580
): number {
  const paid = Number(totalPaidEgp || 0);
  const count = Number(totalSessions || 0);
  if (paid > 0 && count > 0) {
    return Math.round(paid / count);
  }
  return Math.max(100, Math.round(fallbackEgp));
}

function formatCountdownLabels(minutesUntilStart: number | null): {
  countdownEn: string;
  countdownAr: string;
} {
  if (minutesUntilStart === null) {
    return {
      countdownEn: 'Scheduled slot',
      countdownAr: 'موعد مجدول',
    };
  }
  if (minutesUntilStart <= 0) {
    return {
      countdownEn: 'Lesson start passed',
      countdownAr: 'انتهى وقت بدء الحصة',
    };
  }
  if (minutesUntilStart >= 24 * 60) {
    const days = Math.floor(minutesUntilStart / (24 * 60));
    const remHours = Math.floor((minutesUntilStart % (24 * 60)) / 60);
    return {
      countdownEn: remHours > 0 ? `${days}d ${remHours}h left` : `${days}d left`,
      countdownAr: remHours > 0 ? `متبقي ${days} يوم و${remHours} ساعة` : `متبقي ${days} يوم`,
    };
  }
  const hrs = Math.floor(minutesUntilStart / 60);
  const mins = minutesUntilStart % 60;
  if (hrs === 0) {
    return {
      countdownEn: `${mins}m left`,
      countdownAr: `متبقي ${mins} دقيقة`,
    };
  }
  if (mins === 0) {
    return {
      countdownEn: `${hrs}h left`,
      countdownAr: `متبقي ${hrs} ساعة`,
    };
  }
  return {
    countdownEn: `${hrs}h ${mins}m left`,
    countdownAr: `متبقي ${hrs} ساعة و${mins} دقيقة`,
  };
}

export function evaluateLessonChangePolicy(params: {
  date?: string | null;
  timeSlot?: string | null;
  status?: string | null;
  perLessonEgp?: number | null;
  now?: Date;
}): LessonChangePolicyResult {
  const { date, timeSlot, status, now = new Date() } = params;
  const perLessonEgp = Math.max(100, Math.round(Number(params.perLessonEgp || 580)));
  const isPendingConfirmation =
    status === 'requested' || status === 'reschedule_requested' || status === 'pending';

  const startDate = parseSessionStartDateTime(date, timeSlot);
  const msUntilStart = startDate ? startDate.getTime() - now.getTime() : null;
  const minutesUntilStart = msUntilStart !== null ? Math.round(msUntilStart / 60_000) : null;
  const hoursUntilStart = msUntilStart !== null ? msUntilStart / 3_600_000 : null;
  const { countdownEn, countdownAr } = formatCountdownLabels(minutesUntilStart);

  // Pending coach confirmation requests can be updated or cancelled freely unless < 2h away
  if (
    isPendingConfirmation &&
    (hoursUntilStart === null || hoursUntilStart >= LATE_CANCEL_CUTOFF_HOURS)
  ) {
    return {
      hoursUntilStart,
      minutesUntilStart,
      countdownEn,
      countdownAr,
      perLessonEgp,
      isPendingConfirmation,
      canCancel: true,
      cancelTier: 'free',
      cancelRefundPercent: 100,
      cancelCreditRestored: true,
      cancelWalletRefundEgp: 0,
      coachCompensationEgp: 0,
      cancelTitleEn: 'Free Cancellation (Pending Coach Reply)',
      cancelTitleAr: 'إلغاء مجاني (بانتظار موافقة المدرب)',
      cancelDescEn:
        'Since this slot is still awaiting coach confirmation, you can cancel with 100% credit restored to your pass.',
      cancelDescAr:
        'نظراً لأن الموعد لا يزال بانتظار تأكيد المدرب، يمكنك الإلغاء مجاناً مع استرداد كامل الحصة إلى رصيد باقتك.',
      canReschedule: true,
      rescheduleTier: 'free',
      rescheduleTitleEn: 'Free Time Change Available',
      rescheduleTitleAr: 'تعديل الموعد متاح مجاناً',
      rescheduleDescEn:
        'You can switch to another available date or time freely while awaiting confirmation.',
      rescheduleDescAr: 'يمكنك اختيار يوم أو توقيت بديل مجاناً قبل تأكيد المدرب.',
    };
  }

  // Tier 1: Free window (>= 6 hours before lesson start, or unparseable mock date)
  if (hoursUntilStart === null || hoursUntilStart >= FREE_CHANGE_CUTOFF_HOURS) {
    return {
      hoursUntilStart,
      minutesUntilStart,
      countdownEn,
      countdownAr,
      perLessonEgp,
      isPendingConfirmation,
      canCancel: true,
      cancelTier: 'free',
      cancelRefundPercent: 100,
      cancelCreditRestored: true,
      cancelWalletRefundEgp: 0,
      coachCompensationEgp: 0,
      cancelTitleEn: `100% Free Cancellation (${FREE_CHANGE_CUTOFF_HOURS}+ hrs notice)`,
      cancelTitleAr: `إلغاء مجاني ١٠٠٪ (قبل الموعد بـ ${FREE_CHANGE_CUTOFF_HOURS} ساعات فأكثر)`,
      cancelDescEn:
        'Cancelling at least 6 hours before your lesson releases the slot and restores the full lesson credit back to your active pass.',
      cancelDescAr:
        'الإلغاء قبل موعد الحصة بـ ٦ ساعات على الأقل يعيد الحصة كاملة إلى رصيد باقتك دون أي رسوم.',
      canReschedule: true,
      rescheduleTier: 'free',
      rescheduleTitleEn: `Free Reschedule (${FREE_CHANGE_CUTOFF_HOURS}+ hrs notice)`,
      rescheduleTitleAr: `تعديل مجاني للموعد (قبل الحصة بـ ${FREE_CHANGE_CUTOFF_HOURS} ساعات فأكثر)`,
      rescheduleDescEn:
        'Move this lesson to another day or time with zero fees.',
      rescheduleDescAr: 'يمكنك نقل الحصة ليوم أو توقيت آخر مجاناً وبدون أي خصم.',
    };
  }

  // Tier 2: Late notice window (2 to 6 hours before lesson start)
  if (hoursUntilStart >= LATE_CANCEL_CUTOFF_HOURS) {
    const walletRefund = Math.round((perLessonEgp * LATE_CANCEL_REFUND_PERCENT) / 100);
    const coachComp = Math.max(0, perLessonEgp - walletRefund);
    return {
      hoursUntilStart,
      minutesUntilStart,
      countdownEn,
      countdownAr,
      perLessonEgp,
      isPendingConfirmation,
      canCancel: true,
      cancelTier: 'late_fee',
      cancelRefundPercent: 50,
      cancelCreditRestored: false,
      cancelWalletRefundEgp: walletRefund,
      coachCompensationEgp: coachComp,
      cancelTitleEn: `Late Cancellation Window (2–${FREE_CHANGE_CUTOFF_HOURS} hrs before)`,
      cancelTitleAr: `إلغاء متأخر (قبل الحصة بـ ٢ إلى ${FREE_CHANGE_CUTOFF_HOURS} ساعات)`,
      cancelDescEn: `Because less than ${FREE_CHANGE_CUTOFF_HOURS} hours remain (${countdownEn}), cancelling now refunds 50% (${walletRefund.toLocaleString()} EGP) to your Drevo Wallet and compensates the coach 50% (${coachComp.toLocaleString()} EGP) for their reserved shift.`,
      cancelDescAr: `لأن المتبقي أقل من ${FREE_CHANGE_CUTOFF_HOURS} ساعات (${countdownAr})، يتم استرداد ٥٠٪ (${walletRefund.toLocaleString()} ج.م) إلى محفظتك في دريفو، وتُصرف ٥٠٪ (${coachComp.toLocaleString()} ج.م) تعويضاً للمدرب عن حجز الفترة.`,
      canReschedule: false,
      rescheduleTier: 'locked',
      rescheduleTitleEn: `Rescheduling Closes ${FREE_CHANGE_CUTOFF_HOURS} hrs Before Lesson`,
      rescheduleTitleAr: `يغلق تعديل الموعد قبل الحصة بـ ${FREE_CHANGE_CUTOFF_HOURS} ساعات`,
      rescheduleDescEn: `Rescheduling requires at least ${FREE_CHANGE_CUTOFF_HOURS} hours notice (${countdownEn}). You can cancel under the 50% wallet-refund policy or message your coach.`,
      rescheduleDescAr: `تعديل الموعد متاح قبل الحصة بـ ${FREE_CHANGE_CUTOFF_HOURS} ساعات على الأقل (${countdownAr}). يمكنك الإلغاء مع استرداد ٥٠٪ للمحفظة أو التواصل مع المدرب عبر المحادثة.`,
    };
  }

  // Tier 3: Locked window (< 2 hours before start or already started)
  return {
    hoursUntilStart,
    minutesUntilStart,
    countdownEn,
    countdownAr,
    perLessonEgp,
    isPendingConfirmation,
    canCancel: false,
    cancelTier: 'locked',
    cancelRefundPercent: 0,
    cancelCreditRestored: false,
    cancelWalletRefundEgp: 0,
    coachCompensationEgp: perLessonEgp,
    cancelTitleEn:
      hoursUntilStart <= 0
        ? 'Lesson Window Started'
        : `Locked Within ${LATE_CANCEL_CUTOFF_HOURS} Hours of Start`,
    cancelTitleAr:
      hoursUntilStart <= 0
        ? 'بدأ موعد الحصة بالفعل'
        : `الإلغاء مغلق قبل الحصة بأقل من ساعتين`,
    cancelDescEn:
      hoursUntilStart <= 0
        ? 'This lesson has already started or passed. Self-service cancellation is closed.'
        : `Self-service cancellation closes ${LATE_CANCEL_CUTOFF_HOURS} hours before start (${countdownEn}) because your coach is already in transit across Cairo traffic. Message your coach directly in chat.`,
    cancelDescAr:
      hoursUntilStart <= 0
        ? 'بدأ وقت هذه الحصة بالفعل، لذا تم إغلاق الإلغاء الذاتي.'
        : `يُغلق الإلغاء الذاتي قبل الحصة بساعتين (${countdownAr}) لأن المدرب يكون في طريقه إليك بالفعل. يمكنك مراسلة المدرب عبر المحادثة.`,
    canReschedule: false,
    rescheduleTier: 'locked',
    rescheduleTitleEn:
      hoursUntilStart <= 0
        ? 'Lesson Window Started'
        : `Rescheduling Locked (< ${LATE_CANCEL_CUTOFF_HOURS} hrs)`,
    rescheduleTitleAr:
      hoursUntilStart <= 0
        ? 'بدأ موعد الحصة بالفعل'
        : 'تعديل الموعد مغلق (أقل من ساعتين)',
    rescheduleDescEn: `Rescheduling closes ${FREE_CHANGE_CUTOFF_HOURS} hours before start and self-service changes lock within ${LATE_CANCEL_CUTOFF_HOURS} hours. Please contact your coach in chat.`,
    rescheduleDescAr: `يغلق تعديل الموعد قبل الحصة بـ ${FREE_CHANGE_CUTOFF_HOURS} ساعات، وتُغلق التعديلات الذاتية قبل ساعتين من الموعد. يرجى التواصل مع المدرب عبر المحادثة.`,
  };
}
