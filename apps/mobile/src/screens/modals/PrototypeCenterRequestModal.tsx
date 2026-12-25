import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  Clock,
  GraduationCap,
  MapPin,
  MessageCircle,
  Navigation,
  RefreshCw,
  Send,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react-native';
import type {
  CenterBookingRequest,
  CenterPoint,
  CenterProposedDriver,
  CoursePackage,
  Instructor,
  PricingDisplayMode,
  ShiftId,
  TrainingCenter,
  TransmissionType,
} from '../../core/types';
import { Avatar } from '../../components/Avatar';
import { MapViewCard } from '../../components/MapViewCard';
import { getTopSafeOffset } from '../../components/CobaltWaveHeader';
import { useStudentLocation } from '../../services/studentLocation';
import { buildDateOptionFromIso, type UpcomingDateOption } from '../../core/booking/shiftSchedule';
import { resolveAreaBilingualLabels } from '../../core/booking/areaMatcher';
import { resolveCustomerDisplayPrice } from '../../core/booking/pricingPolicy';
import {
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
  normalizeSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface TimeRangeZoneOption {
  id: string;
  shift: ShiftId | 'all';
  labelEn: string;
  labelAr: string;
  submitValue: string;
}

const REQUEST_COACH_TIME_ZONES: TimeRangeZoneOption[] = [
  {
    id: 'any',
    shift: 'all',
    labelEn: 'Any time',
    labelAr: 'أي وقت',
    submitValue: 'Flexible (08:00 AM - 10:00 PM)',
  },
  {
    id: '08_12',
    shift: 'morning',
    labelEn: '8:00 AM – 12:00 PM',
    labelAr: '٨:٠٠ ص – ١٢:٠٠ م',
    submitValue: '08:00 AM - 12:00 PM',
  },
  {
    id: '12_16',
    shift: 'morning',
    labelEn: '12:00 PM – 4:00 PM',
    labelAr: '١٢:٠٠ م – ٤:٠٠ م',
    submitValue: '12:00 PM - 04:00 PM',
  },
  {
    id: '16_18',
    shift: 'evening',
    labelEn: '4:00 PM – 6:00 PM',
    labelAr: '٤:٠٠ م – ٦:٠٠ م',
    submitValue: '04:00 PM - 06:00 PM',
  },
  {
    id: '18_20',
    shift: 'evening',
    labelEn: '6:00 PM – 8:00 PM',
    labelAr: '٦:٠٠ م – ٨:٠٠ م',
    submitValue: '06:00 PM - 08:00 PM',
  },
  {
    id: '20_24',
    shift: 'night',
    labelEn: '8:00 PM – 12:00 AM',
    labelAr: '٨:٠٠ م – ١٢:٠٠ ص',
    submitValue: '08:00 PM - 12:00 AM',
  },
];

export interface RequestCoachSubmissionPayload {
  centerId?: string;
  preferredDateIso: string;
  preferredTimeLabel: string;
  packageId: string;
}

export interface PrototypeCenterRequestModalProps {
  isOpen: boolean;
  initialMode?: 'form' | 'status';
  isRtl: boolean;
  studentArea: string;
  studentAreaAr?: string;
  studentTransmission: TransmissionType;
  localCenters?: TrainingCenter[];
  activeVerifiedDriversCount?: number;
  availablePackages: CoursePackage[];
  selectedPackage: CoursePackage;
  onSelectPackage?: (pkg: CoursePackage) => void;
  pricingDisplayMode: PricingDisplayMode;
  selectedShift: ShiftId | 'all';
  selectedDateIso: string | 'all';
  upcomingDates: UpcomingDateOption[];
  note?: string;
  onChangeNote?: (val: string) => void;
  onSelectShift: (shift: ShiftId | 'all') => void;
  onSelectDateIso: (iso: string | 'all') => void;
  activeRequests: CenterBookingRequest[];
  submitting: boolean;
  errorMessage: string | null;
  onSubmitRequest: (payload: RequestCoachSubmissionPayload) => Promise<boolean>;
  onCheckStatus: (requestId: string) => Promise<void>;
  onCancelRequest: (requestId: string) => Promise<void>;
  onBuildCoachFromDriver: (drv: CenterProposedDriver, req: CenterBookingRequest) => Instructor;
  onBookProposedDriver: (
    req: CenterBookingRequest,
    drv: CenterProposedDriver,
    selectedPoint?: CenterPoint
  ) => void;
  onChatWithTarget: (target: {
    bookingId: string;
    partnerName: string;
    partnerAvatar?: string;
    pickupLocation: string;
    recipientRole: 'instructor' | 'center_driver' | 'center_manager';
    recipientId?: string;
    requestId?: string;
    driverId?: string;
    centerId?: string;
  }) => void;
  onClose: () => void;
}

export const PrototypeCenterRequestModal: React.FC<PrototypeCenterRequestModalProps> = ({
  isOpen,
  initialMode = 'form',
  isRtl,
  studentArea,
  studentAreaAr,
  studentTransmission,
  availablePackages,
  selectedPackage,
  onSelectPackage,
  pricingDisplayMode,
  selectedShift,
  selectedDateIso,
  upcomingDates,
  onSelectShift,
  onSelectDateIso,
  activeRequests,
  submitting,
  errorMessage,
  onSubmitRequest,
  onCheckStatus,
  onCancelRequest,
  onBuildCoachFromDriver,
  onBookProposedDriver,
  onChatWithTarget,
  onClose,
}) => {
  const todayIso = upcomingDates[0]?.isoDate || new Date().toISOString().slice(0, 10);
  const tomorrowIso = upcomingDates[1]?.isoDate || todayIso;

  const [mode, setMode] = useState<'form' | 'status'>(initialMode);
  const [formStep, setFormStep] = useState<1 | 2>(1);
  const [pickedDateIso, setPickedDateIso] = useState<string>(
    selectedDateIso && selectedDateIso !== 'all' ? selectedDateIso : tomorrowIso
  );
  const [pickedTimeZoneId, setPickedTimeZoneId] = useState<string>(() => {
    const matched = REQUEST_COACH_TIME_ZONES.find((z) => z.shift === selectedShift);
    return matched ? matched.id : '12_16';
  });
  const [pickedPackageId, setPickedPackageId] = useState<string>(selectedPackage?.id || '');
  const [selectedPointByDriver, setSelectedPointByDriver] = useState<
    Record<string, CenterPoint | undefined>
  >({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { coords: studentCoords, distanceFrom } = useStudentLocation(studentArea, studentAreaAr);

  const sortedPackages = useMemo(() => {
    const list = (availablePackages || []).filter((p) => p.active !== false);
    const source = list.length > 0 ? list : [selectedPackage];
    return source.slice().sort((a, b) => a.hours - b.hours || a.priceEgp - b.priceEgp);
  }, [availablePackages, selectedPackage]);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      setMode(initialMode === 'status' && activeRequests.length > 0 ? 'status' : initialMode);
      setFormStep(1);
      setPickedDateIso(
        selectedDateIso && selectedDateIso !== 'all' ? selectedDateIso : tomorrowIso
      );
      const matchedZone = REQUEST_COACH_TIME_ZONES.find((z) => z.shift === selectedShift);
      setPickedTimeZoneId(matchedZone ? matchedZone.id : '12_16');
      setPickedPackageId(selectedPackage?.id || sortedPackages[0]?.id || '');
    } else if (initialMode === 'status') {
      setMode('status');
    }
  }, [isOpen, initialMode]);

  const primaryRequest = activeRequests[0] || null;
  const isWaitingForFirstAccept = Boolean(
    primaryRequest &&
      ['pending', 'accepted', 'awaiting_driver_selection'].includes(primaryRequest.status)
  );

  const onCheckStatusRef = useRef(onCheckStatus);
  onCheckStatusRef.current = onCheckStatus;

  useEffect(() => {
    if (!isOpen || mode !== 'status' || !primaryRequest || !isWaitingForFirstAccept) return;
    const timer = setInterval(() => {
      onCheckStatusRef.current(primaryRequest.id).catch(() => {});
    }, 6000);
    return () => clearInterval(timer);
  }, [isOpen, mode, primaryRequest?.id, isWaitingForFirstAccept]);

  if (!isOpen) return null;

  const areaLabels = resolveAreaBilingualLabels(studentArea || studentAreaAr);
  const areaDisplay = isRtl ? areaLabels.ar : areaLabels.en;
  const gearDisplay =
    studentTransmission === 'both'
      ? isRtl
        ? 'أوتوماتيك ومانيوال'
        : 'Auto & Manual'
      : studentTransmission === 'automatic'
      ? isRtl
        ? 'أوتوماتيك'
        : 'Automatic'
      : isRtl
      ? 'مانيوال'
      : 'Manual';

  const chosenTimeZone =
    REQUEST_COACH_TIME_ZONES.find((z) => z.id === pickedTimeZoneId) || REQUEST_COACH_TIME_ZONES[2];
  const chosenPackage =
    sortedPackages.find((p) => p.id === pickedPackageId) || sortedPackages[0] || selectedPackage;
  const chosenDateMeta = buildDateOptionFromIso(pickedDateIso);
  const formattedChosenDate = chosenDateMeta
    ? isRtl
      ? chosenDateMeta.displayLabelAr
      : chosenDateMeta.displayLabelEn
    : pickedDateIso;

  const handleDateChange = (iso: string) => {
    if (!iso) return;
    triggerHaptic('light');
    setPickedDateIso(iso);
    onSelectDateIso(iso);
  };

  const handleTimeZoneSelect = (zone: TimeRangeZoneOption) => {
    triggerHaptic('light');
    setPickedTimeZoneId(zone.id);
    onSelectShift(zone.shift);
  };

  const handleSend = async () => {
    triggerHaptic('medium');
    if (chosenPackage && onSelectPackage) {
      onSelectPackage(chosenPackage);
    }
    const ok = await onSubmitRequest({
      centerId: 'auto',
      preferredDateIso: pickedDateIso,
      preferredTimeLabel: chosenTimeZone.submitValue,
      packageId: chosenPackage.id,
    });
    if (ok) {
      triggerHaptic('success');
      setMode('status');
    }
  };

  const handleManualCheck = async (reqId: string) => {
    setCheckingId(reqId);
    try {
      await onCheckStatus(reqId);
    } finally {
      setCheckingId(null);
    }
  };

  const handleCancel = async (reqId: string) => {
    setCancellingId(reqId);
    try {
      await onCancelRequest(reqId);
      if (activeRequests.length <= 1) {
        onClose();
      }
    } finally {
      setCancellingId(null);
    }
  };

  const proposedRequest = activeRequests.find(
    (r) => r.status === 'driver_proposed' && (r.proposedDrivers?.length || 0) > 0
  );
  const statusRequest = proposedRequest || primaryRequest;

  const calendarChoices =
    upcomingDates.length > 0
      ? upcomingDates
      : [{ isoDate: todayIso, dayEn: 'Today', dayAr: 'اليوم', shortDayEn: 'Day', shortDayAr: 'اليوم', dayNumber: todayIso.slice(-2), monthShortEn: '', monthShortAr: '', displayLabelEn: 'Today', displayLabelAr: 'اليوم', compactDateEn: todayIso, compactDateAr: todayIso, isToday: true, isTomorrow: false }];

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Top Header */}
        <View style={[styles.header, { paddingTop: getTopSafeOffset() + 10 }, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => {
              if (mode === 'form' && formStep === 2) {
                setFormStep(1);
              } else if (mode === 'status' && activeRequests.length === 0) {
                setMode('form');
              } else {
                onClose();
              }
            }}
            accessibilityLabel={isRtl ? 'رجوع' : 'Back'}
            style={styles.backBtn}
          >
            <ArrowLeft size={20} color={DREVO_COLORS.ink} style={rtlFlip(isRtl)} />
          </TouchableOpacity>

          <View style={styles.headerTitleCol}>
            <Text style={[styles.headerTitle, rtlText(isRtl)]} numberOfLines={2}>
              {mode === 'form'
                ? isRtl
                  ? 'طلب مدرب قيادة'
                  : 'Request a coach'
                : isRtl
                ? 'حالة طلب المدرب'
                : 'Coach request status'}
            </Text>
            <View style={[styles.headerSubRow, rtlRow(isRtl)]}>
              <MapPin size={12} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.headerSub, rtlText(isRtl)]} numberOfLines={2}>
                {areaDisplay} · {gearDisplay}
              </Text>
            </View>
          </View>

          {activeRequests.length > 0 && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.82}
              onPress={() => setMode(mode === 'form' ? 'status' : 'form')}
              style={styles.modeSwitchBtn}
            >
              <Text style={styles.modeSwitchText} numberOfLines={1}>
                {mode === 'form'
                  ? isRtl
                    ? 'متابعة الطلب'
                    : 'View status'
                  : isRtl
                  ? 'طلب جديد'
                  : 'New request'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Scrollable Body */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {mode === 'form' ? (
            <>
              {/* Two-Step Interactive Tabs */}
              <View style={[styles.stepTabsWrap, rtlRow(isRtl)]}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => setFormStep(1)}
                  style={[
                    styles.stepTabBtn,
                    rtlRow(isRtl),
                    formStep === 1 && styles.stepTabBtnActive,
                  ]}
                >
                  <View
                    style={[
                      styles.stepBadge,
                      formStep === 1 && styles.stepBadgeActive,
                      formStep === 2 && styles.stepBadgeDone,
                    ]}
                  >
                    {formStep === 2 ? (
                      <Check size={11} color="#FFFFFF" strokeWidth={2.8} />
                    ) : (
                      <Text
                        style={[
                          styles.stepBadgeText,
                          formStep === 1 && styles.stepBadgeTextActive,
                        ]}
                      >
                        1
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepTabText,
                      formStep === 1 && styles.stepTabTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {isRtl ? 'اليوم والوقت' : 'Day & time'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => setFormStep(2)}
                  style={[
                    styles.stepTabBtn,
                    rtlRow(isRtl),
                    formStep === 2 && styles.stepTabBtnActive,
                  ]}
                >
                  <View
                    style={[
                      styles.stepBadge,
                      formStep === 2 && styles.stepBadgeActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepBadgeText,
                        formStep === 2 && styles.stepBadgeTextActive,
                      ]}
                    >
                      2
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepTabText,
                      formStep === 2 && styles.stepTabTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {isRtl ? 'اختيار الباقة' : 'Package'}
                  </Text>
                </TouchableOpacity>
              </View>

              {formStep === 1 ? (
                <>
                  {/* Info Banner */}
                  <View style={[styles.infoBanner, rtlRow(isRtl)]}>
                    <View style={styles.infoIconBox}>
                      <Bell size={19} color="#FFFFFF" />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={[styles.infoTitle, rtlText(isRtl)]}>
                        {isRtl
                          ? 'إشعار فوري للمدربين — أول من يقبل يظهر لك'
                          : 'Instant alert to coaches — first to accept wins'}
                      </Text>
                      <Text style={[styles.infoDesc, rtlText(isRtl)]}>
                        {isRtl
                          ? 'حدد اليوم والوقت المناسبين لبدء أول حصة، وسنرسل طلبك للمدربين المعتمدين في منطقتك ليظهر لك أول مدرب متاح فوراً.'
                          : 'Choose the start date and preferred time window for your first lesson. We notify verified coaches in your area and match you right away.'}
                      </Text>
                    </View>
                  </View>

                  {/* Preferred Start Date Card */}
                  <View style={styles.card}>
                    <View style={[styles.cardHeadRow, rtlRow(isRtl)]}>
                      <View style={styles.cardHeadIcon}>
                        <Calendar size={17} color={DREVO_COLORS.cobalt} />
                      </View>
                      <View style={styles.cardHeadTextCol}>
                        <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                          {isRtl ? 'تاريخ بدء أول حصة' : 'Preferred start date'}
                        </Text>
                        <Text style={[styles.cardSub, rtlText(isRtl)]}>
                          {isRtl
                            ? 'اختر اليوم أو غداً أو حدد أي تاريخ مناسب من التقويم'
                            : 'Pick Today, Tomorrow, or choose any date from the calendar'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.grid2Row, rtlRow(isRtl)]}>
                      {[
                        { iso: todayIso, labelEn: 'Today', labelAr: 'اليوم' },
                        { iso: tomorrowIso, labelEn: 'Tomorrow', labelAr: 'غداً' },
                      ].map((quick) => {
                        const active = pickedDateIso === quick.iso;
                        return (
                          <TouchableOpacity accessibilityRole="button"
                            key={quick.labelEn}
                            activeOpacity={0.85}
                            onPress={() => handleDateChange(quick.iso)}
                            style={[
                              styles.quickDateBtn,
                              active && styles.quickDateBtnActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.quickDateText,
                                active && styles.quickDateTextActive,
                              ]}
                            >
                              {isRtl ? quick.labelAr : quick.labelEn}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <View style={styles.calendarRailBlock}>
                      <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                        {isRtl ? 'اختر من التقويم' : 'Select date from calendar'}
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={[styles.dateRailContent, rtlRow(isRtl)]}
                      >
                        {calendarChoices.map((d) => {
                          const active = pickedDateIso === d.isoDate;
                          return (
                            <TouchableOpacity accessibilityRole="button"
                              key={d.isoDate}
                              activeOpacity={0.85}
                              onPress={() => handleDateChange(d.isoDate)}
                              style={[styles.dateChip, active && styles.dateChipActive]}
                            >
                              <Text
                                style={[
                                  styles.dateChipDay,
                                  active && styles.dateChipDayActive,
                                ]}
                              >
                                {isRtl ? d.dayAr : d.dayEn}
                              </Text>
                              <Text
                                style={[
                                  styles.dateChipDate,
                                  active && styles.dateChipTextActive,
                                ]}
                              >
                                {isRtl ? d.compactDateAr : d.compactDateEn}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                      <View style={[styles.selectedDatePill, rtlRow(isRtl)]}>
                        <Calendar size={13} color={DREVO_COLORS.cobalt} />
                        <Text style={[styles.selectedDateHint, rtlText(isRtl)]}>
                          {isRtl
                            ? `التاريخ المختار: ${formattedChosenDate}`
                            : `Selected start day: ${formattedChosenDate}`}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Preferred Time Window */}
                  <View style={styles.card}>
                    <View style={[styles.cardHeadRow, rtlRow(isRtl)]}>
                      <View style={styles.cardHeadIcon}>
                        <Clock size={17} color={DREVO_COLORS.cobalt} />
                      </View>
                      <View style={styles.cardHeadTextCol}>
                        <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                          {isRtl ? 'الفترة الزمنية المفضلة' : 'Preferred time window'}
                        </Text>
                        <Text style={[styles.cardSub, rtlText(isRtl)]}>
                          {isRtl
                            ? 'اختر النطاق الزمني الأنسب لتدريبك'
                            : 'Choose the time range that fits your schedule'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.timeZonesGrid, rtlRow(isRtl)]}>
                      {REQUEST_COACH_TIME_ZONES.map((zone) => {
                        const active = pickedTimeZoneId === zone.id;
                        return (
                          <TouchableOpacity accessibilityRole="button"
                            key={zone.id}
                            activeOpacity={0.85}
                            onPress={() => handleTimeZoneSelect(zone)}
                            style={[styles.timeZoneBtn, active && styles.timeZoneBtnActive]}
                          >
                            <Text
                              style={[
                                styles.timeZoneText,
                                active && styles.timeZoneTextActive,
                              ]}
                            >
                              {isRtl ? zone.labelAr : zone.labelEn}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Area & Gear Context */}
                  <View style={styles.card}>
                    <View style={[styles.contextRow, rtlRow(isRtl)]}>
                      <View style={[styles.contextLabelWrap, rtlRow(isRtl)]}>
                        <MapPin size={15} color={DREVO_COLORS.inkMuted} />
                        <Text style={styles.kvLabel}>{isRtl ? 'المنطقة' : 'Area'}</Text>
                      </View>
                      <Text style={[styles.kvValue, rtlText(!isRtl)]}>{areaDisplay}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={[styles.contextRow, rtlRow(isRtl)]}>
                      <View style={[styles.contextLabelWrap, rtlRow(isRtl)]}>
                        <GraduationCap size={15} color={DREVO_COLORS.inkMuted} />
                        <Text style={styles.kvLabel}>{isRtl ? 'ناقل الحركة' : 'Transmission'}</Text>
                      </View>
                      <Text style={[styles.kvValue, rtlText(!isRtl)]}>{gearDisplay}</Text>
                    </View>
                  </View>
                </>
              ) : (
                /* STEP 2: Package Selection */
                <>
                  <View style={styles.step2Header}>
                    <Text style={[DREVO_TYPE.h2, styles.step2Title, rtlText(isRtl)]}>
                      {isRtl ? 'اختر باقتك التدريبية' : 'Choose your training package'}
                    </Text>
                    <Text style={[styles.cardSub, rtlText(isRtl)]}>
                      {isRtl
                        ? 'اختر عدد الحصص أو الباقة المناسبة لمستواك قبل إرسال الطلب'
                        : 'Select the lesson package that matches your learning goals'}
                    </Text>
                  </View>

                  <View style={styles.pkgList}>
                    {sortedPackages.map((pkg) => {
                      const active = chosenPackage?.id === pkg.id;
                      const sessionsCount = calculatePackageSessionsCount(pkg.hours, 120);
                      const displayPrice = resolveCustomerDisplayPrice({
                        pkg,
                        mode: pricingDisplayMode,
                      });
                      const pkgDesc = isRtl ? pkg.descriptionAr : pkg.description;

                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={pkg.id}
                          activeOpacity={0.88}
                          onPress={() => {
                            triggerHaptic('light');
                            setPickedPackageId(pkg.id);
                            onSelectPackage?.(pkg);
                          }}
                          style={[styles.pkgCard, active && styles.pkgCardActive]}
                        >
                          <View style={[styles.pkgTopRow, rtlRow(isRtl)]}>
                            <View style={styles.pkgTitleCol}>
                              <View style={[styles.pkgTitleRow, rtlRow(isRtl)]}>
                                <Text
                                  style={[
                                    styles.pkgTitle,
                                    rtlText(isRtl),
                                    active && { color: DREVO_COLORS.cobalt },
                                  ]}
                                >
                                  {isRtl ? pkg.titleAr : pkg.title}
                                </Text>
                                {pkg.isPopular && (
                                  <View style={styles.popularBadge}>
                                    <Text style={styles.popularText}>
                                      {isRtl ? 'الأكثر طلباً' : 'Most Popular'}
                                    </Text>
                                  </View>
                                )}
                              </View>
                              <Text
                                style={[
                                  styles.pkgHoursText,
                                  rtlText(isRtl),
                                  active && { color: DREVO_COLORS.cobaltDeep },
                                ]}
                              >
                                {isRtl
                                  ? `${sessionsCount} ${sessionsCount === 1 ? 'حصة' : 'حصص'} · ${pkg.hours} ساعة تدريب`
                                  : `${sessionsCount} ${sessionsCount === 1 ? 'lesson' : 'lessons'} · ${pkg.hours} training hours`}
                              </Text>
                            </View>

                            <View style={[styles.pkgPriceCol, rtlRow(isRtl)]}>
                              <Text
                                style={[
                                  styles.pkgPriceText,
                                  active && { color: DREVO_COLORS.cobalt },
                                ]}
                              >
                                {displayPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                              </Text>
                              <View style={[styles.radioCircle, active && styles.radioCircleActive]}>
                                {active && <Check size={13} color="#FFFFFF" strokeWidth={2.6} />}
                              </View>
                            </View>
                          </View>

                          {Boolean(pkgDesc) && (
                            <Text
                              style={[
                                styles.pkgDescText,
                                rtlText(isRtl),
                                active && { color: DREVO_COLORS.cobaltDeep },
                              ]}
                            >
                              {pkgDesc}
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Summary Card */}
                  {(() => {
                    const chosenSessionsCount = calculatePackageSessionsCount(
                      chosenPackage.hours,
                      120
                    );
                    const chosenDisplayPrice = resolveCustomerDisplayPrice({
                      pkg: chosenPackage,
                      mode: pricingDisplayMode,
                    });
                    return (
                      <View style={styles.card}>
                        <Text style={[styles.summaryTitle, rtlText(isRtl)]}>
                          {isRtl ? 'ملخص الطلب' : 'Request summary'}
                        </Text>
                        <View style={styles.divider} />
                        <View style={[styles.kvRow, rtlRow(isRtl)]}>
                          <Text style={styles.kvLabel}>
                            {isRtl ? 'الباقة المختارة' : 'Package'}
                          </Text>
                          <Text style={[styles.kvValue, rtlText(!isRtl)]}>
                            {isRtl ? chosenPackage.titleAr : chosenPackage.title} ·{' '}
                            {chosenSessionsCount}{' '}
                            {isRtl
                              ? chosenSessionsCount === 1
                                ? 'حصة'
                                : 'حصص'
                              : chosenSessionsCount === 1
                              ? 'lesson'
                              : 'lessons'}
                          </Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={[styles.kvRow, rtlRow(isRtl)]}>
                          <Text style={styles.kvLabel}>
                            {isRtl ? 'تاريخ البداية والوقت' : 'Start day & time'}
                          </Text>
                          <Text style={[styles.kvValue, styles.tabular, rtlText(!isRtl)]}>
                            {formattedChosenDate} ·{' '}
                            {isRtl ? chosenTimeZone.labelAr : chosenTimeZone.labelEn}
                          </Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={[styles.kvRow, rtlRow(isRtl)]}>
                          <Text style={styles.kvLabel}>
                            {isRtl ? 'المنطقة وناقل الحركة' : 'Area & transmission'}
                          </Text>
                          <Text style={[styles.kvValue, rtlText(!isRtl)]}>
                            {areaDisplay} · {gearDisplay}
                          </Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={[styles.kvRow, rtlRow(isRtl)]}>
                          <Text style={[styles.kvLabel, styles.summaryTotalLabel]}>
                            {isRtl ? 'إجمالي الباقة' : 'Package price'}
                          </Text>
                          <Text style={[styles.summaryPrice, styles.tabular]}>
                            {chosenDisplayPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </Text>
                        </View>
                      </View>
                    );
                  })()}
                </>
              )}

              {Boolean(errorMessage) && (
                <View style={styles.errorBanner}>
                  <Text style={[styles.errorBannerText, rtlText(isRtl)]}>{errorMessage}</Text>
                </View>
              )}
            </>
          ) : statusRequest ? (
            /* ================= STATUS VIEW ================= */
            (() => {
              const hasProposed =
                statusRequest.status === 'driver_proposed' &&
                (statusRequest.proposedDrivers?.length || 0) > 0;
              const isPending = ['pending', 'accepted', 'awaiting_driver_selection'].includes(
                statusRequest.status
              );
              const targetTitle =
                statusRequest.centerId === 'auto' || statusRequest.broadcastGroupId
                  ? isRtl
                    ? `طلب مدرب في ${areaDisplay}`
                    : `Coach request in ${areaDisplay}`
                  : isRtl
                  ? statusRequest.centerNameAr || statusRequest.centerName || 'مدرب معتمد'
                  : statusRequest.centerName || 'Verified Coach';

              return (
                <>
                  <View style={styles.card}>
                    <View style={[styles.statusHeaderRow, rtlRow(isRtl)]}>
                      <Text style={[styles.statusTitle, rtlText(isRtl)]} numberOfLines={2}>
                        {targetTitle}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          hasProposed
                            ? { backgroundColor: DREVO_COLORS.emeraldSoft }
                            : { backgroundColor: DREVO_COLORS.amberSoft },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusBadgeDot,
                            {
                              backgroundColor: hasProposed
                                ? DREVO_COLORS.emerald
                                : DREVO_COLORS.amberIcon,
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: hasProposed ? DREVO_COLORS.emerald : DREVO_COLORS.amberText },
                          ]}
                          numberOfLines={1}
                        >
                          {hasProposed
                            ? isRtl
                              ? 'تم قبول الطلب'
                              : 'Coach matched'
                            : isRtl
                            ? 'قيد الانتظار'
                            : 'Pending'}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.statusDesc, rtlText(isRtl)]}>
                      {hasProposed
                        ? isRtl
                          ? 'قبل أول مدرب طلبك وتم إرسال إشعار لك! اختر المدرب الآن لمتابعة الحجز والدفع الآمن.'
                          : 'A coach accepted your request! Review your matched coach below to continue to booking & payment.'
                        : isRtl
                        ? 'تم إرسال إشعار لمدربي القيادة في منطقتك. أول مدرب يقبل الطلب سيظهر هنا تلقائياً.'
                        : 'Notification sent to verified coaches in your area. The first coach to accept will appear here right away.'}
                    </Text>

                    <View style={styles.divider} />

                    <View style={[styles.statusMetaCol]}>
                      <View style={[styles.metaChip, rtlRow(isRtl)]}>
                        <Clock size={14} color={DREVO_COLORS.cobalt} />
                        <Text style={[styles.metaChipText, rtlText(isRtl)]}>
                          {statusRequest.preferredDate} · {statusRequest.preferredTime}
                        </Text>
                      </View>
                      <View style={[styles.metaChip, rtlRow(isRtl)]}>
                        <MapPin size={14} color={DREVO_COLORS.cobalt} />
                        <Text style={[styles.metaChipText, rtlText(isRtl)]}>
                          {isRtl
                            ? statusRequest.locationAreaAr || statusRequest.locationArea
                            : statusRequest.locationArea}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {isPending && (
                    <View style={[styles.listeningBox, rtlRow(isRtl)]}>
                      <View style={styles.pulseDotWrap}>
                        <View style={styles.pulseDot} />
                      </View>
                      <View style={styles.listeningTextCol}>
                        <Text style={[styles.listeningTitle, rtlText(isRtl)]}>
                          {isRtl ? 'بانتظار رد المدربين' : 'Waiting for coach acceptance'}
                        </Text>
                        <Text style={[styles.listeningText, rtlText(isRtl)]}>
                          {isRtl
                            ? 'تحديث تلقائي مستمر — سيظهر لك أول مدرب يقبل طلبك هنا فوراً.'
                            : 'Auto-updating live — the first available coach to accept will appear here immediately.'}
                        </Text>
                      </View>
                    </View>
                  )}

                  {hasProposed && statusRequest.proposedDrivers && (
                    <View style={styles.proposedSection}>
                      <View style={[styles.kvRow, rtlRow(isRtl)]}>
                        <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                          {statusRequest.proposedDrivers.length === 1
                            ? isRtl
                              ? 'أول مدرب قبل الطلب'
                              : 'First coach to accept'
                            : isRtl
                            ? 'المدربون المتاحون'
                            : 'Available coaches'}
                        </Text>
                        <Text style={styles.readyBadgeText}>
                          {isRtl ? 'جاهز للحجز ✓' : 'Ready to book ✓'}
                        </Text>
                      </View>

                      {statusRequest.proposedDrivers.map((drv, idx) => {
                        const coach = onBuildCoachFromDriver(drv, statusRequest);
                        const coachPkg =
                          sortedPackages.find((p) => p.id === statusRequest.packageId) ||
                          chosenPackage;
                        const coachPrice = resolveCustomerDisplayPrice({
                          pkg: coachPkg,
                          coach,
                          requestAmountEgp: statusRequest.amountEgp,
                          mode: pricingDisplayMode,
                        });
                        const coachLoc = resolveAreaBilingualLabels(
                          coach.locationArea || coach.locationAreaAr
                        );
                        const openSlots = (drv.confirmedSlots || []).filter(
                          (s) => s.confirmedAvailable
                        );
                        const drvCoords = drv.coordinates || statusRequest.centerCoordinates;
                        const drvPoints =
                          drv.points && drv.points.length > 0
                            ? drv.points
                            : statusRequest.centerPoints || [];
                        const drvAddress = isRtl
                          ? drv.addressAr ||
                            drv.address ||
                            statusRequest.centerAddressAr ||
                            statusRequest.centerAddress
                          : drv.address ||
                            drv.addressAr ||
                            statusRequest.centerAddress ||
                            statusRequest.centerAddressAr;
                        const distKm = distanceFrom(drvCoords);
                        const chosenPoint = selectedPointByDriver[drv.driverId] || drvPoints[0];
                        const isSingleProposed = statusRequest.proposedDrivers?.length === 1;

                        return (
                          <View key={drv.driverId} style={styles.proposedCard}>
                            <View style={[styles.proposedTopRow, rtlRow(isRtl)]}>
                              <Avatar
                                src={coach.avatar}
                                name={isRtl ? coach.nameAr || coach.name : coach.name}
                                size="lg"
                                verified
                              />
                              <View style={styles.proposedInfoCol}>
                                <View style={[styles.nameRow, rtlRow(isRtl)]}>
                                  <Text style={[styles.coachName, rtlText(isRtl)]} numberOfLines={2}>
                                    {isRtl ? coach.nameAr || coach.name : coach.name}
                                  </Text>
                                  <ShieldCheck size={16} color={DREVO_COLORS.cobalt} />
                                </View>
                                <Text style={[styles.coachVehicle, rtlText(isRtl)]} numberOfLines={2}>
                                  {isRtl ? coachLoc.ar : coachLoc.en} · {coach.vehicleModel}
                                </Text>
                                {Boolean(drvAddress) && (
                                  <Text style={[styles.coachAddress, rtlText(isRtl)]} numberOfLines={2}>
                                    {drvAddress}
                                  </Text>
                                )}

                                <View style={[styles.chipsRow, rtlRow(isRtl)]}>
                                  <View style={[styles.starInline, rtlRow(isRtl)]}>
                                    <Star size={13} color={DREVO_COLORS.amberIcon} fill={DREVO_COLORS.amber} />
                                    <Text style={[styles.starVal, styles.tabular]}>
                                      {coach.rating ? coach.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}
                                    </Text>
                                  </View>
                                  <Text style={styles.expInline}>
                                    · {gearDisplay} · {coach.experienceYears || 5}{' '}
                                    {isRtl ? 'سنوات' : 'yrs'}
                                  </Text>
                                  {distKm !== null && (
                                    <View style={[styles.distPill, rtlRow(isRtl)]}>
                                      <Navigation size={11} color={DREVO_COLORS.cobalt} />
                                      <Text style={styles.distPillText}>
                                        {isRtl ? `يبعد ${distKm} كم` : `${distKm} km away`}
                                      </Text>
                                    </View>
                                  )}
                                  <View style={[styles.durBadge, rtlRow(isRtl)]}>
                                    <Clock size={11} color={DREVO_COLORS.cobalt} />
                                    <Text style={styles.durBadgeText}>
                                      {formatSessionDurationLabel(
                                        normalizeSessionDurationMinutes(
                                          drv.sessionDurationMinutes ??
                                            statusRequest.sessionDurationMinutes,
                                          120
                                        ),
                                        isRtl,
                                        true
                                      )}
                                    </Text>
                                  </View>
                                </View>

                                {idx === 0 && (
                                  <View
                                    style={[
                                      styles.firstResponderPill,
                                      { alignSelf: isRtl ? 'flex-end' : 'flex-start' },
                                    ]}
                                  >
                                    <Text style={styles.firstResponderText}>
                                      {isRtl ? 'أول استجابة' : 'First responder'}
                                    </Text>
                                  </View>
                                )}
                              </View>

                              <View
                                style={[
                                  styles.proposedPriceCol,
                                  { alignItems: isRtl ? 'flex-start' : 'flex-end' },
                                ]}
                              >
                                <Text style={styles.fromLabel}>{isRtl ? 'من' : 'from'}</Text>
                                <Text style={[styles.coachPriceText, styles.tabular]}>
                                  {coachPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                                </Text>
                              </View>
                            </View>

                            {openSlots.length > 0 && (
                              <View style={[styles.slotBar, rtlRow(isRtl)]}>
                                <Clock size={13} color={DREVO_COLORS.cobalt} />
                                <Text style={[styles.slotBarText, rtlText(isRtl)]}>
                                  {isRtl ? 'الموعد المؤكد: ' : 'Confirmed slot: '}
                                  {openSlots[0].date} · {openSlots[0].timeSlot}
                                </Text>
                              </View>
                            )}

                            {(drvCoords || drvPoints.length > 0) && (
                              <MapViewCard
                                centerName={isRtl ? coach.nameAr || coach.name : coach.name}
                                address={drvAddress || (isRtl ? coachLoc.ar : coachLoc.en)}
                                coordinates={drvCoords}
                                studentCoordinates={studentCoords}
                                points={drvPoints}
                                selectedPointId={chosenPoint?.id}
                                onSelectPoint={(_ptId, pt) =>
                                  setSelectedPointByDriver((prev) => ({
                                    ...prev,
                                    [drv.driverId]: pt,
                                  }))
                                }
                                height={180}
                                isRtl={isRtl}
                              />
                            )}

                            {!isSingleProposed && (
                              <View style={[styles.coachBtnsRow, rtlRow(isRtl)]}>
                                <TouchableOpacity accessibilityRole="button"
                                  activeOpacity={0.85}
                                  onPress={() => onBookProposedDriver(statusRequest, drv, chosenPoint)}
                                  style={styles.bookCoachBtn}
                                >
                                  <Text style={styles.bookCoachText}>
                                    {isRtl ? 'احجز مع المدرب' : 'Book coach'}
                                  </Text>
                                </TouchableOpacity>
                                <TouchableOpacity accessibilityRole="button"
                                  activeOpacity={0.85}
                                  onPress={() =>
                                    onChatWithTarget({
                                      bookingId: statusRequest.id,
                                      partnerName: isRtl ? coach.nameAr || coach.name : coach.name,
                                      partnerAvatar: coach.avatar,
                                      pickupLocation: isRtl ? coachLoc.ar : coachLoc.en,
                                      recipientRole:
                                        statusRequest.providerType === 'independent'
                                          ? 'instructor'
                                          : 'center_driver',
                                      recipientId: coach.id,
                                      requestId: statusRequest.id,
                                      driverId: coach.id,
                                      centerId: statusRequest.centerId,
                                    })
                                  }
                                  style={[styles.chatCoachBtn, rtlRow(isRtl)]}
                                >
                                  <MessageCircle size={17} color={DREVO_COLORS.ink} />
                                  <Text style={styles.chatCoachText}>
                                    {isRtl ? 'محادثة' : 'Chat'}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </>
              );
            })()
          ) : (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconCircle}>
                <Send size={26} color={DREVO_COLORS.cobalt} />
              </View>
              <Text style={[styles.emptyTitle, rtlText(isRtl)]}>
                {isRtl ? 'لا يوجد طلب نشط حالياً' : 'No active request right now'}
              </Text>
              <Text style={[styles.emptyText, rtlText(isRtl)]}>
                {isRtl
                  ? 'أرسل طلب تدريب جديد ليصل إشعار فوري لجميع المدربين المعتمدين في منطقتك.'
                  : 'Send a new coach request to notify all verified coaches in your selected area right away.'}
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Sticky Bottom Footer Pinned to End of Screen Across ALL Modes */}
        <View style={styles.stickyFooter}>
          {mode === 'form' ? (
            formStep === 1 ? (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.88}
                onPress={() => {
                  triggerHaptic('light');
                  setFormStep(2);
                }}
                style={styles.primaryCta}
              >
                <Text style={styles.primaryCtaText}>
                  {isRtl ? 'التالي: اختيار الباقة' : 'Next: Choose package'}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.footerStack}>
                <View style={[styles.footerSummaryBar, rtlRow(isRtl)]}>
                  <Text style={styles.footerSummaryLabel} numberOfLines={1}>
                    {isRtl ? chosenPackage.titleAr : chosenPackage.title}
                  </Text>
                  <Text style={[styles.footerSummaryPrice, styles.tabular]}>
                    {resolveCustomerDisplayPrice({
                      pkg: chosenPackage,
                      mode: pricingDisplayMode,
                    }).toLocaleString()}{' '}
                    {isRtl ? 'ج.م' : 'EGP'}
                  </Text>
                </View>
                <View style={[styles.footerBtnsRow, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => setFormStep(1)}
                    style={styles.footerBackBtn}
                  >
                    <Text style={styles.footerBackText}>{isRtl ? 'السابق' : 'Back'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.88}
                    disabled={submitting}
                    onPress={handleSend}
                    style={[
                      styles.primaryCta,
                      { flex: 1 },
                      rtlRow(isRtl),
                      submitting && { opacity: 0.6 },
                    ]}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Send size={17} color="#FFFFFF" />
                    )}
                    <Text style={styles.primaryCtaText}>
                      {submitting
                        ? isRtl
                          ? 'جاري الإرسال...'
                          : 'Sending...'
                        : isRtl
                        ? 'إرسال طلب المدرب'
                        : 'Request coach'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )
          ) : statusRequest ? (
            (() => {
              const hasProposed =
                statusRequest.status === 'driver_proposed' &&
                (statusRequest.proposedDrivers?.length || 0) > 0;
              const isSingleProposed =
                hasProposed && statusRequest.proposedDrivers?.length === 1;

              if (isSingleProposed && statusRequest.proposedDrivers) {
                const drv = statusRequest.proposedDrivers[0];
                const coach = onBuildCoachFromDriver(drv, statusRequest);
                const coachLoc = resolveAreaBilingualLabels(
                  coach.locationArea || coach.locationAreaAr
                );
                const drvPoints =
                  drv.points && drv.points.length > 0
                    ? drv.points
                    : statusRequest.centerPoints || [];
                const chosenPoint = selectedPointByDriver[drv.driverId] || drvPoints[0];

                return (
                  <View style={[styles.footerBtnsRow, rtlRow(isRtl)]}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() =>
                        onChatWithTarget({
                          bookingId: statusRequest.id,
                          partnerName: isRtl ? coach.nameAr || coach.name : coach.name,
                          partnerAvatar: coach.avatar,
                          pickupLocation: isRtl ? coachLoc.ar : coachLoc.en,
                          recipientRole:
                            statusRequest.providerType === 'independent'
                              ? 'instructor'
                              : 'center_driver',
                          recipientId: coach.id,
                          requestId: statusRequest.id,
                          driverId: coach.id,
                          centerId: statusRequest.centerId,
                        })
                      }
                      style={[styles.chatCoachBtnFooter, rtlRow(isRtl)]}
                    >
                      <MessageCircle size={18} color={DREVO_COLORS.ink} />
                      <Text style={styles.chatCoachText}>{isRtl ? 'محادثة' : 'Chat'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.88}
                      onPress={() => onBookProposedDriver(statusRequest, drv, chosenPoint)}
                      style={[styles.primaryCta, { flex: 1 }]}
                    >
                      <Text style={styles.primaryCtaText}>
                        {isRtl ? 'احجز مع المدرب' : 'Book coach'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              }

              if (hasProposed) {
                return (
                  <View style={[styles.footerBtnsRow, rtlRow(isRtl)]}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      disabled={checkingId === statusRequest.id}
                      onPress={() => handleManualCheck(statusRequest.id)}
                      style={[styles.secondaryActionBtn, { flex: 1 }, rtlRow(isRtl)]}
                    >
                      {checkingId === statusRequest.id ? (
                        <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
                      ) : (
                        <RefreshCw size={16} color={DREVO_COLORS.cobalt} />
                      )}
                      <Text style={styles.secondaryActionText}>
                        {isRtl ? 'تحديث الحالة' : 'Refresh'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => {
                        setFormStep(1);
                        setMode('form');
                      }}
                      style={[styles.outlineActionBtn, { flex: 1 }]}
                    >
                      <Text style={styles.outlineActionText}>
                        {isRtl ? 'طلب جديد' : 'New request'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              }

              return (
                <View style={styles.footerStack}>
                  <View style={[styles.footerBtnsRow, rtlRow(isRtl)]}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      disabled={checkingId === statusRequest.id}
                      onPress={() => handleManualCheck(statusRequest.id)}
                      style={[styles.secondaryActionBtn, { flex: 1 }, rtlRow(isRtl)]}
                    >
                      {checkingId === statusRequest.id ? (
                        <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
                      ) : (
                        <RefreshCw size={16} color={DREVO_COLORS.cobalt} />
                      )}
                      <Text style={styles.secondaryActionText} numberOfLines={1}>
                        {checkingId === statusRequest.id
                          ? isRtl
                            ? 'جاري التحقق...'
                            : 'Checking...'
                          : isRtl
                          ? 'تحديث الحالة'
                          : 'Check status'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() =>
                        onChatWithTarget({
                          bookingId: statusRequest.id,
                          partnerName: isRtl ? 'منسق التدريب' : 'Booking Coordinator',
                          pickupLocation: areaDisplay,
                          recipientRole: 'center_manager',
                          requestId: statusRequest.id,
                          centerId: statusRequest.centerId,
                        })
                      }
                      style={[styles.outlineActionBtn, { flex: 1 }, rtlRow(isRtl)]}
                    >
                      <MessageCircle size={16} color={DREVO_COLORS.ink} />
                      <Text style={styles.outlineActionText} numberOfLines={1}>
                        {isRtl ? 'محادثة المنسق' : 'Chat'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    disabled={cancellingId === statusRequest.id}
                    onPress={() => handleCancel(statusRequest.id)}
                    style={[styles.cancelActionBtn, rtlRow(isRtl)]}
                  >
                    {cancellingId === statusRequest.id ? (
                      <ActivityIndicator size="small" color={DREVO_COLORS.crimson} />
                    ) : (
                      <X size={16} color={DREVO_COLORS.crimson} />
                    )}
                    <Text style={styles.cancelActionText}>
                      {isRtl ? 'إلغاء الطلب' : 'Cancel request'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })()
          ) : (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.88}
              onPress={() => {
                setFormStep(1);
                setMode('form');
              }}
              style={[styles.primaryCta, rtlRow(isRtl)]}
            >
              <Send size={17} color="#FFFFFF" />
              <Text style={styles.primaryCtaText}>
                {isRtl ? 'إرسال طلب جديد' : 'Send a request'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DREVO_COLORS.canvas },
  scroll: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
  },
  backBtn: {
    width: 42,
    height: 42,
    flexShrink: 0,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: { flex: 1, minWidth: 0, gap: 2 },
  headerTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
  },
  headerSubRow: {
    alignItems: 'center',
    gap: 4,
  },
  headerSub: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  modeSwitchBtn: {
    flexShrink: 0,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSwitchText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  scrollBody: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },
  stepTabsWrap: {
    padding: 4,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.well,
    gap: 6,
  },
  stepTabBtn: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  stepTabBtnActive: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.cobaltBorder,
    ...DREVO_SHADOWS.soft,
  },
  stepBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepBadgeActive: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  stepBadgeDone: {
    backgroundColor: DREVO_COLORS.emerald,
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  stepBadgeTextActive: {
    color: '#FFFFFF',
  },
  stepTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
    flexShrink: 1,
  },
  stepTabTextActive: {
    color: DREVO_COLORS.ink,
  },
  infoBanner: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'flex-start',
    gap: 12,
  },
  infoIconBox: {
    width: 38,
    height: 38,
    flexShrink: 0,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: { flex: 1, minWidth: 0, gap: 4 },
  infoTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  infoDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 16,
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  cardHeadRow: {
    alignItems: 'flex-start',
    gap: 10,
  },
  cardHeadIcon: {
    width: 34,
    height: 34,
    flexShrink: 0,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeadTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15.5,
    lineHeight: 21,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  cardSub: {
    fontSize: 12.5,
    lineHeight: 17.5,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  grid2Row: {
    gap: 10,
  },
  quickDateBtn: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickDateBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  quickDateText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  quickDateTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  calendarRailBlock: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  dateRailContent: {
    gap: 8,
    paddingVertical: 2,
  },
  dateChip: {
    minWidth: 76,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    gap: 2,
  },
  dateChipActive: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobalt,
  },
  dateChipDay: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  dateChipDayActive: {
    color: '#DCE5FF',
  },
  dateChipDate: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  dateChipTextActive: {
    color: '#FFFFFF',
  },
  selectedDatePill: {
    alignItems: 'center',
    gap: 6,
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  selectedDateHint: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobaltDeep,
  },
  timeZonesGrid: {
    flexWrap: 'wrap',
    gap: 10,
  },
  timeZoneBtn: {
    width: '48%',
    flexGrow: 1,
    minHeight: 46,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeZoneBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  timeZoneText: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  timeZoneTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  contextRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  contextLabelWrap: {
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  kvRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  kvLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  kvValue: {
    flex: 1,
    minWidth: 0,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  step2Header: {
    gap: 4,
    paddingHorizontal: 2,
  },
  step2Title: {
    color: DREVO_COLORS.ink,
  },
  pkgList: {
    gap: 10,
  },
  pkgCard: {
    padding: 15,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    gap: 8,
    ...DREVO_SHADOWS.cardSubtle,
  },
  pkgCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  pkgTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  pkgTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  pkgTitleRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  pkgTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
  },
  popularBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.amberSoft,
  },
  popularText: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.amberText,
  },
  pkgHoursText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  pkgPriceCol: {
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  pkgPriceText: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobalt,
  },
  pkgDescText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  summaryTotalLabel: {
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  divider: {
    height: 1,
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  summaryPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  errorBanner: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  errorBannerText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  statusHeaderRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 16.5,
    lineHeight: 22,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  statusBadge: {
    flexDirection: 'row',
    flexShrink: 0,
    minHeight: 28,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  statusBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  statusDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  statusMetaCol: {
    gap: 8,
  },
  metaChip: {
    alignItems: 'flex-start',
    gap: 8,
  },
  metaChipText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  listeningBox: {
    padding: 15,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'flex-start',
    gap: 12,
  },
  pulseDotWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 68, 252, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  pulseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  listeningTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  listeningTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  listeningText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  proposedSection: {
    gap: 12,
    paddingTop: 2,
  },
  readyBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.emerald,
    flexShrink: 0,
  },
  secondaryActionBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  outlineActionBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  outlineActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  cancelActionBtn: {
    height: 44,
    borderRadius: 13,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  cancelActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
  },
  proposedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 16,
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  proposedTopRow: {
    alignItems: 'flex-start',
    gap: 12,
  },
  proposedInfoCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  proposedPriceCol: {
    flexShrink: 0,
  },
  nameRow: {
    alignItems: 'center',
    gap: 6,
  },
  coachName: {
    fontSize: 15.5,
    lineHeight: 21,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
  },
  coachVehicle: {
    fontSize: 12.5,
    lineHeight: 17.5,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  coachAddress: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  chipsRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 2,
  },
  starInline: {
    alignItems: 'center',
    gap: 3,
  },
  starVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  expInline: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  distPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 4,
  },
  distPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  durBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 4,
  },
  durBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  firstResponderPill: {
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  firstResponderText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  fromLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  coachPriceText: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  slotBar: {
    backgroundColor: DREVO_COLORS.canvas,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 7,
  },
  slotBarText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  coachBtnsRow: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  bookCoachBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookCoachText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  chatCoachBtn: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chatCoachBtnFooter: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  chatCoachText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  emptyWrap: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  stickyFooter: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    ...DREVO_SHADOWS.cardSubtle,
  },
  footerStack: {
    gap: 10,
  },
  footerSummaryBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 2,
  },
  footerSummaryLabel: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  footerSummaryPrice: {
    flexShrink: 0,
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  footerBtnsRow: {
    alignItems: 'center',
    gap: 10,
  },
  footerBackBtn: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBackText: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  primaryCta: {
    height: 52,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...DREVO_SHADOWS.button,
  },
  primaryCtaText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
