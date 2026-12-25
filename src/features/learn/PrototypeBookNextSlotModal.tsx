import { closedTimeText, openTimesMessage, useOpenTimes } from '@core/client/useOpenTimes';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import type {
  LessonSession,
  StudentPackagePass,
  StudentPackageSessionCredit,
} from '@core/types';
import { getUpcomingDates, type UpcomingDateOption } from '@core/booking/shiftSchedule';
import { hasSameDaySessionConflict } from '@core/booking/bookingEngine';
import { evaluateLessonChangePolicy } from '@core/booking/cancellationPolicy';
import {
  normalizeSessionDurationMinutes,
  formatSessionDurationLabel,
} from '@core/booking/sessionDuration';

export interface PrototypeBookNextSlotModalProps {
  isOpen: boolean;
  mode?: 'next' | 'reschedule';
  sessionNumber?: number;
  targetPassSession?: StudentPackageSessionCredit | null;
  packagePass: StudentPackagePass | null;
  activeSession?: LessonSession | null;
  coachName?: string;
  isRtl: boolean;
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (params: { date: string; isoDate: string; time: string }) => Promise<void>;
}

export const PrototypeBookNextSlotModal: React.FC<PrototypeBookNextSlotModalProps> = ({
  isOpen,
  mode = 'next',
  sessionNumber,
  targetPassSession,
  packagePass,
  activeSession,
  coachName,
  isRtl,
  submitting,
  errorMessage,
  onClose,
  onSubmit,
}) => {
  const durationMinutes = normalizeSessionDurationMinutes(
    packagePass?.sessionDurationMinutes ?? activeSession?.durationMinutes,
    120
  );

  const days = useMemo(() => getUpcomingDates(7), []);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(1);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);
  const activeDay: UpcomingDateOption = days[selectedDayIdx] || days[1] || days[0];
  const openTimes = useOpenTimes(packagePass?.instructorId || activeSession?.instructorId, activeDay?.isoDate, durationMinutes, isOpen);
  const openTimesNote = openTimesMessage(openTimes, isRtl);

  useEffect(() => {
    if (!isOpen) return;
    // In next slot mode, pick the first day that does NOT have a same-day session conflict
    const firstOpenIdx = days.findIndex(
      (d, idx) =>
        idx > 0 &&
        (mode === 'reschedule' ||
          !hasSameDaySessionConflict(d.isoDate, packagePass?.sessions || []).hasSameDay)
    );
    setSelectedDayIdx(firstOpenIdx >= 0 ? firstOpenIdx : 1);
    setSelectedSlot('');
    setLocalError(null);
  }, [isOpen, days, packagePass?.sessions, mode]);

  const effectiveCoachName =
    coachName ||
    (isRtl
      ? activeSession?.instructorNameAr || packagePass?.instructorNameAr
      : activeSession?.instructorName || packagePass?.instructorName) ||
    (isRtl ? 'المدرب' : 'Coach');

  const targetSessionNum =
    sessionNumber ||
    (mode === 'reschedule'
      ? activeSession?.sessionNumber || 1
      : packagePass?.sessions.find((s) => s.status === 'pending_booking')?.sessionNumber ||
        (packagePass ? packagePass.completedSessions + 1 : 1));

  const isReschedule = mode === 'reschedule';

  const reschedulePolicy = useMemo(() => {
    if (!isReschedule) return null;
    const matchedPassSess =
      targetPassSession ||
      packagePass?.sessions.find((s) => s.sessionNumber === targetSessionNum);
    return evaluateLessonChangePolicy({
      date: matchedPassSess?.scheduledDate || activeSession?.date,
      timeSlot: matchedPassSess?.scheduledTime || activeSession?.timeSlot || activeSession?.time,
      status: matchedPassSess?.status || activeSession?.status || 'confirmed',
    });
  }, [isReschedule, targetPassSession, packagePass?.sessions, targetSessionNum, activeSession]);

  if (!isOpen) return null;

  const isRescheduleBlocked = Boolean(isReschedule && reschedulePolicy && !reschedulePolicy.canReschedule);

  const handleConfirm = async () => {
    if (isRescheduleBlocked && reschedulePolicy) {
      setLocalError(isRtl ? reschedulePolicy.rescheduleDescAr : reschedulePolicy.rescheduleDescEn);
      return;
    }
    const finalSlot =
      selectedSlot ||
      openTimes.times.find((t) => t.open)?.label;
    if (!finalSlot) {
      setLocalError(isRtl ? 'اختر توقيتاً متاحاً أولاً.' : 'Pick an available time slot.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      date: isRtl ? activeDay.displayLabelAr : activeDay.displayLabelEn,
      isoDate: activeDay.isoDate,
      time: finalSlot,
    });
  };

  return (
    <div
      data-testid={isReschedule ? 'prototype-reschedule-slot-modal' : 'prototype-book-next-slot-modal'}
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#F6F7FA] flex flex-col yd-push overflow-hidden text-[#0A1230]"
    >
      {/* Header matching Drevo-Prototype scr.slot */}
      <header className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 bg-[#F6F7FA] shrink-0 max-w-lg mx-auto w-full">
        <button
          type="button"
          onClick={onClose}
          aria-label={isRtl ? 'رجوع' : 'Back'}
          className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F0F2F7] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press shrink-0"
        >
          <ArrowLeft className="w-[22px] h-[22px] rtl:rotate-180" />
        </button>

        <div className="flex-1 min-w-0">
          <h1 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230] truncate">
            {isReschedule
              ? isRtl
                ? `تعديل موعد الحصة #${targetSessionNum}`
                : `Reschedule lesson #${targetSessionNum}`
              : isRtl
              ? `حجز موعد الحصة #${targetSessionNum}`
              : `Book next slot`}
          </h1>
          <p className="text-[13px] leading-[18px] font-medium text-[#5F6582] truncate">
            {isRtl ? `مع ${effectiveCoachName}` : `with ${effectiveCoachName}`}
          </p>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 max-w-lg mx-auto w-full space-y-4">
        <h2 className="text-[17px] leading-[24px] font-bold text-[#0A1230]">
          {isRtl ? 'اليوم' : 'Day'}
        </h2>

        {/* Horizontal 7-Day Square Chip Strip (64x76 rounded-[18px]) */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {days.map((d, idx) => {
            const sameDay = hasSameDaySessionConflict(d.isoDate, packagePass?.sessions || []);
            const on = idx === selectedDayIdx;
            const dateObj = new Date(d.isoDate + 'T12:00:00');
            const dow = dateObj.toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
              weekday: 'short',
            });
            const dayNum = dateObj.getDate();

            return (
              <button
                key={d.isoDate}
                type="button"
                disabled={sameDay.hasSameDay}
                aria-pressed={on}
                onClick={() => {
                  setSelectedDayIdx(idx);
                  setSelectedSlot('');
                  setLocalError(null);
                }}
                className={`flex-none w-16 h-[76px] rounded-[18px] border-2 flex flex-col items-center justify-center gap-0.5 transition-all ${
                  sameDay.hasSameDay
                    ? 'bg-[#EEF0F5] border-[#E4E7EF] text-[#5F6582] opacity-60 cursor-not-allowed'
                    : on
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] shadow-xs cursor-pointer yd-press'
                    : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#0044FC] cursor-pointer yd-press'
                }`}
              >
                <span className="text-[12px] font-semibold">{dow}</span>
                <span className="text-[20px] font-extrabold tabular-nums leading-tight">
                  {dayNum}
                </span>
                {sameDay.hasSameDay && (
                  <span className="text-[9px] font-bold text-[#B42318]">
                    {isRtl ? 'محجوز' : 'Full'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <h2 className="text-[17px] leading-[24px] font-bold text-[#0A1230]">
          {isRtl
            ? `التوقيت (${formatSessionDurationLabel(durationMinutes, true, true)})`
            : `Time (${formatSessionDurationLabel(durationMinutes, false, true)})`}
        </h2>

        {/* 2-Column Slot Grid */}
        {openTimesNote && (
          <button type="button" role="status" disabled={!openTimes.failed} onClick={openTimes.retry} className="text-start text-[13px] text-[#5F6582]">{openTimesNote}</button>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          {openTimes.times.map((slot) => {
            const slotLabel = slot.label;
            const taken = !slot.open;
            const on = selectedSlot === slotLabel;
            return (
              <button
                key={slotLabel}
                type="button"
                disabled={taken}
                aria-pressed={on}
                onClick={() => {
                  setSelectedSlot(slotLabel);
                  setLocalError(null);
                }}
                className={`h-[64px] px-2.5 rounded-[16px] border-2 flex flex-col items-center justify-center transition-all ${
                  taken
                    ? 'bg-[#EEF0F5] border-[#EEF0F5] text-[#5F6582] cursor-not-allowed'
                    : on
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] shadow-xs cursor-pointer yd-press'
                    : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#0044FC] cursor-pointer yd-press'
                }`}
              >
                <span className="text-[13px] font-bold tabular-nums">{slotLabel}</span>
                <span
                  className={`text-[11px] font-semibold mt-0.5 ${
                    taken ? 'text-[#5F6582]' : on ? 'text-[#0044FC]' : 'text-[#0B7A4B]'
                  }`}
                >
                  {taken
                    ? closedTimeText(slot, isRtl)
                    : on
                    ? isRtl
                      ? 'مختار'
                      : 'Selected'
                    : isRtl
                    ? 'متاح'
                    : 'Available'}
                </span>
              </button>
            );
          })}
        </div>

        {(localError || errorMessage) && (
          <p role="alert" className="text-[13px] font-semibold text-[#B42318] bg-[#FDECEA] px-3.5 py-2.5 rounded-[12px]">
            {localError || errorMessage}
          </p>
        )}

        {/* Info Note / Reschedule Cutoff Banner */}
        <div
          className={`flex gap-3 p-4 rounded-[16px] items-start ${
            isRescheduleBlocked
              ? 'bg-[#FFF4DC] border border-[#F5DFA8]'
              : 'bg-[#EBF0FF]'
          }`}
        >
          <Clock
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              isRescheduleBlocked ? 'text-[#B26A00]' : 'text-[#0044FC]'
            }`}
          />
          <p className="text-[14px] leading-[20px] font-medium text-[#0A1230]">
            {isRescheduleBlocked && reschedulePolicy
              ? isRtl
                ? reschedulePolicy.rescheduleDescAr
                : reschedulePolicy.rescheduleDescEn
              : isReschedule
              ? isRtl
                ? 'التعديل مجاني قبل الحصة بـ ٦ ساعات على الأقل. اختر اليوم والموعد البديل وسيقوم المدرب بالتأكيد.'
                : 'Free reschedule at least 6 hrs before lesson. Select a new date and time for coach confirmation.'
              : isRtl
              ? `مدة كل حصة ${formatSessionDurationLabel(durationMinutes, true)}. الأوقات تتبع مواعيد عمل المدرب وبحد أقصى حصة واحدة يومياً.`
              : `Each lesson is ${formatSessionDurationLabel(durationMinutes, false)}. Times follow the coach working shift (max 1 lesson per day).`}
          </p>
        </div>
      </div>

      {/* Sticky Bottom Primary CTA */}
      <div className="flex-none px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full">
        <button
          type="button"
          data-testid="prototype-send-next-slot-btn"
          disabled={submitting || isRescheduleBlocked}
          onClick={handleConfirm}
          className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
        >
          <span>
            {submitting
              ? isRtl
                ? 'جاري الإرسال...'
                : 'Sending request...'
              : isReschedule
              ? isRtl
                ? 'إرسال طلب التعديل للمدرب'
                : 'Send request to coach'
              : isRtl
              ? 'إرسال الطلب للمدرب'
              : 'Send request to coach'}
          </span>
        </button>
      </div>
    </div>
  );
};
