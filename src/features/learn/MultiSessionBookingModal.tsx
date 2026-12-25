import React, { useState, useMemo } from 'react';
import { useApp } from '@core/store/AppContext';
import {
  PackageBookingStrategy,
  ConflictCheckResult,
} from '@core/types';
import {
  validateAtomicMultiBookingSlots,
  hasSameDaySessionConflict,
  normalizeSessionDayKey,
} from '@core/booking/bookingEngine';
import { getUpcomingDates } from '@core/booking/shiftSchedule';
import {
  normalizeSessionDurationMinutes,
  formatSessionDurationLabel,
  generateAllDailyTimeSlots,
} from '@core/booking/sessionDuration';
import {
  X,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Check,
} from 'lucide-react';

interface Props {
  onClose: () => void;
  defaultStrategy?: PackageBookingStrategy;
}

const UPCOMING_DATE_OPTIONS = getUpcomingDates(20).slice(1);
const AVAILABLE_DAYS = UPCOMING_DATE_OPTIONS.map((d) => ({
  date: d.isoDate,
  dateEn: d.displayLabelEn,
  dateAr: d.displayLabelAr,
}));

const TIME_WINDOWS = [
  '09:00 AM - 11:00 AM',
  '11:30 AM - 01:30 PM',
  '02:00 PM - 04:00 PM',
  '04:30 PM - 06:30 PM',
  '07:00 PM - 09:00 PM',
];

const CAIRO_ZONES = [
  { id: 'New Cairo & 5th Settlement', labelAr: 'التجمع الخامس والقاهرة الجديدة' },
  { id: 'Nasr City & Heliopolis', labelAr: 'مدينة نصر ومصر الجديدة' },
  { id: 'Maadi & Degla', labelAr: 'المعادي ودجلة والقطامية' },
  { id: 'Sheikh Zayed & 6th of October', labelAr: 'الشيخ زايد و٦ أكتوبر' },
];

export const MultiSessionBookingModal: React.FC<Props> = ({ onClose, defaultStrategy }) => {
  const {
    language,
    packagePass,
    instructors,
    executeAtomicMultiBooking,
    studentProfile,
    setShowBookingSuccessToast,
  } = useApp();
  const isRtl = language === 'ar';

  const [strategy, setStrategy] = useState<PackageBookingStrategy>(
    defaultStrategy || packagePass?.bookingStrategy || 'rolling_session'
  );

  // Find coach details & configured duration
  const coach = instructors.find((i) => i.id === packagePass?.instructorId) || instructors[0];
  const durationMinutes = normalizeSessionDurationMinutes(
    packagePass?.sessionDurationMinutes ?? coach?.sessionDurationMinutes,
    120
  );
  const timeWindows = useMemo(() => {
    const generated = generateAllDailyTimeSlots(durationMinutes, false);
    return generated.length > 0 ? generated : TIME_WINDOWS;
  }, [durationMinutes]);

  // Initialize draft slots for pending / open sessions on distinct upcoming days
  const initialSlots = useMemo(() => {
    if (!packagePass) return [];
    const occupiedKeys = new Set(
      packagePass.sessions
        .filter((s) => s.status !== 'cancelled' && s.status !== 'pending_booking' && s.scheduledDate)
        .map((s) => normalizeSessionDayKey(s.scheduledDate))
        .filter(Boolean)
    );
    const availableDays = AVAILABLE_DAYS.filter((d) => !occupiedKeys.has(normalizeSessionDayKey(d.date)));
    const sourceDays = availableDays.length > 0 ? availableDays : AVAILABLE_DAYS;

    return packagePass.sessions
      .filter((s) => s.status === 'pending_booking' || s.status === 'requested')
      .map((s, index) => ({
        sessionNumber: s.sessionNumber,
        date: sourceDays[index % sourceDays.length].date,
        time: timeWindows[index % timeWindows.length],
        pickupLocation: studentProfile.area || 'New Cairo & 5th Settlement',
        targetFocus: s.targetFocus,
        targetFocusAr: s.targetFocusAr,
      }));
  }, [packagePass, studentProfile.area, timeWindows]);

  const [draftSlots, setDraftSlots] = useState(initialSlots);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Run conflict detection on draft slots including same-day checks across packagePass.sessions
  const conflictReport = useMemo(() => {
    const conflicts: Record<number, ConflictCheckResult> = {};
    if (!coach?.id) return conflicts;
    const validation = validateAtomicMultiBookingSlots({
      instructorId: coach.id,
      slots: draftSlots,
      existingSessions: [],
      passSessions: packagePass?.sessions || [],
    });
    for (const c of validation.conflicts) {
      conflicts[c.sessionNumber] = c.conflict;
    }
    return conflicts;
  }, [draftSlots, coach?.id, packagePass?.sessions]);

  const totalConflictsCount = Object.keys(conflictReport).length;

  const handleUpdateSlot = (
    sessionNumber: number,
    field: 'date' | 'time' | 'pickupLocation',
    value: string
  ) => {
    setDraftSlots((prev) =>
      prev.map((s) => (s.sessionNumber === sessionNumber ? { ...s, [field]: value } : s))
    );
  };

  const handleAutoFixConflict = (sessionNumber: number) => {
    const conflict = conflictReport[sessionNumber];
    const usedByOthers = new Set([
      ...(packagePass?.sessions || [])
        .filter((s) => s.status !== 'cancelled' && s.status !== 'pending_booking' && s.scheduledDate)
        .map((s) => normalizeSessionDayKey(s.scheduledDate)),
      ...draftSlots
        .filter((s) => s.sessionNumber !== sessionNumber)
        .map((s) => normalizeSessionDayKey(s.date)),
    ]);

    const freeDay = AVAILABLE_DAYS.find((d) => !usedByOthers.has(normalizeSessionDayKey(d.date)));
    const alt = conflict?.suggestedAlternativeSlots?.[0];
    setDraftSlots((prev) =>
      prev.map((s) => {
        if (s.sessionNumber !== sessionNumber) return s;
        if (conflict?.conflictType === 'SAME_DAY_LIMIT' || !alt) {
          return freeDay ? { ...s, date: freeDay.date } : s;
        }
        return {
          ...s,
          date:
            alt.date === 'Next Day' || hasSameDaySessionConflict(alt.date, packagePass?.sessions || [], sessionNumber).hasSameDay
              ? (freeDay?.date || s.date)
              : alt.date,
          time: alt.time || s.time,
        };
      })
    );
  };

  const handleConfirmAtomicBooking = async () => {
    if (!packagePass) return;
    setIsSubmitting(true);

    try {
      const response = await executeAtomicMultiBooking({
        packagePassId: packagePass.id,
        instructorId: packagePass.instructorId,
        studentId: studentProfile.id || '',
        strategy,
        slots: draftSlots,
      });

      if (response.success) {
        setShowBookingSuccessToast(
          isRtl
            ? `تم تثبيت وحجز ${draftSlots.length} حصص بنجاح في دفتر حماية الدفع بدون أي تعارض!`
            : `Atomic booking confirmed for ${draftSlots.length} sessions with zero conflicts!`
        );
        onClose();
      } else {
        setShowBookingSuccessToast(
          isRtl
            ? `فشل الحجز الذري: ${response.messageAr}`
            : `Booking blocked: ${response.messageEn}`
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0A1230]/60 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-xl bg-white border border-[#E4E7EF] rounded-3xl p-5 shadow-2xl text-[#0A1230] flex flex-col max-h-[92vh] overflow-hidden dm-animate-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E4E7EF] shrink-0">
          <div>
            <h3 className="text-base font-black text-[#0A1230] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0044FC] shrink-0" />
              <span>{isRtl ? 'محرك جدولة حصص الباقة والتحقق من التعارض' : 'Multi-Session Booking & Conflict Shield'}</span>
            </h3>
            <p className="text-xs text-[#5F6582] mt-0.5">
              {isRtl
                ? `المدرب: كابتن ${packagePass?.instructorNameAr} · فحص فوري لحركة المرور وساعات الراحة`
                : `Coach: ${packagePass?.instructorName} · Instant transit buffer & safety validation`}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="w-9 h-9 rounded-full bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] hover:bg-[#E4E7EF] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Strategy Switcher */}
        <div className="p-3 my-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] shrink-0 space-y-2">
          <span className="text-xs font-bold text-[#3D4466] block">
            {isRtl ? 'اختر آلية حجز المواعيد:' : 'Select Booking Strategy:'}
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setStrategy('rolling_session')}
              className={`p-3 rounded-xl border text-start transition-all cursor-pointer ${
                strategy === 'rolling_session'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230] font-bold ring-1 ring-[#0044FC]/20 shadow-xs'
                  : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold block">
                  {isRtl ? 'حصة بحصة (مرن)' : 'Rolling Flexible'}
                </span>
                {strategy === 'rolling_session' && <Check className="w-4 h-4 text-[#0044FC] shrink-0" />}
              </div>
              <span className="text-[11px] text-[#5F6582] font-normal block mt-0.5">
                {isRtl ? 'حجز الحصة التالية بعد إتمام الحالية' : 'Book next session after current finishes'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStrategy('lock_all_sessions')}
              className={`p-3 rounded-xl border text-start transition-all cursor-pointer ${
                strategy === 'lock_all_sessions'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230] font-bold ring-1 ring-[#0044FC]/20 shadow-xs'
                  : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold block">
                  {isRtl ? 'تثبيت كافة الحصص مقدماً' : 'Lock All Sessions'}
                </span>
                {strategy === 'lock_all_sessions' && <Check className="w-4 h-4 text-[#0044FC] shrink-0" />}
              </div>
              <span className="text-[11px] text-[#5F6582] font-normal block mt-0.5">
                {isRtl ? 'حجز ذري لجميع المواعيد المتبقية' : 'Atomic lock of all package slots'}
              </span>
            </button>
          </div>
        </div>

        {/* Conflict Status Alert Header */}
        <div
          className={`p-3 rounded-2xl border flex items-center justify-between text-xs shrink-0 mb-2.5 ${
            totalConflictsCount === 0
              ? 'bg-[#E6F6EE] border-[#0B8A4E]/20 text-[#0B8A4E]'
              : 'bg-[#FDECEA] border-[#B42318]/20 text-[#B42318]'
          }`}
        >
          <div className="flex items-center gap-2">
            {totalConflictsCount === 0 ? (
              <CheckCircle2 className="w-4 h-4 text-[#0B8A4E] shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#B42318] shrink-0" />
            )}
            <span className="font-semibold">
              {totalConflictsCount === 0
                ? (isRtl ? 'كافة المواعيد خالية من أي تعارض ومؤهلة للحجز الذري' : 'All slots conflict-free and ready for atomic booking')
                : (isRtl ? `تم رصد تعارض في ${totalConflictsCount} مواعيد (يرجى تعديلها)` : `${totalConflictsCount} slot conflict(s) detected. Adjust before booking.`)}
            </span>
          </div>

          <span className="font-mono tabular-nums text-[11px] font-bold shrink-0">
            {draftSlots.length - totalConflictsCount}/{draftSlots.length} {isRtl ? 'سليم' : 'Valid'}
          </span>
        </div>

        {/* Draft Sessions Slots List */}
        <div className="flex-1 overflow-y-auto space-y-3 py-1 pe-1">
          {draftSlots.map((slot) => {
            const conflict = conflictReport[slot.sessionNumber];
            const hasConflict = Boolean(conflict?.hasConflict);

            return (
              <div
                key={slot.sessionNumber}
                className={`p-3.5 rounded-2xl border transition-all ${
                  hasConflict
                    ? 'bg-[#FDECEA]/60 border-[#B42318]/30 shadow-xs'
                    : 'bg-[#F6F7FA] border-[#E4E7EF]'
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-[#E4E7EF]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono tabular-nums font-bold px-2 py-0.5 rounded-md bg-[#EBF0FF] text-[#0044FC]">
                      #{slot.sessionNumber}
                    </span>
                    <span className="text-xs font-bold text-[#0A1230]">
                      {isRtl ? slot.targetFocusAr : slot.targetFocus}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-bold ${
                      hasConflict ? 'text-[#B42318]' : 'text-[#0B8A4E]'
                    }`}
                  >
                    {hasConflict ? (isRtl ? 'يوجد تعارض' : 'Conflict') : (isRtl ? 'متاح ومؤكد' : 'Available')}
                  </span>
                </div>

                {/* Conflict Explanation & Auto-Fix */}
                {hasConflict && conflict && (
                  <div className="my-2.5 p-2.5 rounded-xl bg-white border border-[#B42318]/20 text-[#B42318] text-xs flex items-start justify-between gap-2">
                    <p className="text-[11px] leading-relaxed">
                      {isRtl ? conflict.messageAr : conflict.messageEn}
                    </p>
                    {conflict.suggestedAlternativeSlots?.[0] && (
                      <button
                        onClick={() => handleAutoFixConflict(slot.sessionNumber)}
                        className="px-2.5 py-1 rounded-lg bg-[#B42318] hover:bg-[#911B12] text-white font-bold text-[10px] shrink-0 dm-press transition-transform cursor-pointer"
                      >
                        {isRtl ? 'تصحيح تلقائي' : 'Auto-Fix'}
                      </button>
                    )}
                  </div>
                )}

                {/* Form Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5F6582] mb-1">
                      {isRtl ? 'اليوم والتاريخ:' : 'Date:'}
                    </label>
                    <select
                      value={slot.date}
                      onChange={(e) => handleUpdateSlot(slot.sessionNumber, 'date', e.target.value)}
                      className="w-full p-2 rounded-xl bg-white border border-[#E4E7EF] text-[#0A1230] text-xs focus:outline-none focus:border-[#0044FC]"
                    >
                      {AVAILABLE_DAYS.map((d) => (
                        <option key={d.date} value={d.date}>
                          {isRtl ? d.dateAr : d.dateEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#5F6582] mb-1">
                      {isRtl
                        ? `الموعد (${formatSessionDurationLabel(durationMinutes, true, true)}):`
                        : `Time Window (${formatSessionDurationLabel(durationMinutes, false, true)}):`}
                    </label>
                    <select
                      value={slot.time}
                      onChange={(e) => handleUpdateSlot(slot.sessionNumber, 'time', e.target.value)}
                      className="w-full p-2 rounded-xl bg-white border border-[#E4E7EF] text-[#0A1230] text-xs font-mono tabular-nums focus:outline-none focus:border-[#0044FC]"
                    >
                      {timeWindows.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#5F6582] mb-1">
                      {isRtl ? 'منطقة التدريب والالتقاء:' : 'Pickup Zone:'}
                    </label>
                    <select
                      value={slot.pickupLocation}
                      onChange={(e) =>
                        handleUpdateSlot(slot.sessionNumber, 'pickupLocation', e.target.value)
                      }
                      className="w-full p-2 rounded-xl bg-white border border-[#E4E7EF] text-[#0A1230] text-xs focus:outline-none focus:border-[#0044FC]"
                    >
                      {CAIRO_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {isRtl ? z.labelAr : z.id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="pt-3.5 border-t border-[#E4E7EF] shrink-0 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-bold transition-colors cursor-pointer"
          >
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>

          <button
            onClick={handleConfirmAtomicBooking}
            disabled={totalConflictsCount > 0 || isSubmitting}
            className={`min-h-[44px] flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all ${
              totalConflictsCount > 0 || isSubmitting
                ? 'bg-[#E4E7EF] text-[#5F6582] cursor-not-allowed'
                : 'bg-[#0044FC] hover:bg-[#0030B8] text-white dm-press cursor-pointer'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {isSubmitting
                ? (isRtl ? 'جارٍ تأكيد الحجز...' : 'Confirming your lessons...')
                : isRtl
                ? `تأكيد الحجز الذري (${draftSlots.length} حصص)`
                : `Commit Atomic Booking (${draftSlots.length} Sessions)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
