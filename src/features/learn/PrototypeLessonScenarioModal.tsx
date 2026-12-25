import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Car,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Star,
  User,
} from 'lucide-react';
import type {
  Instructor,
  LessonSession,
  StudentPackagePass,
  StudentPackageSessionCredit,
} from '@core/types';
import { Avatar } from '@shared/ui';
import {
  normalizeSessionDurationMinutes,
  formatSessionDurationLabel,
} from '@core/booking/sessionDuration';
import {
  computePerLessonValueEgp,
  evaluateLessonChangePolicy,
} from '@core/booking/cancellationPolicy';

export type LessonScenarioStep = 'detail' | 'live' | 'rate' | 'rated';

export interface PrototypeLessonScenarioModalProps {
  isOpen: boolean;
  initialStep?: LessonScenarioStep;
  session: LessonSession | null;
  passSession?: StudentPackageSessionCredit | null;
  packagePass: StudentPackagePass | null;
  coach: Instructor | null;
  canBookNextSlot: boolean;
  isRtl: boolean;
  sharingLiveLocation: boolean;
  liveLocationError: string | null;
  onClose: () => void;
  onOpenChat: () => void;
  onOpenReschedule: () => void;
  onOpenCancel: () => void;
  onOpenSos: () => void;
  onShareLiveLocation: (sessionId: string) => Promise<void>;
  onCheckInProximity: () => void;
  onCompleteAndSubmitRating: (params: {
    stars: number;
    tags: string[];
    comment: string;
  }) => Promise<boolean>;
  onBookNextSlot: () => void;
  onBackToLessons: () => void;
}

const RATING_TAGS_EN = [
  'Patient with beginners',
  'Moroor exam prep',
  'Clean modern car',
  'Punctual',
  'Parking tips',
  'Calm in traffic',
];

const RATING_TAGS_AR = [
  'صبور مع المبتدئين',
  'تجهيز لاختبار المرور',
  'سيارة حديثة ونظيفة',
  'ملتزم بالمواعيد',
  'نصائح ممتازة للركن',
  'هادئ في الزحام',
];

const STAR_LABELS_EN = ['', 'Poor', 'Needs improvement', 'Good', 'Very good', 'Excellent'];
const STAR_LABELS_AR = ['', 'ضعيف', 'يحتاج تحسين', 'جيد', 'جيد جداً', 'ممتاز'];

export const PrototypeLessonScenarioModal: React.FC<PrototypeLessonScenarioModalProps> = ({
  isOpen,
  initialStep = 'detail',
  session,
  passSession,
  packagePass,
  coach,
  canBookNextSlot,
  isRtl,
  sharingLiveLocation,
  liveLocationError,
  onClose,
  onOpenChat,
  onOpenReschedule,
  onOpenCancel,
  onOpenSos,
  onShareLiveLocation,
  onCheckInProximity,
  onCompleteAndSubmitRating,
  onBookNextSlot,
  onBackToLessons,
}) => {
  const [step, setStep] = useState<LessonScenarioStep>(initialStep);
  const [stars, setStars] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState<string>('');
  const [rateError, setRateError] = useState<string | null>(null);
  const [submittingRate, setSubmittingRate] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep(initialStep);
    setStars(5);
    setSelectedTags([]);
    setComment('');
    setRateError(null);
    setSubmittingRate(false);
  }, [isOpen, initialStep, session?.id, passSession?.sessionNumber]);

  if (!isOpen) return null;

  const lessonNumber = passSession?.sessionNumber || session?.sessionNumber || 1;
  const rawStatus = passSession?.status || session?.status || 'confirmed';
  const isCompleted = rawStatus === 'completed';
  const isCancelled = rawStatus === 'cancelled';
  const isPending = rawStatus === 'requested' || rawStatus === 'reschedule_requested';
  const isUpcoming = !isCompleted && !isCancelled;

  const dateText =
    passSession?.scheduledDate || session?.date || (isRtl ? 'غداً' : 'Tomorrow');
  const timeText =
    passSession?.scheduledTime || session?.timeSlot || session?.time || '10:00 AM - 12:00 PM';
  const whenHeading = `${dateText}, ${timeText}`;

  const topicTitle =
    (isRtl ? passSession?.targetFocusAr : passSession?.targetFocus) ||
    (isRtl ? session?.targetSkillsAr?.[0] : session?.targetSkills?.[0]) ||
    (isRtl ? 'التحكم الأساسي والانطلاق الآمن' : 'Controls, mirror checks & smooth starts');

  const practiceBody = isRtl
    ? 'التعرف على مقصورة القيادة، ضبط المرايا والمسافات، الفرملة التدريجية والقيادة في الشوارع الهادئة خطوة بخطوة مع الكابتن.'
    : 'Cockpit ergonomics, blind-spot scanning, smooth pedal control, and calm lane positioning guided step-by-step by your coach.';

  const coachName =
    (isRtl
      ? coach?.nameAr || session?.instructorNameAr || packagePass?.instructorNameAr
      : coach?.name || session?.instructorName || packagePass?.instructorName) ||
    (isRtl ? 'مدرب دريفو المعتمد' : 'Drevo Certified Coach');
  const coachFirst = coachName.split(' ')[0] || coachName;
  const coachAvatar = coach?.avatar || session?.instructorAvatar || packagePass?.instructorAvatar;
  const coachCar = coach?.vehicleModel || '';

  const meetingPoint =
    (isRtl
      ? session?.pickupLocationAr || session?.pickupLocation
      : session?.pickupLocation || passSession?.pickupLocation) ||
    (isRtl ? 'نقطة اللقاء المتفق عليها' : 'Agreed pickup point');

  const schedulingMode =
    packagePass?.bookingStrategy === 'lock_all_sessions'
      ? isRtl
        ? 'موعد أسبوعي ثابت'
        : 'Fixed weekly slot'
      : isRtl
      ? 'مرن حسب جدولك'
      : 'Flexible';

  const existingStars = passSession?.feedbackScore || session?.feedbackScore || 0;
  const canRateCompleted = isCompleted && !existingStars;

  const perLessonEgp = computePerLessonValueEgp(
    packagePass?.totalPaidEgp,
    packagePass?.totalSessions,
    session?.earningsEgp || 580
  );
  const changePolicy = evaluateLessonChangePolicy({
    date: dateText,
    timeSlot: timeText,
    status: rawStatus,
    perLessonEgp,
  });

  const statusMeta = isCompleted
    ? {
        label: isRtl ? 'مكتملة' : 'Completed',
        bg: 'bg-[#E6F5EC]',
        fg: 'text-[#0B7A4B]',
      }
    : isCancelled
    ? {
        label: isRtl ? 'ملغاة' : 'Cancelled',
        bg: 'bg-[#FDECEA]',
        fg: 'text-[#B42318]',
      }
    : isPending
    ? {
        label: isRtl ? 'بانتظار تأكيد المدرب' : 'Awaiting coach',
        bg: 'bg-[#FFF4DC]',
        fg: 'text-[#8A5A00]',
      }
    : {
        label: isRtl ? 'مؤكدة' : 'Confirmed',
        bg: 'bg-[#E6F5EC]',
        fg: 'text-[#0B7A4B]',
      };


  const handleBack = () => {
    if (step === 'rate') {
      if (isCompleted) {
        setStep('detail');
      } else {
        setStep('live');
      }
      return;
    }
    if (step === 'live') {
      setStep('detail');
      return;
    }
    onClose();
  };

  // The steps follow the real lesson: the student shares a location, and only the coach starts and ends the lesson.
  const liveStage: 0 | 1 | 2 = rawStatus === 'in_progress' || isCompleted ? 2 : session?.liveLocationSharing || session?.studentLocationUpdatedAt ? 1 : 0;
  const canRateNow = isCompleted;
  const handleLivePrimary = () => (canRateNow ? setStep('rate') : onCheckInProximity());

  const handleSubmitRate = async () => {
    if (!stars || stars < 1) {
      setRateError(isRtl ? 'اختر عدد النجوم أولاً.' : 'Please choose a star rating.');
      return;
    }
    setRateError(null);
    setSubmittingRate(true);
    try {
      const ok = await onCompleteAndSubmitRating({
        stars,
        tags: selectedTags,
        comment: comment.trim(),
      });
      if (ok) {
        setStep('rated');
      } else {
        setRateError(
          isRtl ? 'تعذر حفظ التقييم، حاول مرة أخرى.' : 'Could not submit rating. Please try again.'
        );
      }
    } finally {
      setSubmittingRate(false);
    }
  };

  const ratingTagList = isRtl ? RATING_TAGS_AR : RATING_TAGS_EN;

  // ==================== SCREEN 4: RATED CELEBRATION (scr.rated) ====================
  if (step === 'rated') {
    return (
      <div
        data-testid="prototype-lesson-rated-screen"
        dir={isRtl ? 'rtl' : 'ltr'}
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 bg-white flex flex-col yd-fade overflow-hidden text-[#0A1230]"
      >
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-8 max-w-lg mx-auto w-full">
          <span className="w-24 h-24 rounded-full bg-[#E6F5EC] text-[#0B7A4B] flex items-center justify-center yd-pop">
            <Check className="w-12 h-12 stroke-[2.5]" />
          </span>
          <h1 className="text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
            {isRtl ? 'شكراً على تقييمك!' : 'Thanks for your rating'}
          </h1>
          <p className="text-[16px] leading-[24px] font-medium text-[#3D4466] max-w-xs">
            {isRtl
              ? 'يساعد تقييمك المتدربين الآخرين على اختيار المدرب المناسب.'
              : 'Your lesson is completed and your feedback helps other learners choose a coach.'}
          </p>
        </div>

        <div className="px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col gap-2.5 max-w-lg mx-auto w-full">
          {canBookNextSlot && (
            <button
              type="button"
              data-testid="rated-book-next-slot-btn"
              onClick={() => {
                onClose();
                onBookNextSlot();
              }}
              className="w-full h-[52px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
            >
              <Calendar className="w-[18px] h-[18px]" />
              <span>{isRtl ? 'احجز موعد الحصة التالية' : 'Book next slot'}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="rated-back-to-lessons-btn"
            onClick={onBackToLessons}
            className="w-full h-[52px] rounded-[14px] bg-white border border-[#E4E7EF] hover:bg-[#F6F7FA] text-[#0A1230] font-bold text-[16px] flex items-center justify-center cursor-pointer yd-press"
          >
            {isRtl ? 'العودة إلى الحصص' : 'Back to lessons'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="prototype-lesson-scenario-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#F6F7FA] flex flex-col yd-push overflow-hidden text-[#0A1230]"
    >
      {/* ==================== TOP HEADER ==================== */}
      <header className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 bg-[#F6F7FA] shrink-0 max-w-lg mx-auto w-full">
        <button
          type="button"
          onClick={handleBack}
          aria-label={isRtl ? 'رجوع' : 'Back'}
          className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F0F2F7] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press shrink-0"
        >
          <ArrowLeft className="w-[22px] h-[22px] rtl:rotate-180" />
        </button>

        <div className="flex-1 min-w-0">
          <h1 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230] truncate">
            {step === 'detail'
              ? isRtl
                ? `الحصة ${lessonNumber}`
                : `Lesson ${lessonNumber}`
              : step === 'live'
              ? isRtl
                ? 'الحصة المباشرة'
                : 'Live lesson'
              : isRtl
              ? 'قيّم حصتك'
              : 'Rate your lesson'}
          </h1>
        </div>

        {step === 'live' && (
          <button
            type="button"
            data-testid="live-lesson-sos-btn"
            onClick={onOpenSos}
            className="h-11 px-4 rounded-full bg-[#B42318] hover:bg-[#911B12] text-white text-[14px] font-extrabold flex items-center gap-1.5 cursor-pointer yd-press shrink-0"
          >
            <AlertTriangle className="w-[18px] h-[18px]" />
            <span>{isRtl ? 'طوارئ' : 'SOS'}</span>
          </button>
        )}
      </header>

      {/* ==================== SCREEN 1: LESSON DETAIL (scr.lessonDetail) ==================== */}
      {step === 'detail' && (
        <>
          <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 max-w-lg mx-auto w-full space-y-4">
            <section className="space-y-2 flex flex-col items-start">
              <span
                className={`inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-bold ${statusMeta.bg} ${statusMeta.fg}`}
              >
                {statusMeta.label}
              </span>
              <h2 className="text-[26px] leading-[32px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
                {whenHeading}
              </h2>
              <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">{topicTitle}</p>
            </section>

            {/* Coach Row Card with Chat icon button */}
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex items-center gap-3.5">
              <Avatar src={coachAvatar} name={coachName} size="md" verified />
              <div className="flex-1 min-w-0">
                <span className="text-[15px] leading-[22px] font-bold text-[#0A1230] block truncate">
                  {coachName}
                </span>
                <span className="text-[13px] leading-[18px] font-medium text-[#5F6582] block truncate">
                  {coachCar}
                </span>
              </div>
              <button
                type="button"
                data-testid="lesson-detail-chat-btn"
                aria-label={isRtl ? 'محادثة المدرب' : 'Chat with coach'}
                onClick={onOpenChat}
                className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press shrink-0"
              >
                <MessageCircle className="w-[22px] h-[22px]" />
              </button>
            </div>

            {/* Summary Specs Card */}
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[14px] font-medium text-[#5F6582]">
                  {isRtl ? 'نقطة اللقاء' : 'Meeting point'}
                </span>
                <span className="text-[15px] font-semibold text-[#0A1230] text-end">
                  {meetingPoint}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[14px] font-medium text-[#5F6582]">
                  {isRtl ? 'المدة' : 'Duration'}
                </span>
                <span className="text-[15px] font-semibold text-[#0A1230] text-end">
                  {formatSessionDurationLabel(
                    normalizeSessionDurationMinutes(
                      session?.durationMinutes ??
                        packagePass?.sessionDurationMinutes ??
                        coach?.sessionDurationMinutes,
                      120
                    ),
                    isRtl
                  )}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[14px] font-medium text-[#5F6582]">
                  {isRtl ? 'نظام الجدولة' : 'Scheduling'}
                </span>
                <span className="text-[15px] font-semibold text-[#0A1230] text-end">
                  {schedulingMode}
                </span>
              </div>
            </div>

            {/* What you will practise */}
            <section className="space-y-2">
              <h3 className="text-[17px] leading-[24px] font-bold text-[#0A1230]">
                {isRtl ? 'ماذا ستتدرب عليه' : 'What you will practise'}
              </h3>
              <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                {practiceBody}
              </p>
            </section>

            {/* Status Notice Banners */}
            {isPending && (
              <div className="flex gap-3 p-4 rounded-[16px] bg-[#FFF4DC] items-start">
                <Clock className="w-5 h-5 text-[#8A5A00] shrink-0 mt-0.5" />
                <p className="text-[14px] leading-[20px] font-medium text-[#0A1230]">
                  {isRtl
                    ? 'بانتظار تأكيد المدرب لهذا الموعد. سيصلك إشعار فور التأكيد، ويمكنك أيضاً المتابعة معه في المحادثة.'
                    : 'Waiting for the coach to confirm this time. You will get a notification when confirmed.'}
                </p>
              </div>
            )}

            {isCancelled && (
              <div className="flex gap-3 p-4 rounded-[16px] bg-[#FDECEA] items-start">
                <AlertTriangle className="w-5 h-5 text-[#B42318] shrink-0 mt-0.5" />
                <p className="text-[14px] leading-[20px] font-medium text-[#5E130C]">
                  {isRtl
                    ? 'تم إلغاء هذه الحصة وعاد رصيدها إلى باقتك.'
                    : 'This lesson was cancelled. Your credit is back in your pass.'}
                </p>
              </div>
            )}

            {isCompleted && existingStars > 0 && (
              <div className="flex gap-3 p-4 rounded-[16px] bg-[#E6F5EC] items-start">
                <Star className="w-5 h-5 text-[#0B7A4B] fill-[#0B7A4B] shrink-0 mt-0.5" />
                <p className="text-[14px] leading-[20px] font-medium text-[#0A1230]">
                  {isRtl
                    ? `لقد قيّمت هذه الحصة بـ ${existingStars} من 5.`
                    : `You rated this lesson ${existingStars} out of 5.`}
                </p>
              </div>
            )}

            {/* Reschedule & Cancel 2-col row + Policy Rules */}
            {isUpcoming && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!changePolicy.canReschedule}
                    onClick={() => {
                      if (!changePolicy.canReschedule) return;
                      onClose();
                      onOpenReschedule();
                    }}
                    className={`h-[52px] px-4 rounded-[14px] border font-bold text-[15px] flex items-center justify-center transition-colors ${
                      changePolicy.canReschedule
                        ? 'bg-white border-[#E4E7EF] hover:bg-[#F6F7FA] text-[#0A1230] cursor-pointer yd-press'
                        : 'bg-[#F0F2F7] border-[#E4E7EF] text-[#5F6582] opacity-65 cursor-not-allowed'
                    }`}
                  >
                    {isRtl ? 'تعديل الموعد' : 'Reschedule'}
                  </button>
                  <button
                    type="button"
                    disabled={!changePolicy.canCancel}
                    onClick={() => {
                      if (!changePolicy.canCancel) return;
                      onClose();
                      onOpenCancel();
                    }}
                    className={`h-[52px] px-4 rounded-[14px] border font-bold text-[15px] flex items-center justify-center transition-colors ${
                      changePolicy.canCancel
                        ? 'bg-white border-[#E4E7EF] hover:bg-[#FDECEA] text-[#B42318] cursor-pointer yd-press'
                        : 'bg-[#F0F2F7] border-[#E4E7EF] text-[#5F6582] opacity-65 cursor-not-allowed'
                    }`}
                  >
                    {isRtl ? 'إلغاء الحصة' : 'Cancel lesson'}
                  </button>
                </div>

                <div
                  data-testid="lesson-policy-notice"
                  className={`p-3.5 rounded-[16px] border text-[12px] leading-[18px] flex items-start gap-2.5 ${
                    changePolicy.cancelTier === 'free'
                      ? 'bg-[#EBF0FF] border-[#D6E0FF] text-[#3D4466]'
                      : changePolicy.cancelTier === 'late_fee'
                      ? 'bg-[#FFF4DC] border-[#F5DFA8] text-[#7A4D00]'
                      : 'bg-[#FDECEA] border-[#F5C2C0] text-[#5E130C]'
                  }`}
                >
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-bold text-[#0A1230] block tabular-nums">
                      {isRtl
                        ? `${changePolicy.countdownAr} · ${changePolicy.cancelTitleAr}`
                        : `${changePolicy.countdownEn} · ${changePolicy.cancelTitleEn}`}
                    </span>
                    <p className="font-medium">
                      {changePolicy.cancelTier === 'free'
                        ? isRtl
                          ? 'إلغاء وتعديل مجاني قبل الحصة بـ ٦ ساعات على الأقل.'
                          : 'Free cancel or reschedule at least 6 hrs before lesson start.'
                        : isRtl
                        ? changePolicy.rescheduleDescAr
                        : changePolicy.rescheduleDescEn}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom CTA */}
          {(isUpcoming || canRateCompleted || isCancelled) && (
            <div className="flex-none px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full">
              {isUpcoming ? (
                <button
                  type="button"
                  data-testid="lesson-detail-start-checkin-btn"
                  onClick={() => setStep('live')}
                  className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                >
                  <span>{isRtl ? 'متابعة الحصة' : 'Follow the lesson'}</span>
                </button>
              ) : canRateCompleted ? (
                <button
                  type="button"
                  onClick={() => setStep('rate')}
                  className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                >
                  <span>{isRtl ? 'قيّم هذه الحصة' : 'Rate this lesson'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBookNextSlot();
                  }}
                  className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                >
                  <span>{isRtl ? 'احجز موعداً جديداً' : 'Book a new time'}</span>
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* ==================== SCREEN 2: LIVE LESSON (scr.live) ==================== */}
      {step === 'live' && (
        <>
          {/* Map Preview matching Prototype */}
          <div className="max-w-lg mx-auto w-full px-5 shrink-0">
            <div className="h-[240px] relative rounded-[24px] overflow-hidden bg-[#E3E8F4] border border-[#E4E7EF]">
              <svg
                aria-hidden="true"
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 350 250"
                preserveAspectRatio="none"
                fill="none"
              >
                <path
                  d="M-10 70H360M-10 190H360M90 -10V260M250 -10V260"
                  stroke="#FFFFFF"
                  strokeWidth="14"
                />
                <path
                  d="M96 186C150 180 200 130 246 76"
                  stroke="#0044FC"
                  strokeWidth="4"
                  strokeDasharray="2 10"
                  strokeLinecap="round"
                />
              </svg>

              <span className="absolute start-3 top-3 h-7 px-2.5 rounded-full bg-white text-[12px] font-bold text-[#5F6582] flex items-center gap-1.5 shadow-xs">
                {session?.studentLat != null && session?.studentLng != null ? (
                  <>
                    <MapPin className="w-3.5 h-3.5 text-[#0B7A4B]" />
                    <span dir="ltr" className="font-mono tabular-nums text-[#0B7A4B]">
                      {Number(session.studentLat).toFixed(4)}, {Number(session.studentLng).toFixed(4)}
                    </span>
                  </>
                ) : (
                  <span>
                    {isRtl ? 'نقطة اللقاء' : 'Meeting point'}
                  </span>
                )}
              </span>

              {/* Student Pin */}
              <span className="absolute left-[18%] top-[64%] h-10 px-3 rounded-full bg-[#0A1230] text-white text-[13px] font-bold flex items-center gap-1.5 shadow-md">
                <User className="w-4 h-4" />
                <span>{isRtl ? 'أنت' : 'You'}</span>
              </span>

              {/* Animated Coach Pin */}
              <span
                style={{
                  left: liveStage === 0 ? '62%' : '42%',
                  top: liveStage === 0 ? '20%' : '58%',
                  transition:
                    'left .6s cubic-bezier(.77,0,.175,1), top .6s cubic-bezier(.77,0,.175,1)',
                }}
                className={`absolute h-10 px-3 rounded-full bg-[#0044FC] text-white text-[13px] font-bold flex items-center gap-1.5 shadow-md ${
                  liveStage === 0 ? 'yd-ring' : ''
                }`}
              >
                <Car className="w-4 h-4" />
                <span>{coachFirst}</span>
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 max-w-lg mx-auto w-full space-y-4">
            <section className="space-y-1.5">
              <h2 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                {liveStage === 0
                  ? isRtl ? 'شارك موقعك عند الوصول' : 'Share your location when you arrive'
                  : liveStage === 1
                  ? isRtl ? 'تمت مشاركة موقعك' : 'Your location is shared'
                  : canRateNow
                  ? isRtl ? 'انتهت الحصة' : 'Lesson completed'
                  : isRtl ? 'الحصة جارية الآن' : 'Lesson in progress'}
              </h2>
              <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                {liveStage === 0
                  ? isRtl ? 'انتظر مدربك عند نقطة اللقاء. يمكنه رؤية موقعك بعد أن تشاركه.' : 'Wait for your coach at the meeting point. They can see your location after you share it.'
                  : liveStage === 1
                  ? isRtl ? 'سيبدأ مدربك الحصة من تطبيقه عند اللقاء.' : 'Your coach starts the lesson from their app when you meet.'
                  : canRateNow
                  ? isRtl ? 'يمكنك الآن تقييم الحصة.' : 'You can rate the lesson now.'
                  : isRtl ? 'قيادة آمنة! ينهي مدربك الحصة من تطبيقه، ثم يمكنك التقييم.' : 'Drive safe. Your coach ends the lesson from their app, then you can rate it.'}
              </p>
            </section>

            {/* 3-Step Tracker Card */}
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] px-4 py-1.5 divide-y divide-[#F0F2F7]">
              {[
                {
                  label: isRtl ? 'لقاء المدرب' : 'Meet your coach',
                  state: liveStage === 0 ? 'now' : 'done',
                },
                {
                  label: isRtl ? 'مشاركة موقعك' : 'Share your location',
                  state: liveStage === 0 ? 'todo' : liveStage === 1 ? 'now' : 'done',
                },
                {
                  label: isRtl ? 'الحصة العملية' : 'Lesson',
                  state: liveStage < 2 ? 'todo' : 'now',
                },
              ].map((row, idx) => (
                <div key={idx} className="flex items-center gap-3 min-h-[48px]">
                  <span
                    className={`w-[26px] h-[26px] rounded-full flex items-center justify-center text-[13px] font-extrabold shrink-0 ${
                      row.state === 'done'
                        ? 'bg-[#E6F5EC] text-[#0B7A4B]'
                        : row.state === 'now'
                        ? 'bg-[#EBF0FF] text-[#0044FC]'
                        : 'bg-[#F0F2F7] text-[#5F6582]'
                    }`}
                  >
                    {row.state === 'done' ? '✓' : row.state === 'now' ? '●' : '○'}
                  </span>
                  <span
                    className={`text-[15px] ${
                      row.state === 'now'
                        ? 'font-bold text-[#0A1230]'
                        : row.state === 'done'
                        ? 'font-semibold text-[#0B7A4B]'
                        : 'font-medium text-[#5F6582]'
                    }`}
                  >
                    {row.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Share Live Location Button */}
            <button
              type="button"
              data-testid="live-lesson-share-gps-btn"
              disabled={sharingLiveLocation}
              onClick={() => onShareLiveLocation(session?.id || '')}
              className="w-full h-[52px] px-5 rounded-[14px] bg-white hover:bg-[#F6F7FA] border border-[#E4E7EF] text-[#0A1230] font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer yd-press"
            >
              <Navigation className={`w-[18px] h-[18px] text-[#0044FC] ${sharingLiveLocation ? 'animate-spin' : ''}`} />
              <span>
                {sharingLiveLocation
                  ? isRtl
                    ? 'جاري مشاركة موقعك...'
                    : 'Sharing location...'
                  : session?.liveLocationSharing
                  ? isRtl
                    ? 'تحديث موقعي المباشر'
                    : 'Update my live location'
                  : isRtl
                  ? 'مشاركة موقعي المباشر'
                  : 'Share my live location'}
              </span>
            </button>

            {liveLocationError && (
              <p className="text-[13px] font-semibold text-[#B42318] bg-[#FDECEA] px-3.5 py-2.5 rounded-[12px]">
                {liveLocationError}
              </p>
            )}
          </div>

          <div className="flex-none px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full">
            <button
              type="button"
              data-testid="live-lesson-primary-cta"
              disabled={sharingLiveLocation || (liveStage === 2 && !canRateNow)}
              onClick={handleLivePrimary}
              className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
            >
              <span>
                {canRateNow
                  ? isRtl ? 'تقييم الحصة' : 'Rate the lesson'
                  : liveStage === 2
                  ? isRtl ? 'بانتظار إنهاء المدرب للحصة' : 'Waiting for the coach to end the lesson'
                  : liveStage === 1
                  ? isRtl ? 'تحديث موقعي' : 'Update my location'
                  : isRtl ? 'أنا في نقطة اللقاء، شارك موقعي' : 'I am here, share my location'}
              </span>
            </button>
          </div>
        </>
      )}

      {/* ==================== SCREEN 3: RATE LESSON (scr.rate) ==================== */}
      {step === 'rate' && (
        <>
          <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 max-w-lg mx-auto w-full space-y-5">
            <section className="flex flex-col items-center text-center gap-2.5 pt-2">
              <Avatar src={coachAvatar} name={coachName} size="xl" verified />
              <h2 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                {isRtl
                  ? `كيف كانت حصتك مع ${coachFirst}؟`
                  : `How was your lesson with ${coachFirst}?`}
              </h2>

              <div className="flex items-center justify-center gap-1 pt-1">
                {[1, 2, 3, 4, 5].map((i) => {
                  const active = stars >= i;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={`${i} stars`}
                      aria-pressed={active}
                      onClick={() => {
                        setStars(i);
                        setRateError(null);
                      }}
                      className="w-[52px] h-[52px] flex items-center justify-center cursor-pointer yd-press"
                    >
                      <Star
                        className={`w-10 h-10 transition-colors ${
                          active
                            ? 'fill-[#FFB547] text-[#B26A00]'
                            : 'fill-transparent text-[#8E94AB]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <p className="text-[17px] leading-[24px] font-bold text-[#0A1230] min-h-[24px]">
                {isRtl ? STAR_LABELS_AR[stars] : STAR_LABELS_EN[stars]}
              </p>

              {rateError && (
                <p role="alert" className="text-[13px] font-semibold text-[#B42318]">
                  {rateError}
                </p>
              )}
            </section>

            {/* What stood out? */}
            <section className="space-y-2.5">
              <h3 className="text-[17px] leading-[24px] font-bold text-[#0A1230]">
                {isRtl ? 'أكثر ما أعجبك؟' : 'What stood out?'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {ratingTagList.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedTags((prev) =>
                          prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                        )
                      }
                      className={`h-11 px-4 rounded-full text-[14px] font-bold border transition-colors cursor-pointer yd-press ${
                        active
                          ? 'bg-[#0044FC] text-white border-[#0044FC]'
                          : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Optional Comment */}
            <div className="space-y-2">
              <label htmlFor="proto-rate-comment" className="text-[14px] font-bold text-[#0A1230] block">
                {isRtl ? 'تعليق إضافي (اختياري)' : 'Comment (optional)'}
              </label>
              <textarea
                id="proto-rate-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  isRtl
                    ? 'أي تفاصيل تفيد المتدربين القادمين...'
                    : 'Anything the next student should know'
                }
                className="w-full rounded-[14px] border border-[#C9CEDB] bg-white px-4 py-3.5 text-[15px] leading-[22px] font-medium text-[#0A1230] focus:outline-none focus:border-[#0044FC] resize-none"
              />
            </div>
          </div>

          <div className="flex-none px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full">
            <button
              type="button"
              data-testid="prototype-submit-rating-btn"
              disabled={submittingRate}
              onClick={handleSubmitRate}
              className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
            >
              <span>
                {submittingRate
                  ? isRtl
                    ? 'جاري الإرسال...'
                    : 'Sending...'
                  : isRtl
                  ? 'إرسال التقييم'
                  : 'Submit rating'}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
