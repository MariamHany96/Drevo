import { closedTimeText, openTimesMessage, useOpenTimes } from '@core/client/useOpenTimes';
import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@core/store/AppContext';
import { Instructor } from '@core/types';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Car,
  BookOpen,
  Check,
  X,
  Lock,
  Send,
  Award,
} from 'lucide-react';
import { Avatar, EmptyState, MapComponent } from '@shared/ui';
import { doesInstructorCoverArea } from '@core/booking/matchingAlgorithm';
import { ApiService } from '@core/api/apiService';
import {
  formatDateToIsoDay,
  hasSameDaySessionConflict,
} from '@core/booking/bookingEngine';
import {
  isTimeSlotWithinWorkingHours,
} from '@core/booking/shiftSchedule';
import {
  normalizeSessionDurationMinutes,
  formatSessionDurationLabel,
  generateAllDailyTimeSlots,
} from '@core/booking/sessionDuration';

interface InteractiveBookingCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetSessionNumber?: number;
  initialInstructor?: Instructor | null;
}

const TRAINER_CURRICULUM_MILESTONES: Record<number, {
  titleEn: string;
  titleAr: string;
  skillsEn: string[];
  skillsAr: string[];
  moroorCriteriaEn: string;
  moroorCriteriaAr: string;
}> = {
  1: {
    titleEn: 'Cockpit Ergonomics, Mirror Alignment & Gentle Pedal Modulation',
    titleAr: 'وضعية المقعد والمرايا ومسح النقاط العمياء والفرملة التدريجية',
    skillsEn: ['Driver posture & mirror blind spots', 'Smooth accelerator control', 'Gentle progressive braking'],
    skillsAr: ['وضعية المقعد ومسح النقاط العمياء بالمرايا', 'التحكم السلس في دواسة البنزين', 'الفرملة التدريجية المتزنة'],
    moroorCriteriaEn: 'Ministry of Interior cockpit safety readiness',
    moroorCriteriaAr: 'بروتوكول السلامة المعتمد من الإدارة العامة للمرور',
  },
  2: {
    titleEn: 'Cairo Lane Discipline & Turning Dynamics',
    titleAr: 'التمركز في الحارة المرورية وضبط السرعة والانعطاف الهادئ',
    skillsEn: ['Lane keeping without drifting', 'Turn signal timing & checks', 'Steering wheel hand-over-hand technique'],
    skillsAr: ['الالتزام بالحارة المرورية دون انحراف', 'توقيت إشارات الانعطاف ومسح الطريق', 'حركات المقود المتقاطعة السلسة'],
    moroorCriteriaEn: 'Precision lane discipline on secondary Cairo streets',
    moroorCriteriaAr: 'معايير التمركز والمسافات البينية في الشوارع الحضرية',
  },
  3: {
    titleEn: 'Cairo Roundabouts & Ring Road Merging',
    titleAr: 'الميادين الكبرى والدورانات الحرة (الصواني) والدمج على المحاور',
    skillsEn: ['Right-of-way yield etiquette', 'Navigating multi-lane roundabouts', 'Acceleration ramp merging'],
    skillsAr: ['أولويات المرور وإعطاء حق الطريق', 'دخول وخروج الميادين متعددة الحارات', 'التسارع والدمج على المحاور السريعة'],
    moroorCriteriaEn: 'Heavy traffic roundabout safety standard',
    moroorCriteriaAr: 'تقييم اجتياز ميادين القاهرة الحرة تحت ضغط السير',
  },
  4: {
    titleEn: 'Parallel Parking & Tight Reversing',
    titleAr: 'فنون الركن الموازي والرجوع في الأماكن والمسارات الضيقة',
    skillsEn: ['45-degree angle curb entry', 'Reverse camera & mirror alignment', 'Tight obstacle clearance'],
    skillsAr: ['الركن بزاوية ٤٥ درجة بين سيارتين', 'الاعتماد على المرايا لتقدير الأبعاد', 'الرجوع في مسار ضيق دون لمس الأرصفة'],
    moroorCriteriaEn: 'Moroor electronic sensor parking gate test',
    moroorCriteriaAr: 'اختبار ركن المرور الإلكتروني والحساسات الرقمية',
  },
  5: {
    titleEn: 'Moroor S-Track Mock & License Certification',
    titleAr: 'محاكاة اختبار المرور العملي على قمع الاختبار والحساسات الرقمية',
    skillsEn: ['Computerized track obstacle navigation', 'Zero foot-tap hill start', 'Emergency stop on sensor mark'],
    skillsAr: ['اجتياز المسار المتعرج بين الأقماع دون لمس', 'الانطلاق على مطلع دون رجوع للخلف', 'التوقف الطارئ التام عند علامة المرور'],
    moroorCriteriaEn: 'Official computerized Moroor exam qualification',
    moroorCriteriaAr: 'التأهيل النهائي المعتمد لاختبار المرور العملي',
  },
};

export const InteractiveBookingCalendarModal: React.FC<InteractiveBookingCalendarModalProps> = ({
  isOpen,
  onClose,
  targetSessionNumber,
  initialInstructor,
}) => {
  const {
    language,
    packagePass,
    activeSession,
    instructors,
    bookNextSessionSlot,
    requestRescheduleSession,
    studentProfile,
    setShowBookingSuccessToast,
  } = useApp();

  const isRtl = language === 'ar';

  // Resolved coach: lock strictly to active packagePass instructor when present,
  // or fall back ONLY to an area-matched independent coach (never unapproved center drivers).
  const coach: Instructor | null = useMemo(() => {
    if (packagePass?.instructorId) {
      const found = instructors.find((i) => i.id === packagePass.instructorId);
      if (found) return found;
      return {
        id: packagePass.instructorId,
        name: packagePass.instructorName,
        nameAr: packagePass.instructorNameAr || packagePass.instructorName,
        avatar: packagePass.instructorAvatar,
        phone: packagePass.instructorPhone,
        rating: 5.0,
        reviewsCount: 0,
        vehicleModel: 'Dual-Control Vehicle',
        vehicleYear: 2024,
        transmission: studentProfile.transmission || 'automatic',
        locationArea: studentProfile.area || 'Greater Cairo',
        locationAreaAr: studentProfile.areaAr || studentProfile.area || 'القاهرة الكبرى',
        hourlyRateEgp: 350,
        bio: '',
        bioAr: '',
        verified: true,
        status: 'active',
        badges: [],
        nationalIdNumber: '',
        licenseNumber: '',
        rokhsaExpiry: '',
        criminalRecordChecked: true,
        completedLessons: packagePass.completedSessions || 0,
        passRate: 0,
        cancellationRate: 0,
        penaltyFinesTotalEgp: 0,
        rejectionCount30Days: 0,
      };
    }
    if (initialInstructor) return initialInstructor;
    const activeOne = instructors.find(
      (i) =>
        i.status === 'active' &&
        i.verified &&
        i.providerType !== 'center_driver' &&
        !i.centerId &&
        (!(studentProfile.area || studentProfile.areaAr) ||
          doesInstructorCoverArea(i, studentProfile.area, studentProfile.areaAr))
    );
    return activeOne || null;
  }, [initialInstructor, packagePass, instructors, studentProfile]);

  const sessionNumber = targetSessionNumber || (packagePass ? packagePass.completedSessions + 1 : 1);

  const isReschedule = Boolean(
    activeSession &&
    activeSession.status !== 'cancelled' &&
    (!targetSessionNumber || targetSessionNumber === 1)
  );

  // Calendar Date State (default to first upcoming day without another booked lesson)
  const today = new Date();
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    for (let offset = 1; offset <= 30; offset++) {
      const candidate = new Date();
      candidate.setDate(candidate.getDate() + offset);
      const candidateIso = formatDateToIsoDay(candidate);
      const conflict = hasSameDaySessionConflict(
        candidateIso,
        packagePass?.sessions || [],
        isReschedule ? sessionNumber : undefined
      );
      if (!conflict.hasSameDay) return candidate;
    }
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 1);
    return fallback;
  });

  // Live availability snapshot fetched from server
  const [availabilitySnapshot, setAvailabilitySnapshot] = useState<Awaited<
    ReturnType<typeof ApiService.getInstructorAvailabilitySnapshot>
  > | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !coach?.id) return;
    let active = true;
    setBookingError(null);
    ApiService.getInstructorAvailabilitySnapshot(coach.id).then((snap) => {
      if (active) setAvailabilitySnapshot(snap);
    });
    return () => {
      active = false;
    };
  }, [isOpen, coach?.id]);

  const durationMinutes = normalizeSessionDurationMinutes(
    coach?.sessionDurationMinutes ?? packagePass?.sessionDurationMinutes,
    120
  );

  // Selected Time Slot & Practice Focus
  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot-2');
  const [pickupArea, setPickupArea] = useState<string>(studentProfile.area || 'New Cairo & 5th Settlement');
  const [isConfirming, setIsConfirming] = useState<boolean>(false);

  // Month navigation helpers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Month Names
  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const monthNamesAr = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const daysOfWeekEn = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const daysOfWeekAr = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

  // Calendar Grid Generation
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
    const totalDays = lastDayOfMonth.getDate();

    // In Egypt, the week starts on Saturday (JS Sunday=0 -> Saturday=0: (day + 1) % 7)
    const startingDayIndex = (firstDayOfMonth.getDay() + 1) % 7;

    const daysArray: Array<{
      date: Date | null;
      isoDate: string;
      dayNumber: number | null;
      isPast: boolean;
      isToday: boolean;
      isOccupiedDay: boolean;
      occupiedSessionNumber?: number;
      isSelected: boolean;
      hasAvailableSlots: boolean;
      slotCount: number;
    }> = [];

    // Empty lead slots
    for (let i = 0; i < startingDayIndex; i++) {
      daysArray.push({
        date: null,
        isoDate: '',
        dayNumber: null,
        isPast: false,
        isToday: false,
        isOccupiedDay: false,
        isSelected: false,
        hasAvailableSlots: false,
        slotCount: 0,
      });
    }

    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    // Month days
    for (let d = 1; d <= totalDays; d++) {
      const thisDate = new Date(currentYear, currentMonth, d);
      const isoDate = formatDateToIsoDay(thisDate);
      const isPast = thisDate < startOfToday;
      const isToday = thisDate.getTime() === startOfToday.getTime();
      const sameDayCheck = hasSameDaySessionConflict(
        isoDate,
        packagePass?.sessions || [],
        isReschedule ? sessionNumber : undefined
      );
      const isOccupiedDay = sameDayCheck.hasSameDay;
      const isSelected =
        selectedDate &&
        thisDate.getFullYear() === selectedDate.getFullYear() &&
        thisDate.getMonth() === selectedDate.getMonth() &&
        thisDate.getDate() === selectedDate.getDate();

      const workingHoursSource = availabilitySnapshot?.workingHours?.length
        ? availabilitySnapshot.workingHours
        : coach?.workingHours;

      const candidateSlots = generateAllDailyTimeSlots(durationMinutes, false);
      const openBySchedule = workingHoursSource?.length
        ? candidateSlots.filter((ts) => isTimeSlotWithinWorkingHours(workingHoursSource, isoDate, ts)).length
        : (thisDate.getDay() === 5 ? Math.max(1, Math.floor(candidateSlots.length / 2)) : candidateSlots.length);
      const slotCount = isPast || isOccupiedDay ? 0 : openBySchedule;
      const hasAvailableSlots = slotCount > 0 && !isPast && !isOccupiedDay;

      daysArray.push({
        date: thisDate,
        isoDate,
        dayNumber: d,
        isPast,
        isToday,
        isOccupiedDay,
        occupiedSessionNumber: sameDayCheck.conflictingSessionNumber,
        isSelected: Boolean(isSelected),
        hasAvailableSlots,
        slotCount,
      });
    }

    return daysArray;
  }, [currentYear, currentMonth, selectedDate, today, packagePass, isReschedule, sessionNumber, availabilitySnapshot, coach?.workingHours, durationMinutes]);

  // Daily Time Slots
  const openTimes = useOpenTimes(coach?.id, formatDateToIsoDay(selectedDate), durationMinutes, isOpen);
  const openTimesNote = openTimesMessage(openTimes, isRtl);
  const timeSlots = useMemo(() => openTimes.times.map((t, idx) => ({ ...t, id: `slot-${idx}`, timeRange: t.label, timeRangeAr: t.label, period: t.shiftId, isAvailable: t.open })), [openTimes.times]);

  const selectedSlot =
    timeSlots.find((s) => s.id === selectedSlotId && s.isAvailable) ||
    timeSlots.find((s) => s.isAvailable);

  const selectedIsoDate = formatDateToIsoDay(selectedDate);
  const selectedDaySameDayCheck = hasSameDaySessionConflict(
    selectedIsoDate,
    packagePass?.sessions || [],
    isReschedule ? sessionNumber : undefined
  );

  // Date formatting
  const formattedSelectedDateEn = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const formattedSelectedDateAr = selectedDate.toLocaleDateString('ar-EG', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const trainerPlan = TRAINER_CURRICULUM_MILESTONES[sessionNumber] || TRAINER_CURRICULUM_MILESTONES[5];

  const handleConfirmReservation = async () => {
    if (selectedDaySameDayCheck.hasSameDay) {
      setBookingError(
        isRtl
          ? `لا يمكن حجز حصتين في نفس اليوم. الحصة #${selectedDaySameDayCheck.conflictingSessionNumber ?? ''} محجوزة بالفعل في هذا اليوم.`
          : `You cannot book two lessons on the same day. Lesson #${selectedDaySameDayCheck.conflictingSessionNumber ?? ''} is already scheduled on this day.`
      );
      return;
    }

    if (!selectedSlot) {
      setBookingError(isRtl ? 'اختر موعداً متاحاً.' : 'Choose an open time.');
      return;
    }
    setIsConfirming(true);
    setBookingError(null);
    try {
      if (isReschedule && activeSession) {
        const reschedRes = await requestRescheduleSession(
          activeSession.id,
          formattedSelectedDateEn,
          selectedSlot.timeRange,
          {
            sessionNumber,
            currentDate: activeSession.date,
            currentTime: activeSession.timeSlot,
            status: activeSession.status,
            isoDate: selectedIsoDate,
          }
        );
        if (!reschedRes.success) {
          setBookingError(
            (isRtl ? reschedRes.errorAr : reschedRes.error) ||
              (isRtl ? 'تعذر تعديل الموعد قبل الحصة بأقل من ٦ ساعات.' : 'Rescheduling is closed within 6 hours of start.')
          );
          return;
        }
        onClose();
        return;
      }

      const res = await bookNextSessionSlot({
        sessionNumber,
        date: formattedSelectedDateEn,
        isoDate: selectedIsoDate,
        time: selectedSlot.timeRange,
        pickupLocation: pickupArea,
        targetFocus: trainerPlan.titleEn,
        targetFocusAr: trainerPlan.titleAr,
      });

      if (!res.success) {
        setBookingError(
          isRtl
            ? res.errorAr || res.error || 'تعذر حجز هذا الموعد.'
            : res.error || 'Could not request this slot.'
        );
        return;
      }

      setShowBookingSuccessToast(
        isRtl
          ? `تم إرسال طلب الحصة #${sessionNumber} ليوم ${formattedSelectedDateAr} (${selectedSlot.timeRangeAr}) بانتظار تأكيد الكابتن والمركز ✓`
          : `Lesson #${sessionNumber} requested for ${formattedSelectedDateEn} (${selectedSlot.timeRange}) — awaiting coach/center confirmation ✓`
      );
      onClose();
    } finally {
      setIsConfirming(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0A1230]/60 backdrop-blur-sm overflow-y-auto"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="relative w-full max-w-xl bg-white border border-[#E4E7EF] rounded-3xl shadow-2xl overflow-hidden my-auto dm-animate-in">
        {/* Header Bar - Drevo Cobalt Hero */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between dm-herohead text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center ring-1 ring-white/25">
              <CalendarIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-black text-base leading-tight tracking-tight">
                  {isReschedule
                    ? isRtl ? 'طلب تغيير موعد الحصة' : 'Reschedule Lesson'
                    : isRtl ? 'جدول حجز مواعيد الحصص' : 'Lesson Booking Calendar'}
                </h3>
                {isReschedule && (
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#FFF4DC] text-[#7A4D00]">
                    {isRtl ? 'يتطلب موافقة الكابتن' : 'Coach Approval'}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/80 mt-0.5">
                {isRtl
                  ? `تحديد اليوم والتوقيت للحصة التدريبية رقم ${sessionNumber}`
                  : `Select Date & Time Window for Session #${sessionNumber}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
            aria-label={isRtl ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Coach Telemetry Card - Dribbble Inspired */}
        {!coach ? (
          <div className="p-6">
            <EmptyState
              icon={<Car className="w-6 h-6" />}
              title={isRtl ? 'اختر مدرباً في منطقتك أولاً' : 'Select a Coach in Your Area First'}
              description={
                isRtl
                  ? 'اختر مدرباً مستقلاً في منطقتك أو أرسل طلباً للمراكز المعتمدة ليظهر لك المدربون المتاحون.'
                  : 'Choose an independent coach in your area or send a request to local approved centers first.'
              }
            />
          </div>
        ) : (
        <>
        <div className="p-4 bg-[#F6F7FA] border-b border-[#E4E7EF] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={coach.avatar}
              name={isRtl ? coach.nameAr || coach.name : coach.name}
              size="md"
              verified
              ring
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold text-xs text-[#0A1230]">
                  {isRtl ? coach.nameAr || coach.name : coach.name}
                </span>
                <span className="text-[10px] font-bold text-[#0044FC]">
                  · {coach.transmission.toUpperCase()}
                </span>
              </div>
              <p className="text-[11px] text-[#5F6582] flex items-center gap-1 mt-0.5">
                <Car className="w-3 h-3 text-[#5F6582]" />
                <span>{coach.vehicleModel}</span>
                <span>·</span>
                <MapPin className="w-3 h-3 text-[#B42318]" />
                <span className="truncate max-w-[160px]">{isRtl ? coach.locationAreaAr : coach.locationArea}</span>
              </p>
            </div>
          </div>

          <div className="text-end shrink-0">
            <span className="text-[11px] text-[#0B8A4E] bg-[#E6F6EE] px-2.5 py-1 rounded-xl font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isRtl ? 'رصيد باقة مضمون' : 'Pre-paid Pass'}</span>
            </span>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* 1. Date Picker Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-xs text-[#0A1230] uppercase tracking-wider">
                {isRtl ? '١. اختر يوم الحصة التدريبية' : '1. Select Training Date'}
              </h4>

              {/* Month Navigator Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-lg border border-[#E4E7EF] text-[#3D4466] hover:bg-[#F0F2F7] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                </button>
                <span className="font-bold text-xs text-[#0A1230] font-mono tabular-nums min-w-[110px] text-center">
                  {isRtl ? monthNamesAr[currentMonth] : monthNamesEn[currentMonth]} {currentYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-lg border border-[#E4E7EF] text-[#3D4466] hover:bg-[#F0F2F7] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>

            {/* Calendar Days Header */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#5F6582] py-1 border-b border-[#E4E7EF]">
              {(isRtl ? daysOfWeekAr : daysOfWeekEn).map((dayName, idx) => (
                <div key={idx} className="py-0.5">
                  {dayName}
                </div>
              ))}
            </div>

            {/* Calendar Month Grid */}
            <div className="grid grid-cols-7 gap-1.5 pt-1">
              {calendarDays.map((cell, idx) => {
                if (!cell.date || cell.dayNumber === null) {
                  return <div key={`empty-${idx}`} className="h-12 rounded-xl bg-[#F6F7FA]/60" />;
                }

                const isDisabled = cell.isPast || cell.isOccupiedDay || cell.slotCount === 0;

                return (
                  <button
                    key={`day-${cell.dayNumber}`}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      setBookingError(null);
                      setSelectedDate(cell.date!);
                    }}
                    title={
                      cell.isOccupiedDay
                        ? isRtl
                          ? `محجوز بالفعل للحصة #${cell.occupiedSessionNumber ?? ''}`
                          : `Already booked for Lesson #${cell.occupiedSessionNumber ?? ''}`
                        : undefined
                    }
                    className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center p-1 text-xs transition-all relative ${
                      cell.isSelected && !isDisabled
                        ? 'bg-[#EBF0FF] border-2 border-[#0044FC] text-[#0044FC] font-black cursor-pointer shadow-xs'
                        : cell.isOccupiedDay
                        ? 'bg-[#FFF4DC] border border-[#FFB547]/50 text-[#7A4D00] cursor-not-allowed opacity-90'
                        : isDisabled
                        ? 'text-[#C9CEDB] bg-[#F6F7FA]/60 cursor-not-allowed'
                        : cell.isToday
                        ? 'bg-[#EBF0FF] text-[#0044FC] font-bold border border-[#D6E0FF] hover:bg-[#D6E0FF]/50 cursor-pointer'
                        : 'bg-white border border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]/50 hover:bg-[#F6F7FA] cursor-pointer'
                    }`}
                  >
                    <span className="font-mono tabular-nums text-xs">{cell.dayNumber}</span>

                    {cell.isOccupiedDay ? (
                      <span className="text-[9px] font-bold leading-none mt-0.5 text-[#7A4D00]">
                        {isRtl ? `حصة #${cell.occupiedSessionNumber ?? ''}` : `L#${cell.occupiedSessionNumber ?? ''}`}
                      </span>
                    ) : !isDisabled ? (
                      <span className="flex items-center gap-0.5 mt-0.5">
                        <span
                          className={`w-1 h-1 rounded-full ${
                            cell.isSelected
                              ? 'bg-[#0044FC]'
                              : cell.slotCount > 2
                              ? 'bg-[#0B8A4E]'
                              : 'bg-[#FFB547]'
                          }`}
                        />
                      </span>
                    ) : null}

                    {cell.isToday && !cell.isSelected && !cell.isOccupiedDay && (
                      <span className="absolute top-1 end-1 w-1.5 h-1.5 rounded-full bg-[#0044FC]"></span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] text-[11px] text-[#3D4466] flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-[#C27803] shrink-0" />
              <span>
                {isRtl
                  ? 'قاعدة اليوم الواحد: يُسمح بحجز حصة واحدة فقط في اليوم الواحد، ويتم تأكيد توفر المدرب قبل تثبيت الحصة التالية.'
                  : 'One-lesson-per-day policy: same-day booking is locked, and every next lesson is verified with the coach/center.'}
              </span>
            </div>

            {/* Selected Date Indicator Banner */}
            <div className="p-3 rounded-xl bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-between text-xs">
              <span className="text-[#3D4466] font-semibold">
                {isRtl ? 'اليوم المحدد للتدريب:' : 'Selected Training Day:'}
              </span>
              <span className="font-extrabold text-[#0044FC] font-mono tabular-nums">
                {isRtl ? formattedSelectedDateAr : formattedSelectedDateEn}
              </span>
            </div>
          </div>

          {/* 2. Time Slot Selection */}
          <div className="space-y-3 pt-2 border-t border-[#E4E7EF]">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-xs text-[#0A1230] uppercase tracking-wider">
                {isRtl
                  ? `٢. حدد الموعد المتاح (${formatSessionDurationLabel(durationMinutes, true)})`
                  : `2. Select Available Slot (${formatSessionDurationLabel(durationMinutes, false)})`}
              </h4>
              <span className="text-[11px] text-[#5F6582]">
                {isRtl ? 'مطابقة مع شفت عمل المدرب' : 'Synced to Coach Schedule'}
              </span>
            </div>

            {openTimesNote && (
              <button type="button" role="status" disabled={!openTimes.failed} onClick={openTimes.retry} className="text-start text-xs text-[#5F6582]">{openTimesNote}</button>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {timeSlots.map((slot) => {
                const isBlocked = slot.reason === 'taken';
                const isAvailable = slot.isAvailable && !selectedDaySameDayCheck.hasSameDay;
                const isSelected = selectedSlotId === slot.id && isAvailable;

                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => {
                      if (isAvailable) setSelectedSlotId(slot.id);
                    }}
                    className={`min-h-[56px] p-3 rounded-2xl border-2 text-start transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] cursor-pointer shadow-xs'
                        : isBlocked
                        ? 'bg-[#FFF4DC] border-[#FFB547]/50 text-[#7A4D00] cursor-not-allowed opacity-90'
                        : !isAvailable
                        ? 'bg-[#F0F2F7] border-[#E4E7EF] text-[#5F6582] cursor-not-allowed opacity-70'
                        : 'bg-white border-[#E4E7EF] hover:border-[#0044FC]/50 text-[#3D4466] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#0044FC] text-white'
                            : isBlocked
                            ? 'bg-[#FFB547]/30 text-[#7A4D00]'
                            : 'bg-[#F0F2F7] text-[#5F6582]'
                        }`}
                      >
                        {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <span className={`font-mono tabular-nums font-bold text-xs block ${isSelected ? 'text-[#0044FC]' : 'text-[#0A1230]'}`}>
                          {isRtl ? slot.timeRangeAr : slot.timeRange}
                        </span>
                        <span className="text-[11px] text-[#5F6582] flex items-center gap-1 mt-0.5">
                          {isBlocked ? (
                            <span className="text-[#7A4D00] font-bold">
                              {isRtl ? 'محجوز / قيد التأكيد' : 'Booked / Held'}
                            </span>
                          ) : isAvailable ? (
                            <span className="text-[#0B8A4E] font-semibold">
                              {isRtl ? 'متاح ضمن جدول المدرب' : 'Within coach working hours'}
                            </span>
                          ) : (
                            <span className="text-[#B42318]">{slot.open ? (isRtl ? 'لديك حصة في هذا اليوم' : 'You have a lesson this day') : closedTimeText(slot, isRtl)}</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'border-[#0044FC] bg-[#0044FC] text-white'
                          : isBlocked
                          ? 'border-[#FFB547] bg-[#FFF4DC] text-[#7A4D00]'
                          : 'border-[#C9CEDB] bg-white'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="w-3 h-3" />
                      ) : isBlocked ? (
                        <Lock className="w-2.5 h-2.5" />
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Trainer Determined Curriculum Plan - STUDENT DOES NOT DECIDE, TRAINER SETS PLAN */}
          <div className="space-y-3 pt-2 border-t border-[#E4E7EF]">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-xs text-[#0A1230] uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#0044FC]" />
                <span>{isRtl ? '٣. خطة التدريب المقررة من الكابتن' : '3. Trainer-Mandated Lesson Plan'}</span>
              </h4>
              <span className="text-[#0044FC] font-bold text-[10px]">
                {isRtl ? 'محددة من المدرب' : 'Trainer Assigned'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F7FA] border border-[#D6E0FF] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono tabular-nums font-bold text-[#0044FC] uppercase tracking-wider block">
                    {isRtl ? `المنهج التدريبي المعتمد - الحصة رقم #${sessionNumber}` : `Official Syllabus - Session #${sessionNumber}`}
                  </span>
                  <h5 className="font-extrabold text-sm text-[#0A1230] mt-0.5">
                    {isRtl ? trainerPlan.titleAr : trainerPlan.titleEn}
                  </h5>
                </div>
                <div className="w-8 h-8 rounded-xl bg-[#0044FC] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Award className="w-4 h-4" />
                </div>
              </div>

              {/* Skills Checklist Set by Trainer */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-bold text-[#3D4466] block">
                  {isRtl ? 'المهارات المخطط إتقانها خلال الحصة:' : 'Target Skills Prescribed by Coach:'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(isRtl ? trainerPlan.skillsAr : trainerPlan.skillsEn).map((skill, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-2 rounded-xl bg-white border border-[#E4E7EF] flex items-center gap-2 text-xs text-[#0A1230]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                      <span className="font-medium text-[11px] leading-tight">{skill}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#E4E7EF] flex items-center justify-between text-[11px] text-[#3D4466]">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0044FC]" />
                  <span>{isRtl ? trainerPlan.moroorCriteriaAr : trainerPlan.moroorCriteriaEn}</span>
                </span>
              </div>
            </div>
            <p className="text-[10px] text-[#5F6582]">
              {isRtl
                ? 'ملاحظة: يقوم الكابتن المعتمد بوضع خطة كل حصة طبقاً لتقدمك ومعايير اختبار المرور، ويطلع عليها الطالب للاستعداد المسبق.'
                : 'Note: The certified instructor dictates the lesson curriculum to ensure official Moroor test readiness. The student reviews and prepares.'}
            </p>
          </div>

          {/* 4. Pickup Location Confirmation & Map Preview */}
          <div className="space-y-3 pt-2 border-t border-[#E4E7EF]">
            <label className="block text-xs font-extrabold text-[#0A1230]">
              {isRtl ? 'نقطة الانطلاق ومكان لقاء الكابتن:' : 'Pickup & Meeting Point:'}
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#0044FC] absolute start-3.5 top-3.5" />
              <input
                type="text"
                value={pickupArea}
                onChange={(e) => setPickupArea(e.target.value)}
                placeholder={isRtl ? 'مثال: شارع التسعين الجنوبي، التجمع الخامس' : 'e.g. South 90th St, New Cairo'}
                className="w-full min-h-[44px] ps-10 pe-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-xs font-semibold text-[#0A1230] focus:bg-white focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
              />
            </div>
            {(coach?.coordinates || (typeof coach?.lat === 'number' && typeof coach?.lng === 'number')) && (
              <MapComponent
                centerName={isRtl ? coach.nameAr || coach.name : coach.name}
                address={pickupArea || (isRtl ? coach.locationAreaAr : coach.locationArea)}
                coordinates={
                  coach.coordinates ||
                  (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                    ? { lat: coach.lat, lng: coach.lng }
                    : undefined)
                }
                points={coach.points}
                heightClassName="h-[160px]"
                zoom={13}
                isRtl={isRtl}
              />
            )}
          </div>
        </div>

        {bookingError && (
          <div className="mx-5 mb-3 p-3 rounded-xl bg-[#FDECEA] border border-[#B42318]/20 text-xs font-semibold text-[#B42318]">
            {bookingError}
          </div>
        )}

        {/* Footer Actions */}
        <div className="p-4 bg-[#F6F7FA] border-t border-[#E4E7EF] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#3D4466] w-full sm:w-auto">
            <ShieldCheck className="w-4 h-4 text-[#0B8A4E] shrink-0" />
            <span>
              {isReschedule
                ? isRtl ? 'طلب التغيير مجاني بالكامل' : 'Free Reschedule'
                : isRtl ? 'يُرسل للكابتن/المركز لتأكيد التوفر' : 'Sent to coach/center to confirm'}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white border border-[#E4E7EF] hover:bg-[#F0F2F7] text-[#3D4466] text-xs font-bold transition-colors cursor-pointer"
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={isConfirming || selectedDaySameDayCheck.hasSameDay}
              onClick={handleConfirmReservation}
              className="min-h-[44px] flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm dm-press transition-all cursor-pointer disabled:bg-[#C9CEDB] disabled:cursor-not-allowed"
            >
              {isConfirming ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  <span>{isRtl ? 'جاري المعالجة...' : 'Processing...'}</span>
                </>
              ) : isReschedule ? (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    {isRtl ? 'إرسال طلب التغيير للكابتن' : 'Send Reschedule Request to Coach'}
                  </span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>
                    {isRtl ? 'طلب وتأكيد الموعد' : 'Request Lesson Slot'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
};
