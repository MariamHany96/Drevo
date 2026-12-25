import React, { useMemo, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import type { StudentPackageSessionCredit } from '@core/types';
import {
  computePerLessonValueEgp,
  evaluateLessonChangePolicy,
} from '@core/booking/cancellationPolicy';
import {
  AlertTriangle,
  X,
  ShieldCheck,
  Calendar,
  Clock,
  Car,
  RotateCcw,
  Lock,
  Wallet,
} from 'lucide-react';

interface StudentCancelLessonModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetPassSession?: StudentPackageSessionCredit | null;
}

const CANCELLATION_REASONS = [
  {
    id: 'emergency',
    labelEn: 'Personal or family emergency',
    labelAr: 'ظرف شخصي أو طارئ عائلي مفاجئ',
  },
  {
    id: 'work_study',
    labelEn: 'Work / university schedule conflict',
    labelAr: 'تعارض مفاجئ في مواعيد العمل أو الدراسة',
  },
  {
    id: 'illness',
    labelEn: 'Feeling unwell or medical reason',
    labelAr: 'وعكة صحية أو عذر طبي',
  },
  {
    id: 'weather_traffic',
    labelEn: 'Weather condition or severe transit disruption',
    labelAr: 'سوء الأحوال الجوية أو تعذر الوصول',
  },
  {
    id: 'other',
    labelEn: 'Other personal reason',
    labelAr: 'أسباب شخصية أخرى',
  },
];

export const StudentCancelLessonModal: React.FC<StudentCancelLessonModalProps> = ({
  isOpen,
  onClose,
  targetPassSession,
}) => {
  const { language, activeSession, cancelStudentSession, packagePass } = useApp();
  const isRtl = language === 'ar';

  const [selectedReasonId, setSelectedReasonId] = useState<string>('emergency');
  const [customNotes, setCustomNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveDate =
    targetPassSession?.scheduledDate || activeSession?.date || '';
  const effectiveTime =
    targetPassSession?.scheduledTime ||
    activeSession?.timeSlot ||
    activeSession?.time ||
    '';
  const effectiveStatus =
    targetPassSession?.status || activeSession?.status || 'confirmed';
  const perLessonEgp = computePerLessonValueEgp(
    packagePass?.totalPaidEgp,
    packagePass?.totalSessions,
    activeSession?.earningsEgp || 580
  );

  const policy = useMemo(
    () =>
      evaluateLessonChangePolicy({
        date: effectiveDate,
        timeSlot: effectiveTime,
        status: effectiveStatus,
        perLessonEgp,
      }),
    [effectiveDate, effectiveTime, effectiveStatus, perLessonEgp]
  );

  if (!isOpen || (!activeSession && !targetPassSession)) return null;

  const coachName = isRtl
    ? activeSession?.instructorNameAr ||
      packagePass?.instructorNameAr ||
      activeSession?.instructorName ||
      packagePass?.instructorName ||
      'المدرب'
    : activeSession?.instructorName ||
      packagePass?.instructorName ||
      'Coach';

  const handleConfirmCancel = async () => {
    if (!policy.canCancel) {
      setErrorMsg(isRtl ? policy.cancelDescAr : policy.cancelDescEn);
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const reasonObj = CANCELLATION_REASONS.find((r) => r.id === selectedReasonId);
      const reasonText = customNotes.trim()
        ? customNotes.trim()
        : isRtl
        ? reasonObj?.labelAr || 'إلغاء من قبل الطالب'
        : reasonObj?.labelEn || 'Cancelled by student';

      const res = await cancelStudentSession(targetPassSession?.sessionId || activeSession?.id || '', reasonText, {
        sessionNumber: targetPassSession?.sessionNumber || activeSession?.sessionNumber,
        date: effectiveDate,
        timeSlot: effectiveTime,
        status: effectiveStatus,
      });
      if (!res.success) {
        setErrorMsg((isRtl ? res.errorAr : res.error) || policy.cancelDescEn);
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const policyBoxStyle =
    policy.cancelTier === 'free'
      ? {
          bg: 'bg-[#E6F5EC] border-[#A6E2C4]',
          iconColor: 'text-[#0B7A4B]',
          titleColor: 'text-[#0B7A4B]',
          Icon: ShieldCheck,
        }
      : policy.cancelTier === 'late_fee'
      ? {
          bg: 'bg-[#FFF4DC] border-[#F5DFA8]',
          iconColor: 'text-[#B26A00]',
          titleColor: 'text-[#8A5A00]',
          Icon: Wallet,
        }
      : {
          bg: 'bg-[#FDECEA] border-[#F5C2C0]',
          iconColor: 'text-[#B42318]',
          titleColor: 'text-[#B42318]',
          Icon: Lock,
        };

  const PolicyIcon = policyBoxStyle.Icon;

  return (
    <div
      data-testid="student-cancel-lesson-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/60 backdrop-blur-sm overflow-y-auto"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="relative w-full max-w-md bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] yd-card-shadow overflow-hidden my-auto dm-animate-in max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#E4E7EF] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#FDECEA] text-[#B42318] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-[15px] leading-[20px] text-[#0A1230]">
                {isRtl ? 'إلغاء الحصة التدريبية' : 'Cancel Driving Lesson'}
              </h3>
              <p className="text-[12px] text-[#5F6582] font-medium tabular-nums">
                {isRtl ? policy.countdownAr : policy.countdownEn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="w-10 h-10 rounded-[12px] bg-[#F6F7FA] hover:bg-[#E4E7EF] text-[#3D4466] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Lesson Details Card */}
          <div className="p-3.5 rounded-[18px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[#0A1230]">
                <Calendar className="w-4 h-4 text-[#0044FC] shrink-0" />
                <span>{effectiveDate}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[12px] text-[#3D4466] font-mono tabular-nums font-semibold">
                <Clock className="w-3.5 h-3.5 text-[#5F6582]" />
                <span>{effectiveTime}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[12px] text-[#5F6582] pt-2 border-t border-[#E4E7EF]">
              <Car className="w-3.5 h-3.5 text-[#5F6582] shrink-0" />
              <span>
                {isRtl ? 'المدرب:' : 'Coach:'}{' '}
                <strong className="text-[#0A1230]">{coachName}</strong>
              </span>
            </div>
          </div>

          {/* Live Time-Window Policy Card */}
          <div className={`p-3.5 rounded-[18px] border flex items-start gap-2.5 text-xs ${policyBoxStyle.bg}`}>
            <PolicyIcon className={`w-4 h-4 shrink-0 mt-0.5 ${policyBoxStyle.iconColor}`} />
            <div className="space-y-1">
              <span className={`font-extrabold text-[13px] block ${policyBoxStyle.titleColor}`}>
                {isRtl ? policy.cancelTitleAr : policy.cancelTitleEn}
              </span>
              <p className="text-[12px] leading-[18px] text-[#3D4466] font-medium">
                {isRtl ? policy.cancelDescAr : policy.cancelDescEn}
              </p>
              {policy.cancelTier === 'late_fee' && (
                <div className="pt-1.5 mt-1.5 border-t border-[#F5DFA8] flex items-center justify-between text-[12px] font-bold tabular-nums">
                  <span className="text-[#0B7A4B]">
                    {isRtl
                      ? `+${policy.cancelWalletRefundEgp} ج.م لمحفظتك`
                      : `+${policy.cancelWalletRefundEgp} EGP to wallet`}
                  </span>
                  <span className="text-[#8A5A00]">
                    {isRtl
                      ? `${policy.coachCompensationEgp} ج.م تعويض المدرب`
                      : `${policy.coachCompensationEgp} EGP coach fee`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Reason Selector (when cancellation is permitted) */}
          {policy.canCancel && (
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-[#0A1230]">
                {isRtl ? 'سبب الإلغاء:' : 'Reason for cancellation:'}
              </label>
              <div className="space-y-1.5">
                {CANCELLATION_REASONS.map((reason) => {
                  const isSelected = selectedReasonId === reason.id;
                  return (
                    <button
                      key={reason.id}
                      type="button"
                      onClick={() => setSelectedReasonId(reason.id)}
                      className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-[14px] border text-start text-[13px] transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230] font-bold'
                          : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
                      }`}
                    >
                      <span>{isRtl ? reason.labelAr : reason.labelEn}</span>
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-[#0044FC] bg-[#0044FC] text-white'
                            : 'border-[#C9CEDB]'
                        }`}
                      >
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedReasonId === 'other' && (
                <textarea
                  rows={2}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder={isRtl ? 'اكتب السبب باختصار...' : 'Optional brief note...'}
                  className="w-full rounded-[14px] border border-[#C9CEDB] bg-[#F6F7FA] px-3.5 py-2.5 text-[13px] text-[#0A1230] focus:bg-white focus:outline-none focus:border-[#0044FC]"
                />
              )}
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-[12px] font-semibold text-[#B42318] bg-[#FDECEA] px-3.5 py-2.5 rounded-[12px]">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 py-2.5 rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] text-[13px] font-bold transition-colors cursor-pointer"
          >
            {isRtl ? 'الاحتفاظ بالموعد' : 'Keep Lesson'}
          </button>
          {policy.canCancel && (
            <button
              type="button"
              data-testid="confirm-student-cancel-btn"
              disabled={isSubmitting}
              onClick={handleConfirmCancel}
              className="min-h-[48px] flex-1 px-5 py-2.5 rounded-[14px] bg-[#B42318] hover:bg-[#911B12] text-white text-[13px] font-bold shadow-sm yd-press transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4 shrink-0" />
              )}
              <span>
                {policy.cancelTier === 'late_fee'
                  ? isRtl
                    ? `تأكيد الإلغاء (استرداد ${policy.cancelWalletRefundEgp} ج.م)`
                    : `Cancel (${policy.cancelWalletRefundEgp} EGP Refund)`
                  : isRtl
                  ? 'تأكيد إلغاء الحصة'
                  : 'Confirm Cancellation'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
