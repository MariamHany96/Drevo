import { closedTimeText, openTimesMessage, useOpenTimes } from '@core/client/useOpenTimes';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Film,
  Loader2,
  Lock,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type {
  CenterPoint,
  Coordinates,
  CoursePackage,
  Instructor,
  PackageBookingStrategy,
  PricingDisplayMode,
  ShiftId,
} from '@core/types';
import { calculateHaversineDistance } from '@core/utils/geoDistance';
import { useStudentLocation } from '@core/hooks/useStudentLocation';
import { ApiService } from '@core/api/apiService';
import {
  SHIFT_MAP,
  getDriverAvailableShiftsForDay,
  getUpcomingDates,
  type UpcomingDateOption,
} from '@core/booking/shiftSchedule';
import { resolveCustomerDisplayPrice } from '@core/booking/pricingPolicy';
import { resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import {
  resolveSessionDurationMinutes,
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
} from '@core/booking/sessionDuration';
import {
  formatPackageLearnItemText,
  mapAssignedPackageToCoursePackage,
} from '@core/booking/centerPackages';
import { getExperienceYears, formatVehicleTypeLabel } from './InstructorCard';
import { Avatar, MapComponent } from '@shared/ui';

export type JourneyStep = 'coach' | 'package' | 'slot' | 'review';

export interface CoachBookingJourneyModalProps {
  isOpen: boolean;
  instructor: Instructor | null;
  isRtl: boolean;
  isMyCoach?: boolean;
  packages: CoursePackage[];
  initialPackage: CoursePackage;
  pricingDisplayMode?: PricingDisplayMode;
  pickupArea?: string;
  studentCoordinates?: Coordinates | null;
  initialStep?: JourneyStep;
  initialDate?: string;
  initialTimeSlot?: string;
  initialShiftId?: ShiftId;
  onClose: () => void;
  onOpenMedia: (coach: Instructor, tab?: 'reels' | 'gallery' | 'about') => void;
  onOpenReviews: (coach: Instructor) => void;
  onProceedToPayment: (params: {
    instructor: Instructor;
    pkg: CoursePackage;
    date: string;
    timeSlot: string;
    strategy: PackageBookingStrategy;
    selectedPoint?: CenterPoint;
    pickupCoordinates?: Coordinates;
  }) => void;
}

interface ReviewPreviewItem {
  id: string;
  studentName: string;
  rating: number;
  comment: string;
}

export const CoachBookingJourneyModal: React.FC<CoachBookingJourneyModalProps> = ({
  isOpen,
  instructor,
  isRtl,
  isMyCoach = false,
  packages,
  initialPackage,
  pricingDisplayMode = 'center_value',
  pickupArea,
  studentCoordinates,
  initialStep = 'coach',
  initialDate,
  initialTimeSlot,
  onClose,
  onOpenMedia,
  onOpenReviews,
  onProceedToPayment,
}) => {
  const { coords: fallbackStudentCoords } = useStudentLocation(
    pickupArea || instructor?.locationArea,
    instructor?.locationAreaAr
  );
  const resolvedStudentCoords = studentCoordinates || fallbackStudentCoords;

  const upcomingDays = useMemo(() => getUpcomingDates(7), []);
  const [step, setStep] = useState<JourneyStep>(initialStep);
  const [chosenPackageId, setChosenPackageId] = useState<string>(initialPackage.id);
  const [chosenStrategy, setChosenStrategy] = useState<PackageBookingStrategy>('rolling_session');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(1);
  const [selectedSlotLabel, setSelectedSlotLabel] = useState<string>(initialTimeSlot || '');
  const [slotError, setSlotError] = useState<string | null>(null);
  const [topReviews, setTopReviews] = useState<ReviewPreviewItem[]>([]);
  const [liveAssignedPackages, setLiveAssignedPackages] = useState<CoursePackage[] | null>(null);
  const [loadingPackages, setLoadingPackages] = useState<boolean>(false);
  const [packagesFetchError, setPackagesFetchError] = useState<string | null>(null);
  const [packagesLoadedFromApi, setPackagesLoadedFromApi] = useState<boolean>(false);
  const [selectedPointId, setSelectedPointId] = useState<string | undefined>(
    instructor?.points?.[0]?.id
  );

  const isCenterCoach = Boolean(
    instructor?.centerId ||
      instructor?.providerType === 'center_driver' ||
      instructor?.isCenterManaged
  );

  const loadInstructorPackages = useCallback(
    async (targetInstructorId: string, isCancelled?: () => boolean) => {
      setLoadingPackages(true);
      setPackagesFetchError(null);
      try {
        const res = await ApiService.getInstructorPackagesResult(targetInstructorId);
        if (isCancelled?.()) return;
        if (res.ok) {
          const active = res.packages.filter((p) => p.enabled !== false && p.active !== false);
          const mapped = active.map(mapAssignedPackageToCoursePackage);
          setLiveAssignedPackages(mapped);
          setPackagesLoadedFromApi(true);
          setChosenPackageId((prev) =>
            mapped.length > 0 && mapped.some((m) => m.id === prev) ? prev : mapped[0]?.id || ''
          );
        } else {
          setPackagesFetchError(
            (isRtl ? res.errorAr || res.error : res.error) ||
              (isRtl ? 'تعذر تحميل باقات المدرب' : 'Failed to load instructor packages')
          );
          setPackagesLoadedFromApi(true);
        }
      } catch {
        if (isCancelled?.()) return;
        setPackagesFetchError(
          isRtl ? 'تعذر الاتصال بالخادم لتحميل الباقات' : 'Could not reach server to load packages'
        );
        setPackagesLoadedFromApi(true);
      } finally {
        if (!isCancelled?.()) setLoadingPackages(false);
      }
    },
    [isRtl]
  );

  useEffect(() => {
    if (!isOpen || !instructor) return;
    setStep(initialStep);
    setLiveAssignedPackages(null);
    setPackagesLoadedFromApi(false);
    setPackagesFetchError(null);
    setChosenPackageId(initialPackage.id);
    setChosenStrategy('rolling_session');
    setSelectedPointId(instructor.points?.[0]?.id);
    const matchedDayIdx = initialDate
      ? upcomingDays.findIndex(
          (d) =>
            d.displayLabelEn === initialDate ||
            d.displayLabelAr === initialDate ||
            d.isoDate === initialDate
        )
      : -1;
    setSelectedDayIdx(matchedDayIdx >= 0 ? matchedDayIdx : Math.min(1, upcomingDays.length - 1));
    setSelectedSlotLabel(initialTimeSlot || '');
    setSlotError(null);

    let mounted = true;
    loadInstructorPackages(instructor.id, () => !mounted);

    ApiService.getInstructorRatings(instructor.id)
      .then((res) => {
        if (!mounted) return;
        if (res?.reviews && Array.isArray(res.reviews)) {
          setTopReviews(res.reviews.slice(0, 2));
        } else {
          setTopReviews([]);
        }
      })
      .catch(() => {
        if (mounted) setTopReviews([]);
      });
    return () => {
      mounted = false;
    };
  }, [
    isOpen,
    instructor?.id,
    initialStep,
    initialPackage.id,
    initialDate,
    initialTimeSlot,
    upcomingDays,
    loadInstructorPackages,
  ]);

  const activeDay: UpcomingDateOption | undefined =
    upcomingDays[selectedDayIdx] || upcomingDays[1] || upcomingDays[0];

  const preloadedAssignedPackages = useMemo(() => {
    if (!instructor?.assignedPackages || instructor.assignedPackages.length === 0) return [];
    return instructor.assignedPackages
      .filter((p) => p.enabled !== false && p.active !== false)
      .map(mapAssignedPackageToCoursePackage);
  }, [instructor?.assignedPackages]);

  const effectivePackages = useMemo(() => {
    if (isCenterCoach) {
      if (packagesLoadedFromApi) {
        if (liveAssignedPackages !== null) return liveAssignedPackages;
        return preloadedAssignedPackages;
      }
      return preloadedAssignedPackages;
    }
    if (liveAssignedPackages && liveAssignedPackages.length > 0) return liveAssignedPackages;
    if (preloadedAssignedPackages.length > 0) return preloadedAssignedPackages;
    return packages;
  }, [
    isCenterCoach,
    packagesLoadedFromApi,
    liveAssignedPackages,
    preloadedAssignedPackages,
    packages,
  ]);

  const activePackage: CoursePackage | undefined =
    effectivePackages.find((p) => p.id === chosenPackageId) ||
    effectivePackages[0] ||
    (isCenterCoach ? undefined : initialPackage);

  const sessionDurationMinutes =
    activePackage?.isCenterPackage && activePackage.sessionDurationMinutes
      ? activePackage.sessionDurationMinutes
      : resolveSessionDurationMinutes(instructor);

  const openTimes = useOpenTimes(instructor?.id, activeDay?.isoDate, sessionDurationMinutes, isOpen);
  const openTimesNote = openTimesMessage(openTimes, isRtl);
  const daySlotOptions = openTimes.times.map((t) => ({ ...t, taken: !t.open }));

  if (!isOpen || !instructor) return null;

  const firstPkgForPrice = effectivePackages[0] || (isCenterCoach ? undefined : initialPackage);
  const startingPriceEgp: number | null = firstPkgForPrice
    ? firstPkgForPrice.isCenterPackage
      ? Math.min(...effectivePackages.map((p) => p.priceEgp))
      : resolveCustomerDisplayPrice({
          pkg: firstPkgForPrice,
          coach: instructor,
          mode: pricingDisplayMode,
        })
    : null;

  const activePackagePriceEgp = activePackage
    ? activePackage.isCenterPackage
      ? activePackage.priceEgp
      : resolveCustomerDisplayPrice({
          pkg: activePackage,
          coach: instructor,
          mode: pricingDisplayMode,
        })
    : 0;

  const experienceYears = getExperienceYears(instructor);
  const vehicleLabel = formatVehicleTypeLabel(instructor, isRtl);
  const coachName = isRtl ? instructor.nameAr || instructor.name : instructor.name;
  const coachFirst = coachName.split(' ')[0] || coachName;
  const areaLabels = resolveAreaBilingualLabels(
    instructor.locationArea || instructor.locationAreaAr
  );
  const areasDisplay = isRtl ? areaLabels.ar : areaLabels.en;

  const gearDisplay =
    instructor.transmission === 'both'
      ? isRtl
        ? 'أوتوماتيك ومانيوال'
        : 'Automatic & Manual'
      : instructor.transmission === 'automatic'
      ? isRtl
        ? 'أوتوماتيك'
        : 'Automatic'
      : isRtl
      ? 'مانيوال'
      : 'Manual';

  const coachShifts = getDriverAvailableShiftsForDay(instructor, undefined);
  const worksDisplay =
    coachShifts.length > 0
      ? coachShifts
          .map((sid) => (isRtl ? SHIFT_MAP[sid].shortLabelAr : SHIFT_MAP[sid].shortLabelEn))
          .join(' · ')
      : isRtl
      ? 'صباحي ومسائي (٨ ص – ١٢ ص)'
      : 'Morning & Evening (8 AM – 12 AM)';

  const selectedDateDisplay = activeDay
    ? isRtl
      ? activeDay.displayLabelAr
      : activeDay.displayLabelEn
    : initialDate || (isRtl ? 'غداً' : 'Tomorrow');

  const instructorCoords =
    instructor.coordinates ||
    (typeof instructor.lat === 'number' && typeof instructor.lng === 'number'
      ? { lat: instructor.lat, lng: instructor.lng }
      : undefined);
  const instructorPoints = instructor.points || [];
  const chosenPoint = instructorPoints.find((pt) => pt.id === selectedPointId);
  const distanceKm = instructorCoords
    ? calculateHaversineDistance(
        resolvedStudentCoords.lat,
        resolvedStudentCoords.lng,
        instructorCoords.lat,
        instructorCoords.lng
      )
    : null;

  const handleBack = () => {
    setSlotError(null);
    if (step === 'review') {
      setStep('slot');
    } else if (step === 'slot') {
      setStep('package');
    } else if (step === 'package') {
      setStep('coach');
    } else {
      onClose();
    }
  };

  const handleSlotContinue = () => {
    const firstAvailable = daySlotOptions.find((s) => !s.taken)?.label || '';
    const finalSlot = selectedSlotLabel || firstAvailable;
    if (!finalSlot) {
      setSlotError(
        isRtl ? 'اختر موعداً متاحاً للمتابعة.' : 'Pick an available time slot to continue.'
      );
      return;
    }
    setSelectedSlotLabel(finalSlot);
    setSlotError(null);
    setStep('review');
  };

  return (
    <div
      data-testid="coach-booking-journey-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#F6F7FA] flex flex-col yd-push overflow-hidden text-[#0A1230]"
    >
      {/* Top Fixed Header with Unified Step Progress */}
      <header className="px-5 pt-[max(1.1rem,env(safe-area-inset-top))] pb-3 bg-white border-b border-[#E4E7EF] shrink-0">
        <div className="max-w-lg mx-auto w-full space-y-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label={isRtl ? 'رجوع' : 'Back'}
              className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-[#F6F7FA] hover:bg-[#EBEEF5] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press transition-colors"
            >
              <ArrowLeft className="w-[20px] h-[20px] yd-flip" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h1 className="m-0 text-[16px] leading-[22px] font-extrabold text-[#0A1230] truncate">
                  {step === 'coach'
                    ? isRtl
                      ? 'ملف المدرب'
                      : 'Coach profile'
                    : step === 'package'
                    ? isRtl
                      ? 'اختر الباقة'
                      : 'Choose package'
                    : step === 'slot'
                    ? isRtl
                      ? 'الموعد ونقطة الالتقاء'
                      : 'Time & pickup map'
                    : isRtl
                    ? 'مراجعة وتأكيد الحجز'
                    : 'Review booking'}
                </h1>
                <span className="text-[11px] font-bold font-mono tabular-nums text-[#0044FC] shrink-0">
                  {step === 'coach' ? '1/4' : step === 'package' ? '2/4' : step === 'slot' ? '3/4' : '4/4'}
                </span>
              </div>
              <p className="m-0 text-[12px] leading-[17px] font-medium text-[#5F6582] truncate">
                {step === 'coach'
                  ? areasDisplay
                  : isRtl
                  ? `مع ${coachName} · الخطوة التالية: الدفع`
                  : `with ${coachName} · Next: Payment`}
              </p>
            </div>
          </div>

          {/* Segmented Journey Bar */}
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {(['coach', 'package', 'slot', 'review'] as JourneyStep[]).map((sKey, idx) => {
              const currentIdx = (['coach', 'package', 'slot', 'review'] as JourneyStep[]).indexOf(step);
              const active = idx <= currentIdx;
              const isDone = idx < currentIdx;
              return (
                <button
                  key={sKey}
                  type="button"
                  disabled={!isDone}
                  onClick={() => {
                    if (isDone) setStep(sKey);
                  }}
                  className={`h-1.5 rounded-full transition-all ${
                    active ? 'bg-[#0044FC]' : 'bg-[#E4E7EF]'
                  } ${isDone ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                />
              );
            })}
          </div>
        </div>
      </header>

      {/* Scrollable Screen Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-4 pb-6 max-w-lg mx-auto w-full">
        {/* ═══════════════════════════════════════════════════════════════════
            STEP 1: scr.coach — Coach Profile
            ═══════════════════════════════════════════════════════════════════ */}
        {step === 'coach' && (
          <div className="flex flex-col gap-4">
            {/* Hero Profile Card */}
            <section className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 flex flex-col items-center text-center gap-2.5">
              <div className="w-[84px] h-[84px] rounded-full bg-[#EBF0FF] ring-2 ring-[#D6E0FF] text-[#0044FC] flex items-center justify-center text-[30px] font-extrabold overflow-hidden shrink-0">
                <Avatar src={instructor.avatar} name={coachName} size="xl" verified={instructor.verified !== false} />
              </div>
              <div className="space-y-1">
                <h2 className="m-0 text-[21px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                  {coachName}
                </h2>
                <div className="inline-flex items-center justify-center gap-1.5 text-[12px] font-bold text-[#0B7A4B]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {isRtl
                      ? 'تمت مراجعة الهوية والرخصة'
                      : 'ID and licence reviewed'}
                  </span>
                  {isMyCoach && (
                    <span className="text-[#0044FC] font-extrabold">
                      · {isRtl ? 'مدربك الحالي' : 'Your coach'}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* 3-Column Metrics Card */}
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] grid grid-cols-3 divide-x divide-[#E4E7EF] rtl:divide-x-reverse py-3.5 px-2">
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[20px] leading-[26px] font-extrabold text-[#0A1230] tabular-nums">
                  {instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}
                </span>
                <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                  {isRtl ? 'التقييم' : 'Rating'}
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[20px] leading-[26px] font-extrabold text-[#0A1230] tabular-nums">
                  {instructor.completedLessons ?? 0}
                </span>
                <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                  {isRtl ? 'حصص مكتملة' : 'Lessons'}
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[20px] leading-[26px] font-extrabold text-[#0A1230] tabular-nums">
                  {isRtl ? `${experienceYears} سنوات` : `${experienceYears} yrs`}
                </span>
                <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                  {isRtl ? 'الخبرة' : 'Experience'}
                </span>
              </div>
            </div>

            {/* Coach Specs Card */}
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex flex-col gap-3">
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'السيارة' : 'Car'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end">
                  {instructor.vehicleModel}
                  {instructor.vehicleYear ? ` (${instructor.vehicleYear})` : ''}
                </span>
              </div>
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'ناقل الحركة' : 'Gear'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end">
                  {gearDisplay}
                </span>
              </div>
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'المناطق' : 'Areas'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end">
                  {areasDisplay}
                </span>
              </div>
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'المواعيد' : 'Works'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end">
                  {worksDisplay}
                </span>
              </div>
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'مدة الحصة' : 'Lesson duration'}
                </span>
                <span className="text-[15px] leading-[22px] font-bold text-[#0044FC] text-end tabular-nums">
                  {formatSessionDurationLabel(sessionDurationMinutes, isRtl)}
                </span>
              </div>
              {distanceKm !== null && (
                <div className="flex justify-between gap-4 items-baseline">
                  <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                    {isRtl ? 'المسافة من موقعك' : 'Distance from you'}
                  </span>
                  <span className="text-[15px] leading-[22px] font-bold text-[#0044FC] text-end tabular-nums inline-flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5" />
                    {distanceKm} {isRtl ? 'كم' : 'km'}
                  </span>
                </div>
              )}
              {(instructor.address || instructor.addressAr) && (
                <div className="flex justify-between gap-4 items-baseline">
                  <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                    {isRtl ? 'العنوان' : 'Address'}
                  </span>
                  <span className="text-[14px] leading-[20px] font-semibold text-[#0A1230] text-end">
                    {isRtl
                      ? instructor.addressAr || instructor.address
                      : instructor.address || instructor.addressAr}
                  </span>
                </div>
              )}
            </div>

            {(instructorCoords || instructorPoints.length > 0) && (
              <section className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="m-0 text-[15px] leading-[22px] font-bold text-[#0A1230] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#0044FC]" />
                    <span>
                      {instructorPoints.length > 0
                        ? isRtl
                          ? 'الموقع ونقاط التجمع (اختر نقطتك)'
                          : 'Location & Pickup Points'
                        : isRtl
                        ? 'موقع الكابتن على خرائط جوجل'
                        : 'Coach Location on Google Maps'}
                    </span>
                  </h3>
                  {distanceKm !== null && (
                    <span className="text-[12px] font-bold text-[#0044FC] font-mono tabular-nums">
                      {distanceKm} {isRtl ? 'كم' : 'km'}
                    </span>
                  )}
                </div>
                <MapComponent
                  centerName={coachName}
                  address={
                    isRtl
                      ? instructor.addressAr || instructor.address || areasDisplay
                      : instructor.address || instructor.addressAr || areasDisplay
                  }
                  coordinates={instructorCoords}
                  studentCoordinates={resolvedStudentCoords}
                  points={instructorPoints}
                  selectedPointId={selectedPointId}
                  onSelectPoint={(ptId) => setSelectedPointId(ptId)}
                  heightClassName="h-[200px]"
                  zoom={13}
                  isRtl={isRtl}
                />
              </section>
            )}

            {/* About */}
            <section className="flex flex-col gap-2">
              <h3 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
                {isRtl ? 'نبذة عن المدرب' : 'About'}
              </h3>
              <p className="m-0 text-[15px] leading-[22px] font-medium text-[#3D4466]">
                {isRtl
                  ? instructor.bioAr ||
                    instructor.bio ||
                    'مدرب قيادة معتمد من دريفو بسيارة مجهزة بدواسات تحكم مزدوجة لتدريب آمن وهادئ.'
                  : instructor.bio ||
                    'Drevo verified driving coach with a dual-control training car for calm, structured sessions.'}
              </p>
            </section>

            {/* Lesson Clips & Car Photos Button */}
            <button
              type="button"
              onClick={() => onOpenMedia(instructor, 'reels')}
              className="bg-white border border-[#E4E7EF] rounded-[20px] px-4 py-3.5 flex items-center gap-3.5 cursor-pointer w-full text-start yd-press hover:border-[#0044FC]/40 transition-colors"
            >
              <span className="w-11 h-[60px] rounded-[12px] bg-[#0A1230] text-white flex items-center justify-center shrink-0">
                <Film className="w-6 h-6" />
              </span>
              <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="text-[15px] leading-[22px] font-bold text-[#0A1230]">
                  {isRtl ? 'مقاطع الشرح وصور السيارة' : 'Lesson clips and car photos'}
                </span>
                <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                  {isRtl
                    ? 'فيديوهات قصيرة من داخل حصص هذا المدرب'
                    : 'Short vertical clips from this coach'}
                </span>
              </span>
              <ChevronRight className="w-[18px] h-[18px] text-[#5F6582] shrink-0 yd-flip" />
            </button>

            {/* Reviews Section */}
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
                  {isRtl ? 'التقييمات' : 'Reviews'}
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenReviews(instructor)}
                  className="h-11 px-1 border-0 bg-transparent text-[#0044FC] text-[14px] font-bold cursor-pointer hover:underline"
                >
                  {isRtl
                    ? `عرض الكل (${instructor.reviewsCount || 0})`
                    : `See all ${instructor.reviewsCount || 0}`}
                </button>
              </div>

              {topReviews.length > 0 ? (
                topReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white border border-[#E4E7EF] rounded-[20px] px-4 py-3.5 flex flex-col gap-1.5"
                  >
                    <div className="flex justify-between gap-3">
                      <span className="text-[14px] font-bold text-[#0A1230]">
                        {rev.studentName}
                      </span>
                      <span className="text-[13px] font-bold text-[#8A5200] flex items-center gap-1 tabular-nums">
                        <Star className="w-3.5 h-3.5 text-[#B26A00] fill-[#FFB547]" />
                        <span>{rev.rating ? rev.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                      </span>
                    </div>
                    {rev.comment && (
                      <p className="m-0 text-[14px] leading-[20px] font-medium text-[#3D4466]">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenReviews(instructor)}
                  className="bg-white border border-[#E4E7EF] rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 text-start cursor-pointer yd-press"
                >
                  <div className="flex items-center gap-2.5">
                    <Star className="w-4 h-4 text-[#B26A00] fill-[#FFB547]" />
                    <span className="text-[14px] font-semibold text-[#0A1230] tabular-nums">
                      {instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'} / 5.0 ·{' '}
                      {isRtl
                        ? `${instructor.reviewsCount || 0} تقييم متدربين`
                        : `${instructor.reviewsCount || 0} verified student reviews`}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#5F6582] yd-flip" />
                </button>
              )}
            </section>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 2: scr.package — Choose a Package
            ═══════════════════════════════════════════════════════════════════ */}
        {step === 'package' && (
          <div className="flex flex-col gap-4">
            {loadingPackages && effectivePackages.length === 0 ? (
              <div className="bg-white border border-[#E4E7EF] rounded-[20px] px-5 py-8 flex flex-col items-center justify-center gap-2.5 text-center">
                <Loader2 className="w-5 h-5 text-[#0044FC] animate-spin" />
                <span className="text-[15px] font-bold text-[#0A1230]">
                  {isRtl ? 'جاري تحميل باقات المدرب...' : 'Loading instructor packages...'}
                </span>
              </div>
            ) : packagesFetchError && effectivePackages.length === 0 && isCenterCoach ? (
              <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[20px] px-5 py-6 flex flex-col items-center justify-center gap-2.5 text-center">
                <AlertCircle className="w-6 h-6 text-[#DC2626]" />
                <span className="text-[15px] font-bold text-[#991B1B]">
                  {isRtl ? 'تعذر تحميل الباقات' : 'Unable to load packages'}
                </span>
                <p className="m-0 text-[13px] font-medium text-[#B91C1C]">
                  {packagesFetchError}
                </p>
                <button
                  type="button"
                  onClick={() => loadInstructorPackages(instructor.id)}
                  className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-bold cursor-pointer yd-press"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إعادة المحاولة' : 'Retry'}</span>
                </button>
              </div>
            ) : effectivePackages.length === 0 ? (
              <div className="bg-white border border-[#E4E7EF] rounded-[20px] px-5 py-8 flex flex-col items-center justify-center gap-2.5 text-center">
                <span className="text-[15px] font-bold text-[#0A1230]">
                  {isRtl
                    ? 'لا توجد باقات متاحة حالياً لهذا المدرب'
                    : 'No packages are currently assigned to this instructor'}
                </span>
                <p className="m-0 text-[13px] font-medium text-[#5F6582]">
                  {isRtl
                    ? 'سيتم عرض الباقات هنا بمجرد إسنادها لهذا المدرب من المركز.'
                    : 'Packages will appear here once the center assigns them to this instructor.'}
                </p>
                <button
                  type="button"
                  onClick={() => loadInstructorPackages(instructor.id)}
                  className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] border border-[#0044FC] bg-[#EBF0FF] text-[#0044FC] text-[13px] font-bold cursor-pointer yd-press"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
                </button>
              </div>
            ) : (
              <>
                {loadingPackages && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] bg-[#EBF0FF] text-[#0044FC] text-[12px] font-semibold">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>
                      {isRtl ? 'جاري تحديث باقات المدرب...' : 'Refreshing packages...'}
                    </span>
                  </div>
                )}
                {packagesFetchError && isCenterCoach && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[12px] font-semibold">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
                    <span className="flex-1 min-w-0">{packagesFetchError}</span>
                    <button
                      type="button"
                      onClick={() => loadInstructorPackages(instructor.id)}
                      className="text-[#B45309] font-bold underline cursor-pointer shrink-0"
                    >
                      {isRtl ? 'تحديث' : 'Retry'}
                    </button>
                  </div>
                )}
                <div className="flex flex-col gap-2.5">
                  {effectivePackages.map((pkg) => {
                    const on = activePackage?.id === pkg.id;
                    const priceEgp = pkg.isCenterPackage
                      ? pkg.priceEgp
                      : resolveCustomerDisplayPrice({
                          pkg,
                          coach: instructor,
                          mode: pricingDisplayMode,
                        });
                    const pkgDurationMins =
                      pkg.isCenterPackage && pkg.sessionDurationMinutes
                        ? pkg.sessionDurationMinutes
                        : sessionDurationMinutes;
                    const lessonCount =
                      pkg.isCenterPackage && pkg.sessionsCount
                        ? pkg.sessionsCount
                        : calculatePackageSessionsCount(pkg.hours, pkgDurationMins);
                    const perLesson = Math.round(priceEgp / Math.max(1, lessonCount));
                    const learnList =
                      pkg.learnItems && pkg.learnItems.length > 0
                        ? pkg.learnItems.map((it) => formatPackageLearnItemText(it, isRtl))
                        : isRtl
                        ? pkg.featuresAr || []
                        : pkg.features || [];
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setChosenPackageId(pkg.id)}
                        className={`w-full text-start px-4 py-3.5 rounded-[16px] flex flex-col gap-2.5 cursor-pointer yd-press transition-all border-2 ${
                          on
                            ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] ring-2 ring-[#0044FC]/12'
                            : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#C9CEDB]'
                        }`}
                      >
                        <span className="w-full flex items-center gap-3">
                          <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                            <span
                              className={`text-[15px] leading-[22px] font-bold ${
                                on ? 'text-[#0044FC]' : 'text-[#0A1230]'
                              }`}
                            >
                              {isRtl
                                ? `${pkg.titleAr || pkg.title} · ${pkg.hours} ساعة`
                                : `${pkg.title} · ${pkg.hours} hours`}
                            </span>
                            <span className="text-[12px] leading-[18px] font-medium text-[#5F6582] tabular-nums">
                              {isRtl
                                ? `${lessonCount} حصص · ${formatSessionDurationLabel(pkgDurationMins, true, true)}/حصة (${perLesson.toLocaleString()} ج.م/حصة)`
                                : `${lessonCount} lessons · ${formatSessionDurationLabel(pkgDurationMins, false, true)} (${perLesson.toLocaleString()} EGP/lesson)`}
                            </span>
                          </span>
                          <span className="text-[15px] font-extrabold text-[#0A1230] whitespace-nowrap tabular-nums">
                            {priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </span>
                          {on && (
                            <span className="w-6 h-6 rounded-full bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                              <Check className="w-4 h-4 stroke-[2.5]" />
                            </span>
                          )}
                        </span>

                        {learnList.length > 0 && (
                          <span className="w-full pt-2 border-t border-[#E4E7EF]/80 flex flex-col gap-1">
                            <span className="text-[11px] font-extrabold text-[#0A1230]">
                              {isRtl ? 'ماذا ستتعلم:' : 'What you will learn:'}
                            </span>
                            {(on ? learnList : learnList.slice(0, 3)).map((label, idx) => (
                              <span
                                key={`${pkg.id}_li_${idx}`}
                                className="flex items-start gap-1.5 text-[11px] font-medium text-[#3D4466] leading-snug"
                              >
                                <Check className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5 stroke-[2.5]" />
                                <span>{label}</span>
                              </span>
                            ))}
                            {!on && learnList.length > 3 && (
                              <span className="text-[10px] font-bold text-[#0044FC]">
                                {isRtl
                                  ? `+ ${learnList.length - 3} مهارات أخرى`
                                  : `+ ${learnList.length - 3} more skills`}
                              </span>
                            )}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <h2 className="m-0 mt-1 text-[17px] leading-[24px] font-bold text-[#0A1230]">
                  {isRtl ? 'كيف تفضل جدولة الحصص؟' : 'How do you want to schedule?'}
                </h2>

                <div className="flex flex-col gap-2.5">
              {(
                [
                  {
                    id: 'rolling_session' as PackageBookingStrategy,
                    titleEn: 'Flexible',
                    titleAr: 'جدولة مرنة',
                    subEn: 'Book one lesson at a time, after each lesson',
                    subAr: 'احجز حصة بحصة بعد كل تدريب',
                  },
                  {
                    id: 'lock_all_sessions' as PackageBookingStrategy,
                    titleEn: 'Fixed weekly slot',
                    titleAr: 'موعد أسبوعي ثابت',
                    subEn: 'Lock the same day and time every week',
                    subAr: 'تثبيت نفس اليوم والساعة كل أسبوع',
                  },
                ] as const
              ).map((plan) => {
                const on = chosenStrategy === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setChosenStrategy(plan.id)}
                    className={`w-full text-start px-4 py-3.5 rounded-[16px] min-h-[60px] flex items-center gap-3 cursor-pointer yd-press transition-all border-2 ${
                      on
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] ring-2 ring-[#0044FC]/12'
                        : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#C9CEDB]'
                    }`}
                  >
                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className={`text-[15px] leading-[22px] font-bold ${on ? 'text-[#0044FC]' : 'text-[#0A1230]'}`}>
                        {isRtl ? plan.titleAr : plan.titleEn}
                      </span>
                      <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                        {isRtl ? plan.subAr : plan.subEn}
                      </span>
                    </span>
                    {on && (
                      <span className="w-6 h-6 rounded-full bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-3 px-4 py-3.5 rounded-[16px] bg-[#EBF0FF] items-start">
              <ShieldCheck className="w-5 h-5 text-[#0044FC] shrink-0 mt-0.5" />
              <p className="m-0 text-[14px] leading-[20px] font-medium text-[#0A1230]">
                {isRtl
                  ? 'يتم حفظ مبلغ الباقة في حماية الدفع ويُصرف للمدرب بعد إتمام كل حصة.'
                  : 'Your payment is held safely and released to the coach after each completed lesson.'}
              </p>
            </div>
              </>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 3: scr.slot — Pick Your First Lesson
            ═══════════════════════════════════════════════════════════════════ */}
        {step === 'slot' && (
          <div className="flex flex-col gap-4">
            <h2 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
              {isRtl ? 'اليوم' : 'Day'}
            </h2>

            <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {upcomingDays.map((d, idx) => {
                const on = idx === selectedDayIdx;
                const dayNumMatch = d.compactDateEn.match(/\d+/);
                const dayNum = dayNumMatch ? dayNumMatch[0] : String(idx + 1);
                return (
                  <button
                    key={d.isoDate}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setSelectedDayIdx(idx);
                      setSelectedSlotLabel('');
                      setSlotError(null);
                    }}
                    className={`shrink-0 w-16 h-[76px] rounded-[18px] border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer yd-press transition-all ${
                      on
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] shadow-xs'
                        : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#C9CEDB]'
                    }`}
                  >
                    <span className="text-[13px] font-semibold">
                      {isRtl ? d.dayAr : d.shortDayEn}
                    </span>
                    <span className="text-[20px] font-extrabold tabular-nums">{dayNum}</span>
                  </button>
                );
              })}
            </div>

            <h2 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
              {isRtl ? 'الوقت' : 'Time'}
            </h2>

            {openTimesNote && (
              <button type="button" role="status" disabled={!openTimes.failed} onClick={openTimes.retry} className="text-start text-[13px] text-[#5F6582]">{openTimesNote}</button>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              {daySlotOptions.map((sl) => {
                const on = selectedSlotLabel === sl.label && !sl.taken;
                return (
                  <button
                    key={sl.label}
                    type="button"
                    disabled={sl.taken}
                    aria-pressed={on}
                    onClick={() => {
                      setSelectedSlotLabel(sl.label);
                      setSlotError(null);
                    }}
                    className={`h-[62px] rounded-[16px] border-2 flex flex-col items-center justify-center cursor-pointer transition-all ${
                      sl.taken
                        ? 'bg-[#EEF0F5] border-[#EEF0F5] text-[#5F6582] cursor-not-allowed'
                        : on
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] yd-press shadow-xs'
                        : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#0044FC]/50 yd-press'
                    }`}
                  >
                    <span dir="ltr" className="text-[14px] font-bold tabular-nums">
                      {sl.label}
                    </span>
                    <span className="text-[12px] font-semibold">
                      {sl.taken
                        ? closedTimeText(sl, isRtl)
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

            {slotError && (
              <p role="alert" className="m-0 text-[13px] leading-[18px] font-semibold text-[#B42318]">
                {slotError}
              </p>
            )}

            {(instructorCoords || instructorPoints.length > 0) && (
              <section className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="m-0 text-[15px] leading-[22px] font-bold text-[#0A1230] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#0044FC]" />
                    <span>
                      {instructorPoints.length > 0
                        ? isRtl
                          ? 'نقطة التجمع على الخريطة'
                          : 'Confirm Pickup Point'
                        : isRtl
                        ? 'خريطة موقع التدريب'
                        : 'Training Area Map'}
                    </span>
                  </h3>
                  {distanceKm !== null && (
                    <span className="text-[12px] font-bold text-[#0044FC] font-mono tabular-nums">
                      {distanceKm} {isRtl ? 'كم' : 'km'}
                    </span>
                  )}
                </div>
                <MapComponent
                  centerName={coachName}
                  address={
                    isRtl
                      ? instructor.addressAr || instructor.address || areasDisplay
                      : instructor.address || instructor.addressAr || areasDisplay
                  }
                  coordinates={instructorCoords}
                  studentCoordinates={resolvedStudentCoords}
                  points={instructorPoints}
                  selectedPointId={selectedPointId}
                  onSelectPoint={(ptId) => setSelectedPointId(ptId)}
                  heightClassName="h-[175px]"
                  zoom={13}
                  isRtl={isRtl}
                />
              </section>
            )}

            <div className="flex gap-3 px-4 py-3.5 rounded-[16px] bg-[#EBF0FF] border border-[#D6E0FF] items-start">
              <Clock className="w-5 h-5 text-[#0044FC] shrink-0 mt-0.5" />
              <p className="m-0 text-[14px] leading-[20px] font-medium text-[#0A1230]">
                {isRtl
                  ? `مدة كل حصة ${formatSessionDurationLabel(sessionDurationMinutes, true)}. المواعيد المتاحة تتبع فترات عمل المدرب.`
                  : `Each lesson is ${formatSessionDurationLabel(sessionDurationMinutes, false)}. Times follow the coach working shift.`}
              </p>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 4: scr.review — Review Booking
            ═══════════════════════════════════════════════════════════════════ */}
        {step === 'review' && (
          <div className="flex flex-col gap-4">
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex items-center gap-3.5">
              <div className="w-[52px] h-[52px] rounded-full bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center text-[19px] font-extrabold overflow-hidden shrink-0">
                <Avatar src={instructor.avatar} name={coachName} size="md" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[17px] leading-[24px] font-bold text-[#0A1230] truncate">
                  {coachName}
                </span>
                <span className="text-[13px] leading-[18px] font-medium text-[#5F6582] truncate">
                  {vehicleLabel}
                </span>
              </div>
            </div>

            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex flex-col gap-3">
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'الباقة' : 'Package'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end">
                  {activePackage
                    ? (() => {
                        const count =
                          activePackage.isCenterPackage && activePackage.sessionsCount
                            ? activePackage.sessionsCount
                            : calculatePackageSessionsCount(
                                activePackage.hours,
                                sessionDurationMinutes
                              );
                        return isRtl
                          ? `${activePackage.titleAr || activePackage.title} (${activePackage.hours} ساعة · ${count} حصص × ${formatSessionDurationLabel(sessionDurationMinutes, true, true)})`
                          : `${activePackage.title} (${activePackage.hours} hrs · ${count} lessons × ${formatSessionDurationLabel(sessionDurationMinutes, false, true)})`;
                      })()
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'أول حصة' : 'First lesson'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end tabular-nums">
                  {selectedDateDisplay}, {selectedSlotLabel}
                </span>
              </div>
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'الجدولة' : 'Scheduling'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end">
                  {chosenStrategy === 'lock_all_sessions'
                    ? isRtl
                      ? 'موعد أسبوعي ثابت'
                      : 'Fixed weekly slot'
                    : isRtl
                    ? 'جدولة مرنة'
                    : 'Flexible'}
                </span>
              </div>
              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'المنطقة / النقطة' : 'Area / Point'}
                </span>
                <span className="text-[15px] leading-[22px] font-semibold text-[#0A1230] text-end">
                  {(chosenPoint
                    ? isRtl
                      ? chosenPoint.nameAr || chosenPoint.nameEn
                      : chosenPoint.nameEn || chosenPoint.nameAr
                    : pickupArea || areasDisplay) +
                    (distanceKm !== null ? ` (${distanceKm} ${isRtl ? 'كم' : 'km'})` : '')}
                </span>
              </div>

              {(chosenPoint?.coordinates || instructorCoords) && (
                <MapComponent
                  centerName={
                    chosenPoint
                      ? isRtl
                        ? chosenPoint.nameAr || chosenPoint.nameEn
                        : chosenPoint.nameEn || chosenPoint.nameAr
                      : coachName
                  }
                  address={
                    isRtl
                      ? chosenPoint?.addressAr || instructor.addressAr || areasDisplay
                      : chosenPoint?.addressEn || instructor.address || areasDisplay
                  }
                  coordinates={chosenPoint?.coordinates || instructorCoords}
                  studentCoordinates={resolvedStudentCoords}
                  points={chosenPoint ? [chosenPoint] : undefined}
                  selectedPointId={chosenPoint?.id}
                  heightClassName="h-[155px]"
                  zoom={14}
                  isRtl={isRtl}
                />
              )}

              <div className="h-[1px] bg-[#E4E7EF]" />

              <div className="flex justify-between gap-4 items-baseline">
                <span className="text-[14px] leading-[20px] font-medium text-[#5F6582]">
                  {isRtl ? 'الإجمالي' : 'Total'}
                </span>
                <span className="text-[17px] leading-[22px] font-extrabold text-[#0044FC] text-end tabular-nums">
                  {activePackagePriceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>

              <p className="m-0 text-[13px] leading-[18px] font-medium text-[#5F6582]">
                {isRtl
                  ? 'السعر يشمل رسوم خدمة دريفو.'
                  : 'Price includes the Drevo service fee.'}
              </p>
            </div>

            <div className="flex gap-3 px-4 py-3.5 rounded-[16px] bg-[#EBF0FF] border border-[#D6E0FF] items-start">
              <Lock className="w-5 h-5 text-[#0044FC] shrink-0 mt-0.5" />
              <p className="m-0 text-[14px] leading-[20px] font-medium text-[#0A1230]">
                {isRtl
                  ? 'محفوظ في حماية الدفع. يُصرف للمدرب حصة بحصة بعد الإتمام.'
                  : 'Kept by Drevo. The coach is paid one lesson at a time.'}
              </p>
            </div>

            <div className="flex gap-3 px-4 py-3.5 rounded-[16px] bg-white border border-[#E4E7EF] items-start">
              <Calendar className="w-5 h-5 text-[#0044FC] shrink-0 mt-0.5" />
              <p className="m-0 text-[14px] leading-[20px] font-medium text-[#0A1230]">
                {isRtl
                  ? 'يمكنك إلغاء أي حصة والاحتفاظ بـ ١٠٠٪ من رصيدك.'
                  : 'Cancel any lesson and keep 100% of your credit.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Bar */}
      <div className="shrink-0 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF]">
        <div className="max-w-lg mx-auto w-full">
          {step === 'coach' && (
            <div className="flex items-center gap-4">
              <div className="flex flex-col shrink-0">
                <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                  {isRtl ? 'باقات تبدأ من' : 'Packages from'}
                </span>
                <span className="text-[18px] font-extrabold text-[#0A1230] tabular-nums">
                  {startingPriceEgp !== null
                    ? `${startingPriceEgp.toLocaleString()} ${isRtl ? 'ج.م' : 'EGP'}`
                    : loadingPackages && isCenterCoach
                    ? '...'
                    : '—'}
                </span>
              </div>
              <button
                type="button"
                data-testid={`journey-choose-package-btn-${instructor.id}`}
                onClick={() => setStep('package')}
                className="flex-1 h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-[16px] font-bold flex items-center justify-center cursor-pointer yd-press"
              >
                {isRtl ? `اختر باقة مع ${coachFirst}` : 'Choose package'}
              </button>
            </div>
          )}

          {step === 'package' && (
            <button
              type="button"
              data-testid="journey-package-continue-btn"
              disabled={loadingPackages || !activePackage || effectivePackages.length === 0}
              onClick={() => {
                if (!activePackage || effectivePackages.length === 0) return;
                setStep('slot');
              }}
              className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[16px] font-bold flex items-center justify-center cursor-pointer yd-press"
            >
              {isRtl ? 'متابعة' : 'Continue'}
            </button>
          )}

          {step === 'slot' && (
            <button
              type="button"
              data-testid="journey-slot-continue-btn"
              onClick={handleSlotContinue}
              className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-[16px] font-bold flex items-center justify-center cursor-pointer yd-press"
            >
              {isRtl ? 'متابعة' : 'Continue'}
            </button>
          )}

          {step === 'review' && (
            <button
              type="button"
              data-testid="confirm-booking-btn"
              disabled={!activePackage}
              onClick={() => {
                if (!activePackage) return;
                onProceedToPayment({
                  instructor,
                  pkg: { ...activePackage, priceEgp: activePackagePriceEgp },
                  date: selectedDateDisplay,
                  timeSlot:
                    selectedSlotLabel,
                  strategy: chosenStrategy,
                  selectedPoint: chosenPoint,
                  pickupCoordinates: chosenPoint?.coordinates || instructorCoords,
                });
              }}
              className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[16px] font-bold flex items-center justify-center cursor-pointer yd-press"
            >
              {isRtl ? 'المتابعة للدفع' : 'Continue to payment'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
