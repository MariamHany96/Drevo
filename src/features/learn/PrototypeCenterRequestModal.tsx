import React, { useEffect, useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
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
} from '@core/types';
import { Avatar, MapComponent } from '@shared/ui';
import { useStudentLocation } from '@core/hooks/useStudentLocation';
import { buildDateOptionFromIso, type UpcomingDateOption } from '@core/booking/shiftSchedule';
import { resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import { resolveCustomerDisplayPrice } from '@core/booking/pricingPolicy';
import {
  normalizeSessionDurationMinutes,
  formatSessionDurationLabel,
  calculatePackageSessionsCount,
} from '@core/booking/sessionDuration';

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

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode === 'status' && activeRequests.length > 0 ? 'status' : initialMode);
    setFormStep(1);
    setPickedDateIso(
      selectedDateIso && selectedDateIso !== 'all' ? selectedDateIso : tomorrowIso
    );
    const matchedZone = REQUEST_COACH_TIME_ZONES.find((z) => z.shift === selectedShift);
    setPickedTimeZoneId(matchedZone ? matchedZone.id : '12_16');
    setPickedPackageId(selectedPackage?.id || sortedPackages[0]?.id || '');
  }, [isOpen, initialMode, activeRequests.length]);

  const primaryRequest = activeRequests[0] || null;
  const isWaitingForFirstAccept = Boolean(
    primaryRequest &&
      ['pending', 'accepted', 'awaiting_driver_selection'].includes(primaryRequest.status)
  );

  const onCheckStatusRef = useRef(onCheckStatus);
  onCheckStatusRef.current = onCheckStatus;

  // Background poll while waiting in status view so the first accepting coach appears immediately
  useEffect(() => {
    if (!isOpen || mode !== 'status' || !primaryRequest || !isWaitingForFirstAccept) return;
    const timer = window.setInterval(() => {
      onCheckStatusRef.current(primaryRequest.id).catch(() => {});
    }, 6000);
    return () => window.clearInterval(timer);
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
    setPickedDateIso(iso);
    onSelectDateIso(iso);
  };

  const handleTimeZoneSelect = (zone: TimeRangeZoneOption) => {
    setPickedTimeZoneId(zone.id);
    onSelectShift(zone.shift);
  };

  const handleSend = async () => {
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

  return (
    <div
      data-testid="prototype-center-request-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#F6F7FA] flex flex-col yd-push overflow-hidden text-[#0A1230]"
    >
      {/* Top Header */}
      <header className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 bg-[#F6F7FA] shrink-0 max-w-lg mx-auto w-full">
        <button
          type="button"
          onClick={() => {
            if (mode === 'form' && formStep === 2) {
              setFormStep(1);
            } else if (mode === 'status' && activeRequests.length === 0) {
              setMode('form');
            } else {
              onClose();
            }
          }}
          aria-label={isRtl ? 'رجوع' : 'Back'}
          className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F0F2F7] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press shrink-0"
        >
          <ArrowLeft className="w-[22px] h-[22px] rtl:rotate-180" />
        </button>

        <div className="flex-1 min-w-0">
          <h1 className="m-0 text-[18px] leading-[24px] font-extrabold text-[#0A1230] truncate">
            {mode === 'form'
              ? isRtl
                ? 'طلب مدرب'
                : 'Request a coach'
              : isRtl
              ? 'حالة طلب المدرب'
              : 'Coach request status'}
          </h1>
          <p className="text-[12px] font-medium text-[#5F6582] truncate">
            {areaDisplay} · {gearDisplay}
          </p>
        </div>

        {activeRequests.length > 0 && (
          <button
            type="button"
            onClick={() => setMode(mode === 'form' ? 'status' : 'form')}
            className="h-9 px-3 rounded-[12px] bg-[#EBF0FF] border border-[#0044FC] text-[#0044FC] text-[12px] font-bold shrink-0 cursor-pointer yd-press"
          >
            {mode === 'form'
              ? isRtl
                ? 'متابعة الطلب'
                : 'View status'
              : isRtl
              ? 'طلب جديد'
              : 'New request'}
          </button>
        )}
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 max-w-lg mx-auto w-full space-y-4">
        {mode === 'form' ? (
          <>
            {/* Two-Step Interactive Tabs */}
            <div className="flex p-1 rounded-[16px] bg-[#E9ECF3] gap-1">
              <button
                type="button"
                data-testid="request-coach-step1-tab"
                onClick={() => setFormStep(1)}
                className={`flex-1 h-10 rounded-[12px] text-[13px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  formStep === 1
                    ? 'bg-white border-[#0044FC] text-[#0044FC] shadow-xs'
                    : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{isRtl ? '١. اليوم والوقت' : '1. Day & time'}</span>
              </button>
              <button
                type="button"
                data-testid="request-coach-step2-tab"
                onClick={() => setFormStep(2)}
                className={`flex-1 h-10 rounded-[12px] text-[13px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  formStep === 2
                    ? 'bg-white border-[#0044FC] text-[#0044FC] shadow-xs'
                    : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>{isRtl ? '٢. اختيار الباقة' : '2. Choose package'}</span>
              </button>
            </div>

            {formStep === 1 ? (
              <>
                {/* Info Banner */}
                <div className="p-4 rounded-[20px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[14px] bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[14px] font-extrabold text-[#0A1230] block">
                      {isRtl
                        ? 'إشعار فوري للمدربين — أول من يقبل يظهر لك'
                        : 'Instant alert to coaches — first to accept wins'}
                    </span>
                    <p className="text-[13px] leading-[19px] font-medium text-[#3D4466]">
                      {isRtl
                        ? 'حدد اليوم والوقت المناسبين لبدء أول حصة، وسنرسل طلبك للمدربين المعتمدين في منطقتك ليظهر لك أول مدرب متاح فوراً.'
                        : 'Choose the start date and preferred time window for your first lesson. We notify verified coaches in your area and match you right away.'}
                    </p>
                  </div>
                </div>

                {/* Preferred Day: Quick Actions (Today / Tomorrow) + Calendar Date Picker */}
                <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3">
                  <div className="space-y-0.5">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#0A1230]">
                      {isRtl ? 'تاريخ بدء أول حصة' : 'Preferred start date'}
                    </h2>
                    <p className="text-[12px] font-medium text-[#5F6582]">
                      {isRtl
                        ? 'اختر اليوم أو غداً أو حدد أي تاريخ مناسب من التقويم'
                        : 'Pick Today, Tomorrow, or choose any date from the calendar'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { iso: todayIso, labelEn: 'Today', labelAr: 'اليوم' },
                      { iso: tomorrowIso, labelEn: 'Tomorrow', labelAr: 'غداً' },
                    ].map((quick) => {
                      const active = pickedDateIso === quick.iso;
                      return (
                        <button
                          key={quick.labelEn}
                          type="button"
                          data-testid={`request-coach-quick-${quick.labelEn.toLowerCase()}`}
                          aria-pressed={active}
                          onClick={() => handleDateChange(quick.iso)}
                          className={`h-11 px-4 rounded-[14px] text-[14px] font-bold border-2 transition-colors cursor-pointer yd-press ${
                            active
                              ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                              : 'bg-[#F6F7FA] text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                          }`}
                        >
                          {isRtl ? quick.labelAr : quick.labelEn}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="request-coach-date-input"
                      className="text-[13px] font-bold text-[#3D4466] block"
                    >
                      {isRtl ? 'اختر من التقويم' : 'Select date from calendar'}
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-[#0044FC] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                      <input
                        id="request-coach-date-input"
                        data-testid="request-coach-date-picker"
                        type="date"
                        min={todayIso}
                        value={pickedDateIso}
                        onChange={(e) => handleDateChange(e.target.value)}
                        className="w-full h-[50px] ps-10 pe-4 rounded-[14px] border border-[#C9CEDB] bg-white text-[15px] font-bold text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]/50"
                      />
                    </div>
                    <p className="text-[12px] font-bold text-[#0044FC]">
                      {isRtl
                        ? `التاريخ المختار: ${formattedChosenDate}`
                        : `Selected start day: ${formattedChosenDate}`}
                    </p>
                  </div>
                </div>

                {/* Preferred Time Zones / Ranges */}
                <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3">
                  <div className="space-y-0.5">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#0A1230]">
                      {isRtl ? 'الفترة الزمنية المفضلة' : 'Preferred time window'}
                    </h2>
                    <p className="text-[12px] font-medium text-[#5F6582]">
                      {isRtl
                        ? 'اختر النطاق الزمني الأنسب لتدريبك'
                        : 'Choose the time range that fits your schedule'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {REQUEST_COACH_TIME_ZONES.map((zone) => {
                      const active = pickedTimeZoneId === zone.id;
                      return (
                        <button
                          key={zone.id}
                          type="button"
                          data-testid={`request-coach-time-${zone.id}`}
                          aria-pressed={active}
                          onClick={() => handleTimeZoneSelect(zone)}
                          className={`min-h-[46px] px-3 py-2 rounded-[14px] text-[13px] font-bold border-2 transition-colors cursor-pointer yd-press flex items-center justify-center text-center ${
                            active
                              ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                              : 'bg-[#F6F7FA] text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                          }`}
                        >
                          <span dir="ltr" className="tabular-nums">
                            {isRtl ? zone.labelAr : zone.labelEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Area & Gear Context */}
                <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[13px] font-medium text-[#5F6582]">
                      {isRtl ? 'المنطقة' : 'Area'}
                    </span>
                    <span className="text-[14px] font-bold text-[#0A1230] text-end">
                      {areaDisplay}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[13px] font-medium text-[#5F6582]">
                      {isRtl ? 'ناقل الحركة' : 'Gear'}
                    </span>
                    <span className="text-[14px] font-bold text-[#0A1230] text-end">
                      {gearDisplay}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              /* STEP 2: Package Selection */
              <>
                <div className="space-y-1">
                  <h2 className="text-[18px] leading-[24px] font-extrabold text-[#0A1230]">
                    {isRtl ? 'عايز تتعلم إيه؟ اختر باقتك' : 'Choose your training package'}
                  </h2>
                  <p className="text-[13px] font-medium text-[#5F6582]">
                    {isRtl
                      ? 'اختر عدد الحصص أو الباقة المناسبة لمستواك قبل إرسال الطلب'
                      : 'Select the lesson package that matches your learning goals'}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {sortedPackages.map((pkg) => {
                    const active = chosenPackage?.id === pkg.id;
                    const sessionsCount = calculatePackageSessionsCount(pkg.hours, 120);
                    const displayPrice = resolveCustomerDisplayPrice({
                      pkg,
                      mode: pricingDisplayMode,
                    });
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        data-testid={`request-coach-package-${pkg.id}`}
                        aria-pressed={active}
                        onClick={() => {
                          setPickedPackageId(pkg.id);
                          onSelectPackage?.(pkg);
                        }}
                        className={`w-full text-start p-4 rounded-[18px] border-2 transition-all cursor-pointer yd-press space-y-2 ${
                          active
                            ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] ring-2 ring-[#0044FC]/12'
                            : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#0044FC]/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-[15px] leading-[21px] font-extrabold ${
                                  active ? 'text-[#0044FC]' : 'text-[#0A1230]'
                                }`}
                              >
                                {isRtl ? pkg.titleAr : pkg.title}
                              </span>
                              {pkg.isPopular && (
                                <span className="text-[#8A5A00] text-[11px] font-extrabold">
                                  · {isRtl ? 'الأكثر طلباً' : 'Most Popular'}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-[12px] font-bold tabular-nums ${
                                active ? 'text-[#0044FC]/85' : 'text-[#3D4466]'
                              }`}
                            >
                              {isRtl
                                ? `${sessionsCount} ${sessionsCount === 1 ? 'حصة' : 'حصص'} · ${pkg.hours} ساعة تدريب`
                                : `${sessionsCount} ${sessionsCount === 1 ? 'lesson' : 'lessons'} · ${pkg.hours} training hours`}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                                active ? 'text-[#0044FC]' : 'text-[#0A1230]'
                              }`}
                            >
                              {displayPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                            </span>
                            <span
                              className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                                active
                                  ? 'bg-[#0044FC] border-[#0044FC] text-white'
                                  : 'bg-white border-[#C9CEDB]'
                              }`}
                            >
                              {active && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                            </span>
                          </div>
                        </div>

                        {(isRtl ? pkg.descriptionAr : pkg.description) && (
                          <p
                            className={`text-[12px] leading-[18px] font-medium ${
                              active ? 'text-[#0044FC]/80' : 'text-[#5F6582]'
                            }`}
                          >
                            {isRtl ? pkg.descriptionAr : pkg.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Organized Step 2 Summary: Date, Time & Package Price */}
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
                    <div
                      data-testid="request-coach-step2-summary"
                      className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3"
                    >
                      <span className="text-[13px] font-extrabold text-[#0A1230] block">
                        {isRtl ? 'ملخص الطلب' : 'Request summary'}
                      </span>

                      <div className="divide-y divide-[#F0F2F7] text-[13px]">
                        <div className="pb-2.5 flex items-center justify-between gap-3">
                          <span className="text-[#5F6582] font-medium">
                            {isRtl ? 'الباقة المختارة' : 'Package'}
                          </span>
                          <span className="font-bold text-[#0A1230] text-end">
                            {isRtl ? chosenPackage.titleAr : chosenPackage.title} ·{' '}
                            {chosenSessionsCount}{' '}
                            {isRtl
                              ? chosenSessionsCount === 1
                                ? 'حصة'
                                : 'حصص'
                              : chosenSessionsCount === 1
                              ? 'lesson'
                              : 'lessons'}
                          </span>
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <span className="text-[#5F6582] font-medium">
                            {isRtl ? 'تاريخ البداية والوقت' : 'Start day & time'}
                          </span>
                          <span className="font-bold text-[#0A1230] text-end tabular-nums">
                            {formattedChosenDate} ·{' '}
                            <span dir="ltr">
                              {isRtl ? chosenTimeZone.labelAr : chosenTimeZone.labelEn}
                            </span>
                          </span>
                        </div>

                        <div className="pt-2.5 flex items-center justify-between gap-3">
                          <span className="text-[#5F6582] font-bold">
                            {isRtl ? 'سعر الباقة' : 'Package price'}
                          </span>
                          <span className="text-[16px] font-extrabold text-[#0044FC] tabular-nums">
                            {chosenDisplayPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {errorMessage && (
              <div className="p-3 rounded-[14px] bg-[#FDECEA] border border-[#B42318]/25 text-[#B42318] text-[13px] font-semibold">
                {errorMessage}
              </div>
            )}
          </>
        ) : statusRequest ? (
          /* ================= STATUS VIEW ================= */
          <>
            {(() => {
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
                  <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[17px] leading-[24px] font-bold text-[#0A1230] truncate">
                        {targetTitle}
                      </span>
                      <span
                        className={`inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 ${
                          hasProposed
                            ? 'bg-[#E6F5EC] text-[#0B7A4B]'
                            : 'bg-[#FFF4DC] text-[#8A5A00]'
                        }`}
                      >
                        {hasProposed
                          ? isRtl
                            ? 'تم قبول الطلب ✓'
                            : 'Coach matched ✓'
                          : isRtl
                          ? 'قيد الانتظار'
                          : 'Pending'}
                      </span>
                    </div>

                    <p className="text-[14px] leading-[20px] font-medium text-[#3D4466]">
                      {hasProposed
                        ? isRtl
                          ? 'قبل أول مدرب طلبك وتم إرسال إشعار لك! اختر المدرب الآن لمتابعة الحجز والدفع الآمن.'
                          : 'A coach accepted your request! Choose your matched coach below to continue to booking & payment.'
                        : isRtl
                        ? 'تم إرسال إشعار لمدربي القيادة في منطقتك. أول مدرب يقبل الطلب سيظهر هنا تلقائياً.'
                        : 'Notification sent to verified coaches in your area. The first coach to accept will appear here right away.'}
                    </p>

                    <div className="pt-1 flex items-center gap-3 text-[12px] font-semibold text-[#5F6582] flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                        {statusRequest.preferredDate} · {statusRequest.preferredTime}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#0044FC]" />
                        {isRtl
                          ? statusRequest.locationAreaAr || statusRequest.locationArea
                          : statusRequest.locationArea}
                      </span>
                    </div>
                  </div>

                  {isPending && (
                    <div className="space-y-2.5">
                      <div className="p-3.5 rounded-[16px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-center gap-3 text-[13px] text-[#0A1230]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0044FC] animate-pulse shrink-0" />
                        <span className="font-semibold">
                          {isRtl
                            ? 'جاري انتظار أول قبول من مدرب متاح (تحديث تلقائي)...'
                            : 'Listening for the first available coach to accept (auto-updating)...'}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={checkingId === statusRequest.id}
                        onClick={() => handleManualCheck(statusRequest.id)}
                        className="w-full h-[52px] rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                      >
                        <RefreshCw
                          className={`w-4 h-4 ${
                            checkingId === statusRequest.id ? 'animate-spin' : ''
                          }`}
                        />
                        <span>
                          {checkingId === statusRequest.id
                            ? isRtl
                              ? 'جاري التحقق...'
                              : 'Checking...'
                            : isRtl
                            ? 'تحديث حالة الطلب'
                            : 'Check status'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onChatWithTarget({
                            bookingId: statusRequest.id,
                            partnerName: isRtl ? 'منسق التدريب' : 'Booking Coordinator',
                            pickupLocation: areaDisplay,
                            recipientRole: 'center_manager',
                            requestId: statusRequest.id,
                            centerId: statusRequest.centerId,
                          })
                        }
                        className="w-full h-[52px] rounded-[14px] bg-white border border-[#E4E7EF] text-[#0A1230] font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                      >
                        <MessageCircle className="w-4 h-4 text-[#0044FC]" />
                        <span>{isRtl ? 'محادثة المنسق' : 'Chat with coordinator'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={cancellingId === statusRequest.id}
                        onClick={() => handleCancel(statusRequest.id)}
                        className="w-full h-[52px] rounded-[14px] bg-white border border-[#E4E7EF] text-[#B42318] font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                      >
                        <X className="w-4 h-4" />
                        <span>{isRtl ? 'إلغاء الطلب' : 'Cancel request'}</span>
                      </button>
                    </div>
                  )}

                  {/* Matched Coaches (Pickup point selector appears ONLY when a coach is matched and has defined points) */}
                  {hasProposed && statusRequest.proposedDrivers && (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[17px] leading-[24px] font-bold text-[#0A1230]">
                          {statusRequest.proposedDrivers.length === 1
                            ? isRtl
                              ? 'أول مدرب قبل الطلب'
                              : 'First coach to accept'
                            : isRtl
                            ? 'المدربون المتاحون'
                            : 'Available coaches'}
                        </h2>
                        <span className="text-[12px] font-bold text-[#0B7A4B]">
                          {isRtl ? 'جاهز للحجز ✓' : 'Ready to book ✓'}
                        </span>
                      </div>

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
                        const chosenPoint =
                          selectedPointByDriver[drv.driverId] || drvPoints[0];

                        return (
                          <div
                            key={drv.driverId}
                            data-testid={`modal-proposed-coach-${drv.driverId}`}
                            className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3 shadow-xs"
                          >
                            <div className="flex items-start gap-3.5">
                              <Avatar
                                src={coach.avatar}
                                name={isRtl ? coach.nameAr || coach.name : coach.name}
                                size="lg"
                                verified
                              />
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <h3 className="text-[16px] font-bold text-[#0A1230] truncate">
                                    {isRtl ? coach.nameAr || coach.name : coach.name}
                                  </h3>
                                  <ShieldCheck className="w-[18px] h-[18px] text-[#0044FC] shrink-0" />
                                </div>
                                <p className="text-[13px] font-medium text-[#5F6582] truncate">
                                  {isRtl ? coachLoc.ar : coachLoc.en} · {coach.vehicleModel}
                                </p>
                                {drvAddress && (
                                  <p className="text-[12px] font-medium text-[#3D4466] truncate">
                                    {drvAddress}
                                  </p>
                                )}
                                <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#0A1230] tabular-nums flex-wrap">
                                  <Star className="w-4 h-4 fill-[#FFB547] text-[#B26A00] shrink-0" />
                                  <span>{coach.rating ? coach.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                                  <span className="font-medium text-[#5F6582]">
                                    · {gearDisplay} · {coach.experienceYears || 5}{' '}
                                    {isRtl ? 'سنوات' : 'yrs'}
                                  </span>
                                  {distKm !== null && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EBF0FF] text-[#0044FC] text-[11px] font-bold">
                                      <Navigation className="w-3 h-3" />
                                      {isRtl ? `يبعد ${distKm} كم` : `${distKm} km away`}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F6F7FA] border border-[#E4E7EF] text-[#3D4466] text-[11px] font-bold">
                                    <Clock className="w-3 h-3 text-[#0044FC]" />
                                    {formatSessionDurationLabel(
                                      normalizeSessionDurationMinutes(
                                        drv.sessionDurationMinutes ??
                                          statusRequest.sessionDurationMinutes,
                                        120
                                      ),
                                      isRtl,
                                      true
                                    )}
                                  </span>
                                </div>
                                {idx === 0 && (
                                  <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-[#E6F5EC] text-[#0B7A4B] text-[12px] font-bold">
                                    {isRtl ? 'أول استجابة' : 'First responder'}
                                  </span>
                                )}
                              </div>

                              <div className="text-end shrink-0">
                                <span className="text-[12px] font-medium text-[#5F6582] block">
                                  {isRtl ? 'من' : 'from'}
                                </span>
                                <span className="text-[15px] font-extrabold text-[#0A1230] whitespace-nowrap tabular-nums">
                                  {coachPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                                </span>
                              </div>
                            </div>

                            {openSlots.length > 0 && (
                              <div className="text-[12px] font-semibold text-[#3D4466] bg-[#F6F7FA] px-3 py-2 rounded-[12px] flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                                <span>
                                  {isRtl ? 'الموعد المؤكد: ' : 'Confirmed slot: '}
                                  {openSlots[0].date} · {openSlots[0].timeSlot}
                                </span>
                              </div>
                            )}

                            {(drvCoords || drvPoints.length > 0) && (
                              <MapComponent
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
                                heightClassName="h-[190px]"
                                zoom={13}
                                isRtl={isRtl}
                              />
                            )}

                            <div className="flex items-center gap-2.5 pt-1">
                              <button
                                type="button"
                                onClick={() => onBookProposedDriver(statusRequest, drv, chosenPoint)}
                                className="flex-1 h-[48px] px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                              >
                                <span>{isRtl ? 'احجز مع المدرب' : 'Book coach'}</span>
                              </button>
                              <button
                                type="button"
                                aria-label={isRtl ? 'محادثة المدرب' : 'Chat with coach'}
                                onClick={() =>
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
                                className="h-[48px] px-4 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] font-bold text-[14px] flex items-center justify-center gap-1.5 cursor-pointer yd-press shrink-0"
                              >
                                <MessageCircle className="w-[18px] h-[18px]" />
                                <span>{isRtl ? 'محادثة' : 'Chat'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </>
        ) : (
          <div className="py-12 text-center space-y-3">
            <p className="text-[15px] text-[#5F6582]">
              {isRtl ? 'لا يوجد طلب نشط حالياً.' : 'No active request right now.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setFormStep(1);
                setMode('form');
              }}
              className="h-[48px] px-6 rounded-[14px] bg-[#0044FC] text-white font-bold text-[15px] cursor-pointer"
            >
              {isRtl ? 'إرسال طلب جديد' : 'Send a request'}
            </button>
          </div>
        )}
      </div>

      {/* Sticky Bottom CTA in Form Mode */}
      {mode === 'form' && (
        <div className="flex-none px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full">
          {formStep === 1 ? (
            <button
              type="button"
              data-testid="request-coach-next-step-btn"
              onClick={() => setFormStep(2)}
              className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
            >
              <span>{isRtl ? 'التالي: اختيار الباقة' : 'Next: Choose package'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setFormStep(1)}
                className="h-[52px] px-5 rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] font-bold text-[15px] cursor-pointer yd-press shrink-0"
              >
                {isRtl ? 'السابق' : 'Back'}
              </button>
              <button
                type="button"
                data-testid="prototype-send-center-request-btn"
                disabled={submitting}
                onClick={handleSend}
                className="flex-1 h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
              >
                <Send className="w-[18px] h-[18px]" />
                <span>
                  {submitting
                    ? isRtl
                      ? 'جاري إرسال الطلب...'
                      : 'Sending request...'
                    : isRtl
                    ? 'إرسال طلب المدرب'
                    : 'Request coach'}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
