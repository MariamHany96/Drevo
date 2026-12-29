import { closedTimeText, openTimesMessage, useOpenTimes } from '../../core/client/useOpenTimes';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Film,
  Lock,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Star,
} from 'lucide-react-native';
import type {
  CenterPoint,
  Coordinates,
  CoursePackage,
  Instructor,
  PackageBookingStrategy,
  PricingDisplayMode,
  ShiftId,
} from '../../core/types';
import { calculateHaversineDistance } from '../../core/utils/geoDistance';
import { useStudentLocation } from '../../services/studentLocation';
import { ApiService } from '../../core/api/apiService';
import {
  SHIFT_MAP,
  getDriverAvailableShiftsForDay,
  getUpcomingDates,
  type UpcomingDateOption,
} from '../../core/booking/shiftSchedule';
import { resolveCustomerDisplayPrice } from '../../core/booking/pricingPolicy';
import { resolveAreaBilingualLabels } from '../../core/booking/areaMatcher';
import {
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import {
  formatPackageLearnItemText,
  mapAssignedPackageToCoursePackage,
} from '../../core/booking/centerPackages';
import { formatVehicleTypeLabel, getExperienceYears } from '../student/InstructorCard';
import { Avatar } from '../../components/Avatar';
import { getTopSafeOffset } from '../../components/CobaltWaveHeader';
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
import { translate } from '../../helpers/translate';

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

const STEP_ORDER: JourneyStep[] = ['coach', 'package', 'slot', 'review'];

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
              (translate('common.ui_failed_to_load_instructor_packages'))
          );
          setPackagesLoadedFromApi(true);
        }
      } catch {
        if (isCancelled?.()) return;
        setPackagesFetchError(
          translate('common.ui_could_not_reach_server_to_load_packages')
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
  const openTimesNote = openTimesMessage(openTimes);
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
      ? translate('common.ui_automatic_manual')
      : instructor.transmission === 'automatic'
      ? translate('common.ui_automatic_2')
      : translate('common.ui_manual_2');

  const coachShifts = getDriverAvailableShiftsForDay(instructor, undefined);
  const worksDisplay =
    coachShifts.length > 0
      ? coachShifts
          .map((sid) => (isRtl ? SHIFT_MAP[sid].shortLabelAr : SHIFT_MAP[sid].shortLabelEn))
          .join(' · ')
      : translate('common.ui_morning_evening_8_am_12_am');

  const selectedDateDisplay = activeDay
    ? isRtl
      ? activeDay.displayLabelAr
      : activeDay.displayLabelEn
    : initialDate || (translate('common.ui_tomorrow'));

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
    if (step === 'review') setStep('slot');
    else if (step === 'slot') setStep('package');
    else if (step === 'package') setStep('coach');
    else onClose();
  };

  const handleSlotContinue = () => {
    const firstAvailable = daySlotOptions.find((s) => !s.taken)?.label || '';
    const finalSlot = selectedSlotLabel || firstAvailable;
    if (!finalSlot) {
      setSlotError(
        translate('common.ui_pick_an_available_time_slot_to_continue')
      );
      return;
    }
    setSelectedSlotLabel(finalSlot);
    setSlotError(null);
    setStep('review');
  };

  const currentIdx = STEP_ORDER.indexOf(step);

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={handleBack}>
      <View style={styles.root}>
        {/* Top Fixed Header with Unified Step Progress */}
        <View style={[styles.header, { paddingTop: getTopSafeOffset() + 10 }]}>
          <View style={[styles.headerTopRow, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.75}
              onPress={handleBack}
              style={styles.backBtn}
              accessibilityLabel={translate('common.back')}
            >
              <View style={rtlFlip(isRtl)}>
                <ArrowLeft size={20} color={DREVO_COLORS.ink} />
              </View>
            </TouchableOpacity>

            <View style={styles.headerMeta}>
              <View style={[styles.headerTitleRow, rtlRow(isRtl)]}>
                <Text style={[styles.headerTitle, rtlText(isRtl)]} numberOfLines={1}>
                  {step === 'coach'
                    ? translate('common.ui_coach_profile')
                    : step === 'package'
                    ? translate('common.ui_choose_package')
                    : step === 'slot'
                    ? translate('common.ui_time_pickup_map')
                    : translate('common.ui_review_booking')}
                </Text>
                <Text style={[styles.stepBadge, styles.tabular]}>
                  {step === 'coach'
                    ? '1/4'
                    : step === 'package'
                    ? '2/4'
                    : step === 'slot'
                    ? '3/4'
                    : '4/4'}
                </Text>
              </View>
              <Text style={[styles.headerSubtitle, rtlText(isRtl)]} numberOfLines={1}>
                {step === 'coach'
                  ? areasDisplay
                  : translate('common.ui_with_value0_next_payment', { value0: String(coachName) })}
              </Text>
            </View>
          </View>

          <View style={[styles.progressRow, rtlRow(isRtl)]}>
            {STEP_ORDER.map((sKey, idx) => {
              const active = idx <= currentIdx;
              const isDone = idx < currentIdx;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={sKey}
                  disabled={!isDone}
                  onPress={() => {
                    if (isDone) setStep(sKey);
                  }}
                  style={[
                    styles.progressSeg,
                    { backgroundColor: active ? DREVO_COLORS.cobalt : DREVO_COLORS.border },
                  ]}
                />
              );
            })}
          </View>
        </View>

        {/* Scrollable Screen Body */}
        <ScrollView
          style={styles.scrollBody}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* STEP 1: COACH PROFILE */}
          {step === 'coach' ? (
            <View style={styles.stepWrap}>
              <View style={styles.heroCard}>
                <Avatar
                  src={instructor.avatar}
                  name={coachName}
                  size="xl"
                  ring
                  verified={instructor.verified !== false}
                />
                <View style={styles.heroTextCenter}>
                  <Text style={styles.heroName}>{coachName}</Text>
                  <View style={[styles.verifiedRow, rtlRow(isRtl)]}>
                    <ShieldCheck size={15} color={DREVO_COLORS.emerald} />
                    <Text style={styles.verifiedLabel}>
                      {translate('common.ui_id_and_licence_reviewed')}
                    </Text>
                    {isMyCoach ? (
                      <Text style={styles.myCoachTag}>
                        · {translate('common.ui_your_coach')}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>

              {/* 3-Column Metrics */}
              <View style={[styles.metricsCard, rtlRow(isRtl)]}>
                <View style={styles.metricCol}>
                  <Text style={[styles.metricNum, styles.tabular]}>
                    {instructor.rating ? instructor.rating.toFixed(1) : translate('common.ui_new')}
                  </Text>
                  <Text style={styles.metricLabel}>{translate('common.ui_rating')}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={[styles.metricNum, styles.tabular]}>
                    {instructor.completedLessons ?? 0}
                  </Text>
                  <Text style={styles.metricLabel}>
                    {translate('common.ui_lessons_2')}
                  </Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricCol}>
                  <Text style={[styles.metricNum, styles.tabular]}>
                    {translate('common.ui_value0_yrs', { value0: String(experienceYears) })}
                  </Text>
                  <Text style={styles.metricLabel}>{translate('common.ui_experience')}</Text>
                </View>
              </View>

              {/* Specs Card */}
              <View style={styles.specsCard}>
                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_car')}</Text>
                  <Text style={[styles.specValue, rtlText(isRtl)]}>
                    {instructor.vehicleModel}
                    {instructor.vehicleYear ? ` (${instructor.vehicleYear})` : ''}
                  </Text>
                </View>
                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_gear')}</Text>
                  <Text style={[styles.specValue, rtlText(isRtl)]}>{gearDisplay}</Text>
                </View>
                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_areas')}</Text>
                  <Text style={[styles.specValue, rtlText(isRtl)]}>{areasDisplay}</Text>
                </View>
                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_works')}</Text>
                  <Text style={[styles.specValue, rtlText(isRtl)]}>{worksDisplay}</Text>
                </View>
                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>
                    {translate('common.ui_lesson_duration')}
                  </Text>
                  <Text style={[styles.specValueBlue, styles.tabular]}>
                    {formatSessionDurationLabel(sessionDurationMinutes, isRtl)}
                  </Text>
                </View>
                {distanceKm !== null ? (
                  <View style={[styles.specRow, rtlRow(isRtl)]}>
                    <Text style={styles.specLabel}>
                      {translate('common.ui_distance_from_you')}
                    </Text>
                    <View style={[styles.distRow, rtlRow(isRtl)]}>
                      <Navigation size={13} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.specValueBlue, styles.tabular]}>
                        {distanceKm} {translate('common.ui_km')}
                      </Text>
                    </View>
                  </View>
                ) : null}
                {instructor.address || instructor.addressAr ? (
                  <View style={[styles.specRow, rtlRow(isRtl)]}>
                    <Text style={styles.specLabel}>{translate('common.ui_address')}</Text>
                    <Text style={[styles.specValue, rtlText(isRtl), { flex: 1 }]}>
                      {isRtl
                        ? instructor.addressAr || instructor.address
                        : instructor.address || instructor.addressAr}
                    </Text>
                  </View>
                ) : null}
              </View>

              {instructorCoords || instructorPoints.length > 0 ? (
                <View style={styles.sectionCard}>
                  <View style={[styles.mapTitleRow, rtlRow(isRtl)]}>
                    <View style={[styles.mapTitleLeft, rtlRow(isRtl)]}>
                      <MapPin size={15} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.mapTitleText, rtlText(isRtl)]}>
                        {instructorPoints.length > 0
                          ? translate('common.ui_location_pickup_points_2')
                          : translate('common.ui_coach_location_on_map_2')}
                      </Text>
                    </View>
                    {distanceKm !== null ? (
                      <Text style={[styles.mapDistText, styles.tabular]}>
                        {distanceKm} {translate('common.ui_km')}
                      </Text>
                    ) : null}
                  </View>
                  <MapViewCard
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
                    height={200}
                    isRtl={isRtl}
                  />
                </View>
              ) : null}

              {/* About */}
              <View style={styles.aboutWrap}>
                <Text style={[styles.subHeading, rtlText(isRtl)]}>
                  {translate('common.ui_about')}
                </Text>
                <Text style={[styles.aboutBody, rtlText(isRtl)]}>
                  {isRtl
                    ? instructor.bioAr ||
                      instructor.bio ||
                      'مدرب قيادة معتمد من دريفو بسيارة مجهزة بدواسات تحكم مزدوجة لتدريب آمن وهادئ.'
                    : instructor.bio ||
                      'Drevo verified driving coach with a dual-control training car for calm, structured sessions.'}
                </Text>
              </View>

              {/* Lesson Clips Button */}
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => onOpenMedia(instructor, 'reels')}
                style={[styles.mediaBtn, rtlRow(isRtl)]}
              >
                <View style={styles.mediaThumb}>
                  <Film size={22} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={[styles.mediaTitle, rtlText(isRtl)]}>
                    {translate('common.ui_lesson_clips_and_car_photos')}
                  </Text>
                  <Text style={[styles.mediaSub, rtlText(isRtl)]}>
                    {translate('common.ui_short_vertical_clips_from_this_coach')}
                  </Text>
                </View>
                <View style={rtlFlip(isRtl)}>
                  <ChevronRight size={18} color={DREVO_COLORS.muted} />
                </View>
              </TouchableOpacity>

              {/* Reviews Section */}
              <View style={{ gap: 10 }}>
                <View style={[styles.reviewsHeader, rtlRow(isRtl)]}>
                  <Text style={[styles.subHeading, rtlText(isRtl)]}>
                    {translate('common.ui_reviews_2')}
                  </Text>
                  <TouchableOpacity accessibilityRole="button" onPress={() => onOpenReviews(instructor)}>
                    <Text style={styles.seeAllText}>
                      {translate('common.ui_see_all_value0', { value0: String(instructor.reviewsCount || 0) })}
                    </Text>
                  </TouchableOpacity>
                </View>

                {topReviews.length > 0 ? (
                  topReviews.map((rev) => (
                    <View key={rev.id} style={styles.reviewCard}>
                      <View style={[styles.reviewTop, rtlRow(isRtl)]}>
                        <Text style={styles.reviewAuthor}>{rev.studentName}</Text>
                        <View style={[styles.reviewRatingRow, rtlRow(isRtl)]}>
                          <Star
                            size={13}
                            color={DREVO_COLORS.amberIcon}
                            fill={DREVO_COLORS.amber}
                          />
                          <Text style={[styles.reviewRatingText, styles.tabular]}>
                            {rev.rating ? rev.rating.toFixed(1) : translate('common.ui_new')}
                          </Text>
                        </View>
                      </View>
                      {rev.comment ? (
                        <Text style={[styles.reviewComment, rtlText(isRtl)]}>{rev.comment}</Text>
                      ) : null}
                    </View>
                  ))
                ) : (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => onOpenReviews(instructor)}
                    style={[styles.reviewsFallbackBtn, rtlRow(isRtl)]}
                  >
                    <View style={[styles.reviewsFallbackLeft, rtlRow(isRtl)]}>
                      <Star
                        size={16}
                        color={DREVO_COLORS.amberIcon}
                        fill={DREVO_COLORS.amber}
                      />
                      <Text style={[styles.reviewsFallbackText, styles.tabular]}>
                        {instructor.rating ? instructor.rating.toFixed(1) : translate('common.ui_new')} / 5.0 ·{' '}
                        {translate('common.ui_value0_verified_student_reviews', { value0: String(instructor.reviewsCount || 0) })}
                      </Text>
                    </View>
                    <View style={rtlFlip(isRtl)}>
                      <ChevronRight size={16} color={DREVO_COLORS.muted} />
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ) : null}

          {/* STEP 2: PACKAGE SELECTION */}
          {step === 'package' ? (
            <View style={styles.stepWrap}>
              {loadingPackages && effectivePackages.length === 0 ? (
                <View style={styles.pkgStateCard}>
                  <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
                  <Text style={[styles.pkgStateTitle, rtlText(isRtl)]}>
                    {translate('common.ui_loading_instructor_packages')}
                  </Text>
                </View>
              ) : packagesFetchError && effectivePackages.length === 0 && isCenterCoach ? (
                <View style={styles.pkgErrorCard}>
                  <AlertCircle size={22} color="#DC2626" />
                  <Text style={[styles.pkgErrorTitle, rtlText(isRtl)]}>
                    {translate('common.ui_unable_to_load_packages')}
                  </Text>
                  <Text style={[styles.pkgErrorDesc, rtlText(isRtl)]}>{packagesFetchError}</Text>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => loadInstructorPackages(instructor.id)}
                    style={[styles.pkgRetryBtn, rtlRow(isRtl)]}
                  >
                    <RefreshCw size={14} color="#FFFFFF" />
                    <Text style={styles.pkgRetryBtnText}>
                      {translate('common.ui_retry')}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : effectivePackages.length === 0 ? (
                <View style={styles.pkgStateCard}>
                  <Text style={[styles.pkgStateTitle, rtlText(isRtl)]}>
                    {translate('common.ui_no_packages_are_currently_assigned_to_this_instr')}
                  </Text>
                  <Text style={[styles.pkgStateDesc, rtlText(isRtl)]}>
                    {translate('common.ui_packages_will_appear_here_once_the_center_assign')}
                  </Text>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => loadInstructorPackages(instructor.id)}
                    style={[styles.pkgRefreshBtn, rtlRow(isRtl)]}
                  >
                    <RefreshCw size={14} color={DREVO_COLORS.cobalt} />
                    <Text style={styles.pkgRefreshBtnText}>{translate('common.ui_refresh')}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  {loadingPackages ? (
                    <View style={[styles.pkgInlineLoading, rtlRow(isRtl)]}>
                      <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.pkgInlineLoadingText, rtlText(isRtl)]}>
                        {translate('common.ui_refreshing_packages')}
                      </Text>
                    </View>
                  ) : null}
                  {packagesFetchError && isCenterCoach ? (
                    <View style={[styles.pkgInlineWarn, rtlRow(isRtl)]}>
                      <AlertCircle size={14} color="#B45309" />
                      <Text style={[styles.pkgInlineWarnText, rtlText(isRtl), { flex: 1 }]}>
                        {packagesFetchError}
                      </Text>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={() => loadInstructorPackages(instructor.id)}
                      >
                        <Text style={styles.pkgInlineRetryLink}>{translate('common.ui_retry_2')}</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                  <View style={{ gap: 10 }}>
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
                        <TouchableOpacity accessibilityRole="button"
                          key={pkg.id}
                          activeOpacity={0.85}
                          onPress={() => {
                            triggerHaptic('light');
                            setChosenPackageId(pkg.id);
                          }}
                          style={[
                            styles.optionCardCol,
                            on ? styles.optionCardActive : styles.optionCardIdle,
                          ]}
                        >
                          <View style={[{ alignItems: 'center', gap: 10 }, rtlRow(isRtl)]}>
                            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                              <Text
                                style={[
                                  styles.optionTitle,
                                  rtlText(isRtl),
                                  { color: on ? DREVO_COLORS.cobalt : DREVO_COLORS.ink },
                                ]}
                              >
                                {translate('common.ui_value0_value1_hours', { value0: (isRtl) ? String(pkg.titleAr || pkg.title) : String(pkg.title), value1: String(pkg.hours) })}
                              </Text>
                              <Text style={[styles.optionSub, styles.tabular, rtlText(isRtl)]}>
                                {translate('common.ui_value0_lessons_value1_value2_egp_lesson', { value0: String(lessonCount), value1: (isRtl) ? String(formatSessionDurationLabel(pkgDurationMins, true, true)) : String(formatSessionDurationLabel(pkgDurationMins, false, true)), value2: String(perLesson.toLocaleString()) })}
                              </Text>
                            </View>
                            <Text style={[styles.optionPrice, styles.tabular]}>
                              {priceEgp.toLocaleString()} {translate('common.ui_egp')}
                            </Text>
                            {on ? (
                              <View style={styles.checkCircle}>
                                <Check size={14} strokeWidth={2.5} color="#FFFFFF" />
                              </View>
                            ) : null}
                          </View>

                          {learnList.length > 0 && (
                            <View style={styles.learnChecklistBox}>
                              <Text style={[styles.learnChecklistHeading, rtlText(isRtl)]}>
                                {translate('common.ui_what_you_will_learn')}
                              </Text>
                              {(on ? learnList : learnList.slice(0, 3)).map((label, idx) => (
                                <View
                                  key={`${pkg.id}_li_${idx}`}
                                  style={[styles.learnChecklistRow, rtlRow(isRtl)]}
                                >
                                  <Check size={12} color="#059669" strokeWidth={2.5} />
                                  <Text style={[styles.learnChecklistText, rtlText(isRtl)]}>
                                    {label}
                                  </Text>
                                </View>
                              ))}
                              {!on && learnList.length > 3 && (
                                <Text style={[styles.learnMoreHint, rtlText(isRtl)]}>
                                  {translate('common.ui_value0_more_skills', { value0: String(learnList.length - 3) })}
                                </Text>
                              )}
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.subHeading, rtlText(isRtl), { marginTop: 4 }]}>
                    {translate('common.ui_how_do_you_want_to_schedule')}
                  </Text>

                  <View style={{ gap: 10 }}>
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
                    <TouchableOpacity accessibilityRole="button"
                      key={plan.id}
                      activeOpacity={0.85}
                      onPress={() => {
                        triggerHaptic('light');
                        setChosenStrategy(plan.id);
                      }}
                      style={[
                        styles.optionCard,
                        rtlRow(isRtl),
                        on ? styles.optionCardActive : styles.optionCardIdle,
                      ]}
                    >
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text
                          style={[
                            styles.optionTitle,
                            rtlText(isRtl),
                            { color: on ? DREVO_COLORS.cobalt : DREVO_COLORS.ink },
                          ]}
                        >
                          {isRtl ? plan.titleAr : plan.titleEn}
                        </Text>
                        <Text style={[styles.optionSub, rtlText(isRtl)]}>
                          {isRtl ? plan.subAr : plan.subEn}
                        </Text>
                      </View>
                      {on ? (
                        <View style={styles.checkCircle}>
                          <Check size={14} strokeWidth={2.5} color="#FFFFFF" />
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.escrowNoticeCard, rtlRow(isRtl)]}>
                <ShieldCheck size={18} color={DREVO_COLORS.cobalt} style={{ marginTop: 2 }} />
                <Text style={[styles.escrowNoticeText, rtlText(isRtl)]}>
                  {translate('common.ui_your_payment_is_held_safely_and_released_to_the')}
                </Text>
              </View>
                </>
              )}
            </View>
          ) : null}

          {/* STEP 3: SLOT & PICKUP */}
          {step === 'slot' ? (
            <View style={styles.stepWrap}>
              <Text style={[styles.subHeading, rtlText(isRtl)]}>
                {translate('common.ui_day')}
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.daysStrip, rtlRow(isRtl)]}
              >
                {upcomingDays.map((d, idx) => {
                  const on = idx === selectedDayIdx;
                  const dayNumMatch = d.compactDateEn.match(/\d+/);
                  const dayNum = dayNumMatch ? dayNumMatch[0] : String(idx + 1);
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={d.isoDate}
                      activeOpacity={0.85}
                      onPress={() => {
                        triggerHaptic('light');
                        setSelectedDayIdx(idx);
                        setSelectedSlotLabel('');
                        setSlotError(null);
                      }}
                      style={[
                        styles.dayChip,
                        on ? styles.dayChipActive : styles.dayChipIdle,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayChipLabel,
                          { color: on ? DREVO_COLORS.cobalt : DREVO_COLORS.muted },
                        ]}
                      >
                        {isRtl ? d.dayAr : d.shortDayEn}
                      </Text>
                      <Text
                        style={[
                          styles.dayChipNum,
                          styles.tabular,
                          { color: on ? DREVO_COLORS.cobalt : DREVO_COLORS.ink },
                        ]}
                      >
                        {dayNum}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[styles.subHeading, rtlText(isRtl)]}>
                {translate('common.ui_time')}
              </Text>

              {openTimesNote ? (
                <TouchableOpacity accessibilityRole="button" disabled={!openTimes.failed} onPress={openTimes.retry}>
                  <Text style={[{ fontSize: 13, color: DREVO_COLORS.muted }, rtlText(isRtl)]}>{openTimesNote}</Text>
                </TouchableOpacity>
              ) : null}
              <View style={[styles.slotsGrid, rtlRow(isRtl)]}>
                {daySlotOptions.map((sl) => {
                  const on = selectedSlotLabel === sl.label && !sl.taken;
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={sl.label}
                      activeOpacity={0.85}
                      disabled={sl.taken}
                      onPress={() => {
                        triggerHaptic('light');
                        setSelectedSlotLabel(sl.label);
                        setSlotError(null);
                      }}
                      style={[
                        styles.slotBox,
                        sl.taken
                          ? styles.slotBoxTaken
                          : on
                          ? styles.slotBoxActive
                          : styles.slotBoxIdle,
                      ]}
                    >
                      <Text
                        style={[
                          styles.slotTimeText,
                          styles.tabular,
                          {
                            color: sl.taken
                              ? DREVO_COLORS.muted
                              : on
                              ? DREVO_COLORS.cobalt
                              : DREVO_COLORS.ink,
                          },
                        ]}
                      >
                        {sl.label}
                      </Text>
                      <Text
                        style={[
                          styles.slotStateText,
                          {
                            color: sl.taken
                              ? DREVO_COLORS.muted
                              : on
                              ? DREVO_COLORS.cobalt
                              : DREVO_COLORS.inkSecondary,
                          },
                        ]}
                      >
                        {sl.taken
                        ? closedTimeText(sl)
                          : on
                          ? translate('common.ui_selected')
                          : translate('common.ui_available_2')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {slotError ? (
                <Text style={[styles.slotErrorText, rtlText(isRtl)]}>{slotError}</Text>
              ) : null}

              {instructorCoords || instructorPoints.length > 0 ? (
                <View style={styles.sectionCard}>
                  <View style={[styles.mapTitleRow, rtlRow(isRtl)]}>
                    <View style={[styles.mapTitleLeft, rtlRow(isRtl)]}>
                      <MapPin size={15} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.mapTitleText, rtlText(isRtl)]}>
                        {instructorPoints.length > 0
                          ? translate('common.ui_confirm_pickup_point')
                          : translate('common.ui_training_area_map')}
                      </Text>
                    </View>
                    {distanceKm !== null ? (
                      <Text style={[styles.mapDistText, styles.tabular]}>
                        {distanceKm} {translate('common.ui_km')}
                      </Text>
                    ) : null}
                  </View>
                  <MapViewCard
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
                    height={175}
                    isRtl={isRtl}
                  />
                </View>
              ) : null}

              <View style={[styles.escrowNoticeCard, rtlRow(isRtl)]}>
                <Clock size={18} color={DREVO_COLORS.cobalt} style={{ marginTop: 2 }} />
                <Text style={[styles.escrowNoticeText, rtlText(isRtl)]}>
                  {translate('common.ui_each_lesson_is_value0_times_follow_the_coach_wor', { value0: (isRtl) ? String(formatSessionDurationLabel(sessionDurationMinutes, true)) : String(formatSessionDurationLabel(sessionDurationMinutes, false)) })}
                </Text>
              </View>
            </View>
          ) : null}

          {/* STEP 4: REVIEW BOOKING */}
          {step === 'review' ? (
            <View style={styles.stepWrap}>
              <View style={[styles.reviewCoachCard, rtlRow(isRtl)]}>
                <Avatar src={instructor.avatar} name={coachName} size="md" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.reviewCoachName, rtlText(isRtl)]} numberOfLines={1}>
                    {coachName}
                  </Text>
                  <Text style={[styles.reviewCoachVehicle, rtlText(isRtl)]} numberOfLines={1}>
                    {vehicleLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.reviewSummaryCard}>
                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_package')}</Text>
                  <Text style={[styles.specValue, rtlText(isRtl), { flex: 1 }]}>
                    {activePackage
                      ? (() => {
                          const count =
                            activePackage.isCenterPackage && activePackage.sessionsCount
                              ? activePackage.sessionsCount
                              : calculatePackageSessionsCount(
                                  activePackage.hours,
                                  sessionDurationMinutes
                                );
                          return translate('common.ui_value0_value1_hrs_value2_lessons_value3', { value0: (isRtl) ? String(activePackage.titleAr || activePackage.title) : String(activePackage.title), value1: String(activePackage.hours), value2: String(count), value3: (isRtl) ? String(formatSessionDurationLabel(sessionDurationMinutes, true, true)) : String(formatSessionDurationLabel(sessionDurationMinutes, false, true)) });
                        })()
                      : translate('common.ui_text')}
                  </Text>
                </View>

                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_first_lesson')}</Text>
                  <Text style={[styles.specValue, styles.tabular]}>
                    {selectedDateDisplay}, {selectedSlotLabel}
                  </Text>
                </View>

                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_scheduling')}</Text>
                  <Text style={styles.specValue}>
                    {chosenStrategy === 'lock_all_sessions'
                      ? translate('common.ui_fixed_weekly_slot')
                      : translate('common.ui_flexible')}
                  </Text>
                </View>

                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>
                    {translate('common.ui_area_point')}
                  </Text>
                  <Text style={[styles.specValue, rtlText(isRtl), { flex: 1 }]}>
                    {(chosenPoint
                      ? isRtl
                        ? chosenPoint.nameAr || chosenPoint.nameEn
                        : chosenPoint.nameEn || chosenPoint.nameAr
                      : pickupArea || areasDisplay) +
                      (distanceKm !== null ? ` (${distanceKm} ${translate('common.ui_km')})` : '')}
                  </Text>
                </View>

                {chosenPoint?.coordinates || instructorCoords ? (
                  <MapViewCard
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
                    height={155}
                    isRtl={isRtl}
                  />
                ) : null}

                <View style={styles.reviewDivider} />

                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <Text style={styles.specLabel}>{translate('common.ui_total')}</Text>
                  <Text style={[styles.reviewTotalPrice, styles.tabular]}>
                    {activePackagePriceEgp.toLocaleString()} {translate('common.ui_egp')}
                  </Text>
                </View>

                <Text style={[styles.serviceFeeNote, rtlText(isRtl)]}>
                  {translate('common.ui_price_includes_the_drevo_service_fee')}
                </Text>
              </View>

              <View style={[styles.escrowNoticeCard, rtlRow(isRtl)]}>
                <Lock size={18} color={DREVO_COLORS.cobalt} style={{ marginTop: 2 }} />
                <Text style={[styles.escrowNoticeText, rtlText(isRtl)]}>
                  {translate('common.ui_kept_by_drevo_the_coach_is_paid_one_lesson_at_a')}
                </Text>
              </View>

              <View style={[styles.cancelGuaranteeCard, rtlRow(isRtl)]}>
                <Calendar size={18} color={DREVO_COLORS.cobalt} style={{ marginTop: 2 }} />
                <Text style={[styles.escrowNoticeText, rtlText(isRtl)]}>
                  {translate('common.ui_cancel_any_lesson_and_keep_100_of_your_credit')}
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {/* Sticky Bottom Bar */}
        <View style={styles.bottomBar}>
          {step === 'coach' ? (
            <View style={[styles.coachBottomRow, rtlRow(isRtl)]}>
              <View style={{ flexShrink: 0 }}>
                <Text style={[styles.fromPriceLabel, rtlText(isRtl)]}>
                  {translate('common.ui_packages_from')}
                </Text>
                <Text style={[styles.fromPriceVal, styles.tabular]}>
                  {startingPriceEgp !== null
                    ? `${startingPriceEgp.toLocaleString()} ${translate('common.ui_egp')}`
                    : loadingPackages && isCenterCoach
                    ? '...'
                    : '—'}
                </Text>
              </View>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setStep('package')}
                style={styles.ctaPrimaryBtn}
              >
                <Text style={styles.ctaPrimaryText}>
                  {translate('common.ui_choose_package_2', { value0: (isRtl) ? String(coachFirst) : '' })}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {step === 'package' ? (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              disabled={loadingPackages || !activePackage || effectivePackages.length === 0}
              onPress={() => {
                if (!activePackage || effectivePackages.length === 0) return;
                setStep('slot');
              }}
              style={[
                styles.ctaPrimaryFull,
                (loadingPackages || !activePackage || effectivePackages.length === 0) &&
                  styles.ctaDisabled,
              ]}
            >
              <Text style={styles.ctaPrimaryText}>{translate('common.ui_continue')}</Text>
            </TouchableOpacity>
          ) : null}

          {step === 'slot' ? (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={handleSlotContinue}
              style={styles.ctaPrimaryFull}
            >
              <Text style={styles.ctaPrimaryText}>{translate('common.ui_continue')}</Text>
            </TouchableOpacity>
          ) : null}

          {step === 'review' ? (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              disabled={!activePackage}
              onPress={() => {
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
              style={[styles.ctaPrimaryFull, !activePackage && styles.ctaDisabled]}
            >
              <Text style={styles.ctaPrimaryText}>
                {translate('common.ui_continue_to_payment')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  root: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: DREVO_COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    gap: 10,
  },
  headerTopRow: {
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
  },
  headerTitleRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  stepBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
    marginTop: 2,
  },
  progressRow: {
    gap: 6,
  },
  progressSeg: {
    flex: 1,
    height: 6,
    borderRadius: 99,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  stepWrap: {
    gap: 16,
  },
  heroCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  heroTextCenter: {
    alignItems: 'center',
    gap: 4,
  },
  heroName: {
    fontSize: 21,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  verifiedRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  verifiedLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  myCoachTag: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  metricsCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 36,
    backgroundColor: DREVO_COLORS.border,
  },
  metricNum: {
    fontSize: 19,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  specsCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    gap: 12,
  },
  specRow: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  specLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  specValue: {
    fontSize: 14,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  specValueBlue: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  distRow: {
    alignItems: 'center',
    gap: 4,
  },
  sectionCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    gap: 10,
  },
  mapTitleRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mapTitleLeft: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  mapTitleText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  mapDistText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  aboutWrap: {
    gap: 6,
  },
  subHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  aboutBody: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  mediaBtn: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 14,
  },
  mediaThumb: {
    width: 44,
    height: 58,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  mediaSub: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  reviewsHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  reviewCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  reviewTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reviewAuthor: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  reviewRatingRow: {
    alignItems: 'center',
    gap: 4,
  },
  reviewRatingText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.amberText,
  },
  reviewComment: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  reviewsFallbackBtn: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reviewsFallbackLeft: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  reviewsFallbackText: {
    fontSize: 14,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  optionCard: {
    minHeight: 62,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    gap: 12,
  },
  optionCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  optionCardIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  optionSub: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  optionPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  escrowNoticeCard: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'flex-start',
    gap: 12,
  },
  escrowNoticeText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  cancelGuaranteeCard: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'flex-start',
    gap: 12,
  },
  daysStrip: {
    gap: 8,
    paddingBottom: 4,
  },
  dayChip: {
    width: 64,
    height: 76,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayChipActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  dayChipIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  dayChipLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  dayChipNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  slotsGrid: {
    flexWrap: 'wrap',
    gap: 10,
  },
  slotBox: {
    width: '48%',
    height: 62,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  slotBoxTaken: {
    backgroundColor: DREVO_COLORS.disabledWell,
    borderColor: DREVO_COLORS.disabledWell,
  },
  slotBoxActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  slotBoxIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  slotTimeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  slotStateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  slotErrorText: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  reviewCoachCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    alignItems: 'center',
    gap: 14,
  },
  reviewCoachName: {
    fontSize: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  reviewCoachVehicle: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  reviewSummaryCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    gap: 12,
  },
  reviewDivider: {
    height: 1,
    backgroundColor: DREVO_COLORS.border,
  },
  reviewTotalPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  serviceFeeNote: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: DREVO_COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  coachBottomRow: {
    alignItems: 'center',
    gap: 14,
  },
  fromPriceLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  fromPriceVal: {
    fontSize: 18,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  ctaPrimaryBtn: {
    flex: 1,
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...DREVO_SHADOWS.button,
  },
  ctaPrimaryFull: {
    width: '100%',
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...DREVO_SHADOWS.button,
  },
  ctaPrimaryText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  optionCardCol: {
    padding: 14,
    borderRadius: DREVO_RADII.card,
    borderWidth: 1.5,
    gap: 10,
  },
  learnChecklistBox: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.line,
    gap: 5,
  },
  learnChecklistHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  learnChecklistRow: {
    alignItems: 'center',
    gap: 6,
  },
  learnChecklistText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  learnMoreHint: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  ctaDisabled: {
    opacity: 0.45,
  },
  pkgStateCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    borderRadius: DREVO_RADII.card,
    paddingVertical: 28,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pkgStateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  pkgStateDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  pkgRefreshBtn: {
    marginTop: 4,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobalt,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 6,
  },
  pkgRefreshBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  pkgErrorCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: DREVO_RADII.card,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pkgErrorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#991B1B',
    textAlign: 'center',
  },
  pkgErrorDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#B91C1C',
    textAlign: 'center',
    lineHeight: 18,
  },
  pkgRetryBtn: {
    marginTop: 6,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    gap: 6,
  },
  pkgRetryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pkgInlineLoading: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  pkgInlineLoadingText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.cobalt,
  },
  pkgInlineWarn: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  pkgInlineWarnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  pkgInlineRetryLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
    textDecorationLine: 'underline',
  },
});
