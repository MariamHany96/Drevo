import { openTimesMessage, useOpenTimes } from '../../core/client/useOpenTimes';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  Car,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import type { Instructor } from '../../core/types';
import { doesInstructorCoverArea } from '../../core/booking/matchingAlgorithm';
import { ApiService } from '../../core/api/apiService';
import {
  formatDateToIsoDay,
  hasSameDaySessionConflict,
} from '../../core/booking/bookingEngine';
import {
  isTimeSlotWithinWorkingHours,
} from '../../core/booking/shiftSchedule';
import {
  formatSessionDurationLabel,
  generateAllDailyTimeSlots,
  normalizeSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { Avatar } from '../../components/Avatar';
import { MapViewCard } from '../../components/MapViewCard';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface InteractiveBookingCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetSessionNumber?: number;
  initialInstructor?: Instructor | null;
}

const TRAINER_CURRICULUM_MILESTONES: Record<
  number,
  {
    titleEn: string;
    titleAr: string;
    skillsEn: string[];
    skillsAr: string[];
    moroorCriteriaEn: string;
    moroorCriteriaAr: string;
  }
> = {
  1: {
    titleEn: 'Cockpit Ergonomics, Mirror Alignment & Gentle Pedal Modulation',
    titleAr: 'وضعية المقعد والمرايا ومسح النقاط العمياء والفرملة التدريجية',
    skillsEn: [
      'Driver posture & mirror blind spots',
      'Smooth accelerator control',
      'Gentle progressive braking',
    ],
    skillsAr: [
      'وضعية المقعد ومسح النقاط العمياء بالمرايا',
      'التحكم السلس في دواسة البنزين',
      'الفرملة التدريجية المتزنة',
    ],
    moroorCriteriaEn: 'Ministry of Interior cockpit safety readiness',
    moroorCriteriaAr: 'بروتوكول السلامة المعتمد من الإدارة العامة للمرور',
  },
  2: {
    titleEn: 'Cairo Lane Discipline & Turning Dynamics',
    titleAr: 'التمركز في الحارة المرورية وضبط السرعة والانعطاف الهادئ',
    skillsEn: [
      'Lane keeping without drifting',
      'Turn signal timing & checks',
      'Steering wheel hand-over-hand technique',
    ],
    skillsAr: [
      'الالتزام بالحارة المرورية دون انحراف',
      'توقيت إشارات الانعطاف ومسح الطريق',
      'حركات المقود المتقاطعة السلسة',
    ],
    moroorCriteriaEn: 'Precision lane discipline on secondary Cairo streets',
    moroorCriteriaAr: 'معايير التمركز والمسافات البينية في الشوارع الحضرية',
  },
  3: {
    titleEn: 'Cairo Roundabouts & Ring Road Merging',
    titleAr: 'الميادين الكبرى والدورانات الحرة (الصواني) والدمج على المحاور',
    skillsEn: [
      'Right-of-way yield etiquette',
      'Navigating multi-lane roundabouts',
      'Acceleration ramp merging',
    ],
    skillsAr: [
      'أولويات المرور وإعطاء حق الطريق',
      'دخول وخروج الميادين متعددة الحارات',
      'التسارع والدمج على المحاور السريعة',
    ],
    moroorCriteriaEn: 'Heavy traffic roundabout safety standard',
    moroorCriteriaAr: 'تقييم اجتياز ميادين القاهرة الحرة تحت ضغط السير',
  },
  4: {
    titleEn: 'Parallel Parking & Tight Reversing',
    titleAr: 'فنون الركن الموازي والرجوع في الأماكن والمسارات الضيقة',
    skillsEn: [
      '45-degree angle curb entry',
      'Reverse camera & mirror alignment',
      'Tight obstacle clearance',
    ],
    skillsAr: [
      'الركن بزاوية ٤٥ درجة بين سيارتين',
      'الاعتماد على المرايا لتقدير الأبعاد',
      'الرجوع في مسار ضيق دون لمس الأرصفة',
    ],
    moroorCriteriaEn: 'Moroor electronic sensor parking gate test',
    moroorCriteriaAr: 'اختبار ركن المرور الإلكتروني والحساسات الرقمية',
  },
  5: {
    titleEn: 'Moroor S-Track Mock & License Certification',
    titleAr: 'محاكاة اختبار المرور العملي على قمع الاختبار والحساسات الرقمية',
    skillsEn: [
      'Computerized track obstacle navigation',
      'Zero foot-tap hill start',
      'Emergency stop on sensor mark',
    ],
    skillsAr: [
      'اجتياز المسار المتعرج بين الأقماع دون لمس',
      'الانطلاق على مطلع دون رجوع للخلف',
      'التوقف الطارئ التام عند علامة المرور',
    ],
    moroorCriteriaEn: 'Official computerized Moroor exam qualification',
    moroorCriteriaAr: 'التأهيل النهائي المعتمد لاختبار المرور العملي',
  },
};

const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTH_NAMES_AR = [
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
const DAYS_OF_WEEK_EN = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DAYS_OF_WEEK_AR = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

function formatSafeDateLabel(d: Date, isRtl: boolean): string {
  try {
    return d.toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
      weekday: 'long',
      month: isRtl ? 'long' : 'short',
      day: 'numeric',
    });
  } catch {
    const mName = isRtl ? MONTH_NAMES_AR[d.getMonth()] : MONTH_NAMES_EN[d.getMonth()];
    return `${mName} ${d.getDate()}`;
  }
}

export const InteractiveBookingCalendarModal: React.FC<
  InteractiveBookingCalendarModalProps
> = ({ isOpen, onClose, targetSessionNumber, initialInstructor }) => {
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

  const sessionNumber =
    targetSessionNumber || (packagePass ? packagePass.completedSessions + 1 : 1);

  const isReschedule = Boolean(
    activeSession &&
      activeSession.status !== 'cancelled' &&
      (!targetSessionNumber || targetSessionNumber === 1)
  );

  const today = new Date();
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth());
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

  const [availabilitySnapshot, setAvailabilitySnapshot] = useState<Awaited<
    ReturnType<typeof ApiService.getInstructorAvailabilitySnapshot>
  > | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !coach?.id) return;
    let active = true;
    setBookingError(null);
    ApiService.getInstructorAvailabilitySnapshot(coach.id)
      .then((snap) => {
        if (active) setAvailabilitySnapshot(snap);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, coach?.id]);

  const durationMinutes = normalizeSessionDurationMinutes(
    coach?.sessionDurationMinutes ?? packagePass?.sessionDurationMinutes,
    120
  );

  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot-2');
  const [pickupArea, setPickupArea] = useState<string>(
    studentProfile.area || 'New Cairo & 5th Settlement'
  );
  const [isConfirming, setIsConfirming] = useState<boolean>(false);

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

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
    const totalDays = lastDayOfMonth.getDate();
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
      slotCount: number;
    }> = [];

    for (let i = 0; i < startingDayIndex; i++) {
      daysArray.push({
        date: null,
        isoDate: '',
        dayNumber: null,
        isPast: false,
        isToday: false,
        isOccupiedDay: false,
        isSelected: false,
        slotCount: 0,
      });
    }

    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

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
        ? candidateSlots.filter((ts) =>
            isTimeSlotWithinWorkingHours(workingHoursSource, isoDate, ts)
          ).length
        : thisDate.getDay() === 5
        ? Math.max(1, Math.floor(candidateSlots.length / 2))
        : candidateSlots.length;
      const slotCount = isPast || isOccupiedDay ? 0 : openBySchedule;

      daysArray.push({
        date: thisDate,
        isoDate,
        dayNumber: d,
        isPast,
        isToday,
        isOccupiedDay,
        occupiedSessionNumber: sameDayCheck.conflictingSessionNumber,
        isSelected: Boolean(isSelected),
        slotCount,
      });
    }

    return daysArray;
  }, [
    currentYear,
    currentMonth,
    selectedDate,
    packagePass,
    isReschedule,
    sessionNumber,
    availabilitySnapshot,
    coach?.workingHours,
    durationMinutes,
  ]);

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

  const formattedSelectedDateEn = formatSafeDateLabel(selectedDate, false);
  const formattedSelectedDateAr = formatSafeDateLabel(selectedDate, true);

  const trainerPlan =
    TRAINER_CURRICULUM_MILESTONES[sessionNumber] || TRAINER_CURRICULUM_MILESTONES[5];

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
              (isRtl
                ? 'تعذر تعديل الموعد قبل الحصة بأقل من ٦ ساعات.'
                : 'Rescheduling is closed within 6 hours of start.')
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

      triggerHaptic('success');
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
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable accessibilityRole="button" style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          {/* Header Bar - Drevo Cobalt Hero */}
          <View style={[styles.header, rtlRow(isRtl)]}>
            <View style={[styles.headerLeft, rtlRow(isRtl)]}>
              <View style={styles.headerIconBox}>
                <CalendarIcon size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={[styles.headerTitleRow, rtlRow(isRtl)]}>
                  <Text style={[styles.headerTitle, rtlText(isRtl)]}>
                    {isReschedule
                      ? isRtl
                        ? 'طلب تغيير موعد الحصة'
                        : 'Reschedule Lesson'
                      : isRtl
                      ? 'جدول حجز مواعيد الحصص'
                      : 'Lesson Booking Calendar'}
                  </Text>
                  {isReschedule ? (
                    <View style={styles.approvalPill}>
                      <Text style={styles.approvalPillText}>
                        {isRtl ? 'يتطلب موافقة الكابتن' : 'Coach Approval'}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.headerSub, rtlText(isRtl)]}>
                  {isRtl
                    ? `تحديد اليوم والتوقيت للحصة التدريبية رقم ${sessionNumber}`
                    : `Select Date & Time Window for Session #${sessionNumber}`}
                </Text>
              </View>
            </View>
            <TouchableOpacity accessibilityRole="button" activeOpacity={0.75} onPress={onClose} style={styles.closeBtn}>
              <X size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {!coach ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <Car size={24} color={DREVO_COLORS.cobalt} />
              </View>
              <Text style={styles.emptyTitle}>
                {isRtl ? 'اختر مدرباً في منطقتك أولاً' : 'Select a Coach in Your Area First'}
              </Text>
              <Text style={styles.emptyDesc}>
                {isRtl
                  ? 'اختر مدرباً مستقلاً في منطقتك أو أرسل طلباً للمراكز المعتمدة ليظهر لك المدربون المتاحون.'
                  : 'Choose an independent coach in your area or send a request to local approved centers first.'}
              </Text>
            </View>
          ) : (
            <>
              {/* Coach Telemetry Strip */}
              <View style={[styles.coachStrip, rtlRow(isRtl)]}>
                <View style={[styles.coachStripLeft, rtlRow(isRtl)]}>
                  <Avatar
                    src={coach.avatar}
                    name={isRtl ? coach.nameAr || coach.name : coach.name}
                    size="md"
                    verified
                    ring
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={[styles.coachNameRow, rtlRow(isRtl)]}>
                      <Text style={styles.coachName} numberOfLines={1}>
                        {isRtl ? coach.nameAr || coach.name : coach.name}
                      </Text>
                      <Text style={styles.coachGear}>· {coach.transmission.toUpperCase()}</Text>
                    </View>
                    <View style={[styles.coachMetaRow, rtlRow(isRtl)]}>
                      <Car size={12} color={DREVO_COLORS.inkMuted} />
                      <Text style={styles.coachMetaText}>{coach.vehicleModel}</Text>
                      <Text style={styles.coachMetaText}>·</Text>
                      <MapPin size={12} color={DREVO_COLORS.crimson} />
                      <Text style={styles.coachMetaText} numberOfLines={1}>
                        {isRtl ? coach.locationAreaAr : coach.locationArea}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.prepaidBadge, rtlRow(isRtl)]}>
                  <ShieldCheck size={13} color={DREVO_COLORS.emeraldBright} />
                  <Text style={styles.prepaidBadgeText}>
                    {isRtl ? 'رصيد مضمون' : 'Pre-paid Pass'}
                  </Text>
                </View>
              </View>

              {/* Scrollable Calendar & Slots Body */}
              <ScrollView
                style={styles.bodyScroll}
                contentContainerStyle={styles.bodyContent}
                showsVerticalScrollIndicator={false}
              >
                {/* 1. Date Picker Section */}
                <View style={{ gap: 10 }}>
                  <View style={[styles.sectionTopRow, rtlRow(isRtl)]}>
                    <Text style={[styles.sectionKicker, rtlText(isRtl)]}>
                      {isRtl ? '١. اختر يوم الحصة التدريبية' : '1. Select Training Date'}
                    </Text>

                    <View style={[styles.monthNav, rtlRow(isRtl)]}>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={handlePrevMonth}
                        style={styles.monthArrowBtn}
                      >
                        <View style={rtlFlip(isRtl)}>
                          <ChevronLeft size={16} color={DREVO_COLORS.inkSecondary} />
                        </View>
                      </TouchableOpacity>
                      <Text style={[styles.monthLabel, styles.tabular]}>
                        {isRtl ? MONTH_NAMES_AR[currentMonth] : MONTH_NAMES_EN[currentMonth]}{' '}
                        {currentYear}
                      </Text>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={handleNextMonth}
                        style={styles.monthArrowBtn}
                      >
                        <View style={rtlFlip(isRtl)}>
                          <ChevronRight size={16} color={DREVO_COLORS.inkSecondary} />
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={[styles.weekHeaderRow, rtlRow(isRtl)]}>
                    {(isRtl ? DAYS_OF_WEEK_AR : DAYS_OF_WEEK_EN).map((dayName, idx) => (
                      <Text key={idx} style={styles.weekHeaderDay}>
                        {dayName}
                      </Text>
                    ))}
                  </View>

                  <View style={[styles.calendarGrid, rtlRow(isRtl)]}>
                    {calendarDays.map((cell, idx) => {
                      if (!cell.date || cell.dayNumber === null) {
                        return <View key={`empty-${idx}`} style={styles.dayCellEmpty} />;
                      }
                      const isDisabled =
                        cell.isPast || cell.isOccupiedDay || cell.slotCount === 0;

                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={`day-${cell.dayNumber}`}
                          activeOpacity={0.8}
                          disabled={isDisabled}
                          onPress={() => {
                            triggerHaptic('light');
                            setBookingError(null);
                            setSelectedDate(cell.date!);
                          }}
                          style={[
                            styles.dayCell,
                            cell.isSelected && !isDisabled
                              ? styles.dayCellSelected
                              : cell.isOccupiedDay
                              ? styles.dayCellOccupied
                              : isDisabled
                              ? styles.dayCellDisabled
                              : cell.isToday
                              ? styles.dayCellToday
                              : styles.dayCellIdle,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayCellNum,
                              styles.tabular,
                              {
                                color:
                                  cell.isSelected && !isDisabled
                                    ? DREVO_COLORS.cobalt
                                    : cell.isOccupiedDay
                                    ? DREVO_COLORS.amberTextDeep
                                    : isDisabled
                                    ? DREVO_COLORS.borderStrong
                                    : cell.isToday
                                    ? DREVO_COLORS.cobalt
                                    : DREVO_COLORS.inkSecondary,
                              },
                            ]}
                          >
                            {cell.dayNumber}
                          </Text>

                          {cell.isOccupiedDay ? (
                            <Text style={styles.dayCellTag}>
                              {isRtl
                                ? `ح#${cell.occupiedSessionNumber ?? ''}`
                                : `L#${cell.occupiedSessionNumber ?? ''}`}
                            </Text>
                          ) : !isDisabled ? (
                            <View
                              style={[
                                styles.dayDot,
                                {
                                  backgroundColor: cell.isSelected
                                    ? DREVO_COLORS.cobalt
                                    : cell.slotCount > 2
                                    ? DREVO_COLORS.emeraldBright
                                    : DREVO_COLORS.amber,
                                },
                              ]}
                            />
                          ) : null}
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={[styles.policyNoteBox, rtlRow(isRtl)]}>
                    <AlertCircle size={14} color={DREVO_COLORS.amberIcon} />
                    <Text style={[styles.policyNoteText, rtlText(isRtl)]}>
                      {isRtl
                        ? 'قاعدة اليوم الواحد: يُسمح بحجز حصة واحدة فقط في اليوم الواحد، ويتم تأكيد توفر المدرب قبل تثبيت الحصة التالية.'
                        : 'One-lesson-per-day policy: same-day booking is locked, and every next lesson is verified with the coach/center.'}
                    </Text>
                  </View>

                  <View style={[styles.selectedDayBanner, rtlRow(isRtl)]}>
                    <Text style={styles.selectedDayLabel}>
                      {isRtl ? 'اليوم المحدد للتدريب:' : 'Selected Training Day:'}
                    </Text>
                    <Text style={[styles.selectedDayVal, styles.tabular]}>
                      {isRtl ? formattedSelectedDateAr : formattedSelectedDateEn}
                    </Text>
                  </View>
                </View>

                {/* 2. Time Slot Selection */}
                <View style={styles.sectionDividerTop}>
                  <View style={[styles.sectionTopRow, rtlRow(isRtl)]}>
                    <Text style={[styles.sectionKicker, rtlText(isRtl)]}>
                      {isRtl
                        ? `٢. حدد الموعد المتاح (${formatSessionDurationLabel(durationMinutes, true)})`
                        : `2. Select Available Slot (${formatSessionDurationLabel(durationMinutes, false)})`}
                    </Text>
                    <Text style={styles.syncLabel}>
                      {isRtl ? 'مطابقة مع شفت المدرب' : 'Synced to Coach Schedule'}
                    </Text>
                  </View>

                  {openTimesNote ? (
                  <TouchableOpacity accessibilityRole="button" disabled={!openTimes.failed} onPress={openTimes.retry}>
                    <Text style={[{ fontSize: 12, color: DREVO_COLORS.muted }, rtlText(isRtl)]}>{openTimesNote}</Text>
                  </TouchableOpacity>
                ) : null}
                <View style={{ gap: 8 }}>
                    {timeSlots.map((slot) => {
                      const isBlocked = slot.reason === 'taken';
                      const isAvailable = slot.isAvailable && !selectedDaySameDayCheck.hasSameDay;
                      const isSelected = selectedSlotId === slot.id && isAvailable;

                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={slot.id}
                          activeOpacity={0.85}
                          disabled={!isAvailable}
                          onPress={() => {
                            if (isAvailable) {
                              triggerHaptic('light');
                              setSelectedSlotId(slot.id);
                            }
                          }}
                          style={[
                            styles.slotOptionCard,
                            rtlRow(isRtl),
                            isSelected
                              ? styles.slotOptionSelected
                              : isBlocked
                              ? styles.slotOptionBlocked
                              : !isAvailable
                              ? styles.slotOptionUnavailable
                              : styles.slotOptionIdle,
                          ]}
                        >
                          <View style={[styles.slotOptionLeft, rtlRow(isRtl)]}>
                            <View
                              style={[
                                styles.slotIconBox,
                                isSelected
                                  ? { backgroundColor: DREVO_COLORS.cobalt }
                                  : isBlocked
                                  ? { backgroundColor: DREVO_COLORS.amberSoft }
                                  : { backgroundColor: DREVO_COLORS.surfaceMuted },
                              ]}
                            >
                              {isBlocked ? (
                                <Lock size={14} color={DREVO_COLORS.amberTextDeep} />
                              ) : (
                                <Clock
                                  size={14}
                                  color={isSelected ? '#FFFFFF' : DREVO_COLORS.inkMuted}
                                />
                              )}
                            </View>
                            <View>
                              <Text
                                style={[
                                  styles.slotTimeLabel,
                                  styles.tabular,
                                  {
                                    color: isSelected
                                      ? DREVO_COLORS.cobalt
                                      : DREVO_COLORS.ink,
                                  },
                                ]}
                              >
                                {isRtl ? slot.timeRangeAr : slot.timeRange}
                              </Text>
                              <Text style={styles.slotSubStatus}>
                                {isBlocked
                                  ? isRtl
                                    ? 'محجوز / قيد التأكيد'
                                    : 'Booked / Held'
                                  : isAvailable
                                  ? isRtl
                                    ? 'متاح ضمن جدول المدرب'
                                    : 'Within coach working hours'
                                  : isRtl
                                  ? 'غير متاح'
                                  : 'Unavailable'}
                              </Text>
                            </View>
                          </View>

                          <View
                            style={[
                              styles.slotRadio,
                              isSelected
                                ? {
                                    borderColor: DREVO_COLORS.cobalt,
                                    backgroundColor: DREVO_COLORS.cobalt,
                                  }
                                : isBlocked
                                ? {
                                    borderColor: DREVO_COLORS.amber,
                                    backgroundColor: DREVO_COLORS.amberSoft,
                                  }
                                : {
                                    borderColor: DREVO_COLORS.borderStrong,
                                    backgroundColor: '#FFFFFF',
                                  },
                            ]}
                          >
                            {isSelected ? (
                              <Check size={12} color="#FFFFFF" />
                            ) : isBlocked ? (
                              <Lock size={10} color={DREVO_COLORS.amberTextDeep} />
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* 3. Trainer Mandated Lesson Plan */}
                <View style={styles.sectionDividerTop}>
                  <View style={[styles.sectionTopRow, rtlRow(isRtl)]}>
                    <View style={[styles.kickerWithIcon, rtlRow(isRtl)]}>
                      <BookOpen size={15} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.sectionKicker, rtlText(isRtl)]}>
                        {isRtl ? '٣. خطة التدريب المقررة من الكابتن' : '3. Trainer-Mandated Lesson Plan'}
                      </Text>
                    </View>
                    <Text style={styles.trainerAssignedTag}>
                      {isRtl ? 'محددة من المدرب' : 'Trainer Assigned'}
                    </Text>
                  </View>

                  <View style={styles.syllabusCard}>
                    <View style={[styles.syllabusTop, rtlRow(isRtl)]}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.syllabusKicker, styles.tabular, rtlText(isRtl)]}>
                          {isRtl
                            ? `المنهج التدريبي المعتمد - الحصة رقم #${sessionNumber}`
                            : `Official Syllabus - Session #${sessionNumber}`}
                        </Text>
                        <Text style={[styles.syllabusTitle, rtlText(isRtl)]}>
                          {isRtl ? trainerPlan.titleAr : trainerPlan.titleEn}
                        </Text>
                      </View>
                      <View style={styles.awardBox}>
                        <Award size={16} color="#FFFFFF" />
                      </View>
                    </View>

                    <Text style={[styles.skillsPlanLabel, rtlText(isRtl)]}>
                      {isRtl
                        ? 'المهارات المخطط إتقانها خلال الحصة:'
                        : 'Target Skills Prescribed by Coach:'}
                    </Text>

                    <View style={{ gap: 6 }}>
                      {(isRtl ? trainerPlan.skillsAr : trainerPlan.skillsEn).map(
                        (skill, sIdx) => (
                          <View key={sIdx} style={[styles.targetSkillChip, rtlRow(isRtl)]}>
                            <CheckCircle2 size={14} color={DREVO_COLORS.cobalt} />
                            <Text style={[styles.targetSkillText, rtlText(isRtl)]}>
                              {skill}
                            </Text>
                          </View>
                        )
                      )}
                    </View>

                    <View style={[styles.moroorRow, rtlRow(isRtl)]}>
                      <ShieldCheck size={14} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.moroorText, rtlText(isRtl)]}>
                        {isRtl ? trainerPlan.moroorCriteriaAr : trainerPlan.moroorCriteriaEn}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* 4. Pickup Location & Map */}
                <View style={styles.sectionDividerTop}>
                  <Text style={[styles.pickupInputLabel, rtlText(isRtl)]}>
                    {isRtl ? 'نقطة الانطلاق ومكان لقاء الكابتن:' : 'Pickup & Meeting Point:'}
                  </Text>
                  <View style={[styles.pickupInputBox, rtlRow(isRtl)]}>
                    <MapPin size={16} color={DREVO_COLORS.cobalt} />
                    <TextInput
                      value={pickupArea}
                      onChangeText={setPickupArea}
                      placeholder={
                        isRtl
                          ? 'مثال: شارع التسعين الجنوبي، التجمع الخامس'
                          : 'e.g. South 90th St, New Cairo'
                      }
                      placeholderTextColor="#6B7189"
                      style={[styles.pickupInputField, rtlText(isRtl)]}
                    />
                  </View>

                  {coach?.coordinates ||
                  (typeof coach?.lat === 'number' && typeof coach?.lng === 'number') ? (
                    <MapViewCard
                      centerName={isRtl ? coach.nameAr || coach.name : coach.name}
                      address={
                        pickupArea || (isRtl ? coach.locationAreaAr : coach.locationArea)
                      }
                      coordinates={
                        coach.coordinates ||
                        (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                          ? { lat: coach.lat, lng: coach.lng }
                          : undefined)
                      }
                      points={coach.points}
                      height={160}
                      isRtl={isRtl}
                    />
                  ) : null}
                </View>
              </ScrollView>

              {bookingError ? (
                <View style={styles.errorBanner}>
                  <Text style={[styles.errorText, rtlText(isRtl)]}>{bookingError}</Text>
                </View>
              ) : null}

              {/* Footer */}
              <View style={styles.footer}>
                <View style={[styles.footerNoteRow, rtlRow(isRtl)]}>
                  <ShieldCheck size={15} color={DREVO_COLORS.emeraldBright} />
                  <Text style={styles.footerNoteText}>
                    {isReschedule
                      ? isRtl
                        ? 'طلب التغيير مجاني بالكامل'
                        : 'Free Reschedule'
                      : isRtl
                      ? 'يُرسل للكابتن/المركز لتأكيد التوفر'
                      : 'Sent to coach/center to confirm'}
                  </Text>
                </View>

                <View style={[styles.footerBtnsRow, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={onClose}
                    style={styles.cancelBtn}
                  >
                    <Text style={styles.cancelBtnText}>{isRtl ? 'إلغاء' : 'Cancel'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    disabled={isConfirming || selectedDaySameDayCheck.hasSameDay}
                    onPress={handleConfirmReservation}
                    style={[
                      styles.confirmBtn,
                      rtlRow(isRtl),
                      (isConfirming || selectedDaySameDayCheck.hasSameDay) && {
                        backgroundColor: DREVO_COLORS.borderStrong,
                      },
                    ]}
                  >
                    {isConfirming ? (
                      <>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.confirmBtnText}>
                          {isRtl ? 'جاري المعالجة...' : 'Processing...'}
                        </Text>
                      </>
                    ) : isReschedule ? (
                      <>
                        <Send size={15} color="#FFFFFF" />
                        <Text style={styles.confirmBtnText}>
                          {isRtl
                            ? 'إرسال طلب التغيير للكابتن'
                            : 'Send Reschedule Request to Coach'}
                        </Text>
                      </>
                    ) : (
                      <>
                        <Check size={15} color="#FFFFFF" />
                        <Text style={styles.confirmBtnText}>
                          {isRtl ? 'طلب وتأكيد الموعد' : 'Request Lesson Slot'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 18, 48, 0.6)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    maxHeight: '94%',
    backgroundColor: DREVO_COLORS.surface,
    borderTopLeftRadius: DREVO_RADII.sheetTop,
    borderTopRightRadius: DREVO_RADII.sheetTop,
    overflow: 'hidden',
    ...DREVO_SHADOWS.card,
  },
  header: {
    backgroundColor: DREVO_COLORS.cobalt,
    paddingHorizontal: 18,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 12,
  },
  headerIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  approvalPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.amberSoft,
  },
  approvalPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.amberTextDeep,
  },
  headerSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  coachStrip: {
    padding: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  coachStripLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 10,
  },
  coachNameRow: {
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  coachName: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  coachGear: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  coachMetaRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  coachMetaText: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  prepaidBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    alignItems: 'center',
    gap: 4,
  },
  prepaidBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
  bodyScroll: {
    maxHeight: 440,
  },
  bodyContent: {
    padding: 18,
    gap: 20,
  },
  sectionTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionKicker: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  kickerWithIcon: {
    alignItems: 'center',
    gap: 6,
  },
  monthNav: {
    alignItems: 'center',
    gap: 8,
  },
  monthArrowBtn: {
    padding: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.surface,
  },
  monthLabel: {
    minWidth: 102,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  weekHeaderRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
  },
  weekHeaderDay: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  calendarGrid: {
    flexWrap: 'wrap',
    gap: 4,
  },
  dayCellEmpty: {
    width: '13.2%',
    height: 46,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.canvas,
  },
  dayCell: {
    width: '13.2%',
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayCellSelected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 2,
    borderColor: DREVO_COLORS.cobalt,
  },
  dayCellOccupied: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
  },
  dayCellDisabled: {
    backgroundColor: DREVO_COLORS.canvas,
  },
  dayCellToday: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  dayCellIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  dayCellNum: {
    fontSize: 12,
    fontWeight: '700',
    ...DREVO_TYPE.mono,
  },
  dayCellTag: {
    fontSize: 8,
    fontWeight: '800',
    color: DREVO_COLORS.amberTextDeep,
  },
  dayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  policyNoteBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  policyNoteText: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  selectedDayBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectedDayLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  selectedDayVal: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  sectionDividerTop: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    gap: 10,
  },
  syncLabel: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  slotOptionCard: {
    minHeight: 56,
    padding: 12,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  slotOptionSelected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  slotOptionBlocked: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderColor: DREVO_COLORS.amberBorder,
  },
  slotOptionUnavailable: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderColor: DREVO_COLORS.border,
    opacity: 0.7,
  },
  slotOptionIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  slotOptionLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 10,
  },
  slotIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotTimeLabel: {
    fontSize: 12,
    fontWeight: '700',
    ...DREVO_TYPE.mono,
  },
  slotSubStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  slotRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trainerAssignedTag: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  syllabusCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 10,
  },
  syllabusTop: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  syllabusKicker: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  syllabusTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    marginTop: 2,
  },
  awardBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skillsPlanLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  targetSkillChip: {
    padding: 9,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  targetSkillText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  moroorRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 6,
  },
  moroorText: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  pickupInputLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pickupInputBox: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    gap: 8,
  },
  pickupInputField: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  errorBanner: {
    marginHorizontal: 18,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    gap: 10,
  },
  footerNoteRow: {
    alignItems: 'center',
    gap: 6,
  },
  footerNoteText: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
  },
  footerBtnsRow: {
    alignItems: 'center',
    gap: 10,
  },
  cancelBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
