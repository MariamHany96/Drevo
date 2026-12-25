import React, { useMemo, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { useMobileNavigation } from '@navigation/MobileNavigationContext';
import { SUPPORT_PHONE } from '@core/config';
import { EscrowLedgerDrawer } from './EscrowLedgerDrawer';
import { MultiSessionBookingModal } from './MultiSessionBookingModal';
import { InteractiveBookingCalendarModal } from './InteractiveBookingCalendarModal';
import { StudentCancelLessonModal } from './StudentCancelLessonModal';
import { BookingMeetingPointChatModal } from '@features/chat/BookingMeetingPointChatModal';
import { StudentRatingModal } from './StudentRatingModal';
import { InstructorReviewsModal } from './InstructorReviewsModal';
import { NearbyInstructorsMapView } from './NearbyInstructorsMapView';
import { EmergencySosModal } from '@features/life/safety/EmergencySosModal';
import { InstructorMediaProfileModal } from './InstructorMediaProfileModal';
import { ReelsFeedModal } from './ReelsFeedModal';
import { InstructorMediaSlider } from './InstructorMediaSlider';
import { StudentProgressDashboard } from './StudentProgressDashboard';
import { SkillPassportView } from './SkillPassportView';
import { PrototypeLearnScreen } from './PrototypeLearnScreen';
import { PrototypeCenterRequestModal } from './PrototypeCenterRequestModal';
import {
  PrototypeLessonScenarioModal,
  type LessonScenarioStep,
} from './PrototypeLessonScenarioModal';
import { PrototypeBookNextSlotModal } from './PrototypeBookNextSlotModal';
import { DrevoNotificationsOverlay } from '@features/notifications/NotificationsModalOrDrawer';
import { Avatar, DrevoLogo, Modal, getYouTubeThumbnailUrl } from '@shared/ui';
import {
  Instructor,
  CenterBookingRequest,
  CenterPoint,
  CenterProposedDriver,
  Coordinates,
  ShiftId,
  StudentPackageSessionCredit,
} from '@core/types';
import { useStudentLocation } from '@core/hooks/useStudentLocation';
import { COURSE_PACKAGES } from '@core/data/seedCatalog';
import { ApiService, submitBookingRequest, trackBookingRequestStatus } from '@core/api/apiService';
import markWhiteImg from '@assets/drevo/markWhite.png';
import theoryEnginePoster from '@assets/drevo/poster-engine.jpg';
import theoryFaultsPoster from '@assets/drevo/poster-faults.jpg';
import theorySignsPoster from '@assets/drevo/poster-moroor.jpg';
import theoryBrakesPoster from '@assets/drevo/poster-brakes.jpg';
import {
  NoAvailabilityAlternativesCard,
} from './InstructorAvailabilitySelector';
import { BookingConfirmation } from './BookingConfirmation';
import { CoachBookingJourneyModal } from './CoachBookingJourneyModal';
import { getNativeLocation } from '@platform/nativeBridge';
import { doesInstructorMatchGenderPolicy } from '@core/booking/genderFilter';
import {
  filterPackagesByRegion,
  resolveCustomerDisplayPrice,
} from '@core/booking/pricingPolicy';
import { resolveCoachPackages } from '@core/booking/centerPackages';
import {
  SHIFT_MAP,
  buildDateOptionFromIso,
  doesInstructorMatchDateAndShift,
  getUpcomingDates,
  getDriverAvailableShiftsForDay,
} from '@core/booking/shiftSchedule';
import { CANONICAL_EGYPT_REGIONS, doesAreaMatch, resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import {
  doesInstructorCoverArea,
  rankMatchingInstructors,
} from '@core/booking/matchingAlgorithm';
import {
  resolveSessionDurationMinutes,
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
} from '@core/booking/sessionDuration';
import {
  Award,
  Bell,
  BellRing,
  Calendar,
  Car,
  ChevronRight,
  Clock,
  CreditCard,
  Film,
  GraduationCap,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Play,
  PlayCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';

export interface StudentLearnHomeProps {
  sectionTab?: 'home' | 'coaches' | 'lessons' | 'learn';
}

export const StudentLearnHome: React.FC<StudentLearnHomeProps> = ({ sectionTab = 'home' }) => {
  const {
    studentProfile,
    setStudentProfile,
    skills,
    activeSession,
    packagePass,
    purchasePackagePass,
    bookNextSessionSlot,
    requestRescheduleSession,
    setShowOnboardingModal,
    language,
    instructors,
    setInstructors,
    packages,
    selectedPackage,
    setSelectedPackage,
    setShowBookingSuccessToast,
    trainingCenters,
    centerRequests,
    refreshCenterEcosystem,
    refreshAllDataFromDb,
    setActiveSession,
    partnerNotifications,
    markNotificationRead,
    bookingPreferences,
    updateBookingPreferences,
    resetBookingPreferences,
    matchingInstructorsResult,
    pricingDisplayMode,
    hasGraduated,
  } = useApp();

  const {
    setActiveTab,
    setShowAccountSheet,
    learnSegment,
    setLearnSegment,
    selectedLearnLessonId,
    setSelectedLearnLessonId,
  } = useMobileNavigation();
  const isRtl = language === 'ar';
  const { coords: studentCoords, distanceFrom: distanceFromStudent } = useStudentLocation(
    studentProfile.area,
    studentProfile.areaAr
  );

  // Section-scoped UI states
  const [coachListView, setCoachListView] = useState<'list' | 'map'>('list');
  const [coachesSearchQuery, setCoachesSearchQuery] = useState<string>('');
  const [lessonsFilter, setLessonsFilter] = useState<'upcoming' | 'completed'>('upcoming');
  const [showProgressModal, setShowProgressModal] = useState<boolean>(false);
  const [showFiltersSheet, setShowFiltersSheet] = useState<boolean>(false);
  const [showSpotlightGuide, setShowSpotlightGuide] = useState<boolean>(false);
  const [guideStep, setGuideStep] = useState<number>(0);
  const [recommendedCoachIds, setRecommendedCoachIds] = useState<Set<string>>(() => new Set());
  const [backendAreaCoaches, setBackendAreaCoaches] = useState<Instructor[] | null>(null);
  const [coachesRefreshTick, setCoachesRefreshTick] = useState<number>(0);

  // Modals & drawers
  const [showSkillPassportModal, setShowSkillPassportModal] = useState<boolean>(false);
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState<boolean>(false);
  const [packagePickerCoach, setPackagePickerCoach] = useState<Instructor | null>(null);
  const [pickerSelectedPackageId, setPickerSelectedPackageId] = useState<string>('');
  const [showBookingSlotDrawer, setShowBookingSlotDrawer] = useState<boolean>(false);
  const [slotDrawerMode, setSlotDrawerMode] = useState<'next' | 'reschedule'>('next');
  const [rescheduleSessionNumber, setRescheduleSessionNumber] = useState<number>(1);
  const [centerRequestModalMode, setCenterRequestModalMode] = useState<'form' | 'status' | null>(null);
  const [lessonScenarioTarget, setLessonScenarioTarget] = useState<{
    initialStep: LessonScenarioStep;
    passSession?: StudentPackageSessionCredit | null;
  } | null>(null);
  const [showCalendarModal, setShowCalendarModal] = useState<boolean>(false);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [cancelTargetPassSession, setCancelTargetPassSession] = useState<StudentPackageSessionCredit | null>(null);
  const [rescheduleTargetPassSession, setRescheduleTargetPassSession] = useState<StudentPackageSessionCredit | null>(null);
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [showRatingModal, setShowRatingModal] = useState<boolean>(false);
  const [showReviewsModal, setShowReviewsModal] = useState<boolean>(false);
  const [selectedReviewsCoach, setSelectedReviewsCoach] = useState<Instructor | null>(null);
  const [selectedRatingCoach, setSelectedRatingCoach] = useState<Instructor | null>(null);
  const [selectedRatingSessionNum, setSelectedRatingSessionNum] = useState<number | undefined>(undefined);
  const [sharingLiveLocation, setSharingLiveLocation] = useState<boolean>(false);
  const [liveLocationError, setLiveLocationError] = useState<string | null>(null);
  const [bookingSlotError, setBookingSlotError] = useState<string | null>(null);
  const [submittingNextSlot, setSubmittingNextSlot] = useState<boolean>(false);
  const [selectedMediaCoach, setSelectedMediaCoach] = useState<Instructor | null>(null);
  const [mediaModalInitialTab, setMediaModalInitialTab] = useState<'reels' | 'gallery' | 'about'>('reels');
  const [mediaModalInitialReel, setMediaModalInitialReel] = useState<any>(null);
  const [showNearbyMapModal, setShowNearbyMapModal] = useState<boolean>(false);
  const [showSosModal, setShowSosModal] = useState<boolean>(false);
  const [selectedCalendarCoach, setSelectedCalendarCoach] = useState<Instructor | null>(null);
  const [selectedCalendarSessionNum, setSelectedCalendarSessionNum] = useState<number | undefined>(undefined);
  const [showEscrowLedger, setShowEscrowLedger] = useState<boolean>(false);
  const [showMultiBooking, setShowMultiBooking] = useState<boolean>(false);
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const [selectedBookingDay, setSelectedBookingDay] = useState<string>(
    () => upcomingDates[1]?.displayLabelEn || 'Tomorrow'
  );
  const [selectedBookingTime, setSelectedBookingTime] = useState<string>('03:00 PM - 05:00 PM');
  const {
    selectedDateIso,
    selectedShift,
    genderFilter: filterGender,
  } = bookingPreferences;
  const [showAllMatchingDrivers] = useState<boolean>(false);
  const [submittingCustomTimeReq, setSubmittingCustomTimeReq] = useState<boolean>(false);
  const [customTimeNote, setCustomTimeNote] = useState<string>('');
  const [customTimeReqError, setCustomTimeReqError] = useState<string | null>(null);
  const [selectedProposedSlotChoice, setSelectedProposedSlotChoice] = useState<{
    requestId: string;
    driverId: string;
    driverName: string;
    driverNameAr: string;
    avatar: string;
    transmission: string;
    slotId: string;
    date: string;
    timeSlot: string;
  } | null>(null);
  const [chatTarget, setChatTarget] = useState<{
    bookingId: string;
    partnerName: string;
    partnerAvatar?: string;
    pickupLocation: string;
    recipientRole: 'instructor' | 'center_driver' | 'center_manager';
    recipientId?: string;
    requestId?: string;
    driverId?: string;
    centerId?: string;
  } | null>(null);
  const [pendingCenterRequestMatch, setPendingCenterRequestMatch] = useState<{
    requestId: string;
    driverId: string;
    slotId?: string;
    date: string;
    timeSlot: string;
    selectedPoint?: CenterPoint;
    pickupCoordinates?: Coordinates;
  } | null>(null);
  const [bookingConfirmationTarget, setBookingConfirmationTarget] = useState<{
    instructor: Instructor;
    date: string;
    timeSlot: string;
    shiftId?: ShiftId;
    selectedPoint?: CenterPoint;
    centerRequestMatch?: {
      requestId: string;
      driverId: string;
      slotId?: string;
      date: string;
      timeSlot: string;
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    };
  } | null>(null);
  const [showReelsFeed, setShowReelsFeed] = useState<boolean>(false);
  const [journeyTarget, setJourneyTarget] = useState<{
    instructor: Instructor;
    step?: 'coach' | 'package' | 'slot' | 'review';
    date?: string;
    timeSlot?: string;
    shiftId?: ShiftId;
  } | null>(null);
  React.useEffect(() => {
    const onReplayGuide = () => {
      setGuideStep(0);
      setShowSpotlightGuide(true);
    };
    window.addEventListener('drevo-replay-guide', onReplayGuide);
    return () => window.removeEventListener('drevo-replay-guide', onReplayGuide);
  }, []);

  React.useEffect(() => {
    let active = true;
    ApiService.getRecommendations({
      area: studentProfile.area || undefined,
      shift: selectedShift !== 'all' ? selectedShift : undefined,
      transmission: studentProfile.transmission || undefined,
      studentGender: studentProfile.gender || undefined,
      instructorGender: filterGender !== 'all' ? filterGender : undefined,
    })
      .then((res) => {
        if (!active || !res?.recommendations) return;
        setRecommendedCoachIds(new Set(res.recommendations.map((c: Instructor) => c.id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [studentProfile.area, studentProfile.transmission, studentProfile.gender, selectedShift, filterGender]);

  const activeRegion = studentProfile.area;
  const activePackagesList = useMemo(
    () =>
      filterPackagesByRegion(
        packages && packages.length > 0 ? packages : COURSE_PACKAGES,
        activeRegion
      ),
    [packages, activeRegion]
  );

  const lowestPackage = activePackagesList[0] || COURSE_PACKAGES[0];

  const selectedAreaEn = useMemo(() => {
    const rawAreas = Array.isArray((studentProfile as any).areas)
      ? ((studentProfile as any).areas as string[]).map((s) => String(s || '').trim()).filter(Boolean)
      : [];
    const splitAreaEn = studentProfile.area
      ? studentProfile.area
          .split(/[،,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const list = splitAreaEn.length >= rawAreas.length && splitAreaEn.length > 0 ? splitAreaEn : rawAreas;
    return list.join(', ');
  }, [(studentProfile as any).areas, studentProfile.area]);

  const selectedAreaAr = selectedAreaEn ? undefined : studentProfile.areaAr?.trim() || undefined;

  const instructorsSyncKey = useMemo(
    () =>
      instructors
        .map((i) => `${i.id}|${i.locationArea || ''}|${i.status || ''}|${i.verified ? 1 : 0}|${i.gender || ''}`)
        .sort()
        .join(';'),
    [instructors]
  );

  React.useEffect(() => {
    if (sectionTab === 'coaches' || sectionTab === 'home') {
      setCoachesRefreshTick((t) => t + 1);
    }
  }, [sectionTab]);

  React.useEffect(() => {
    const onFocus = () => setCoachesRefreshTick((t) => t + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  React.useEffect(() => {
    let active = true;
    ApiService.getInstructors({
      areas: selectedAreaEn || undefined,
      area: selectedAreaEn || undefined,
      areaAr: selectedAreaAr || undefined,
      studentId: !selectedAreaEn && !selectedAreaAr ? studentProfile.id || undefined : undefined,
      audience: 'student',
      studentGender: studentProfile.gender || undefined,
      instructorGender: filterGender !== 'all' ? filterGender : undefined,
    })
      .then((res) => {
        if (!active) return;
        setBackendAreaCoaches(Array.isArray(res) ? res : []);
      })
      .catch(() => {
        if (active) setBackendAreaCoaches([]);
      });
    return () => {
      active = false;
    };
  }, [
    selectedAreaEn,
    selectedAreaAr,
    studentProfile.id,
    studentProfile.gender,
    filterGender,
    instructorsSyncKey,
    coachesRefreshTick,
  ]);

  // Unified verified & active instructors pool dynamically fetched from API for the student's chosen area(s).
  const activeVerifiedInstructors = useMemo(() => {
    if (backendAreaCoaches !== null) return backendAreaCoaches;
    return instructors.filter((inst) => {
      if (!inst.id || (!inst.name && !inst.nameAr)) return false;
      if (inst.verified === false || inst.status !== 'active') return false;
      if (inst.providerType === 'center_driver' && inst.centerId && trainingCenters.length > 0) {
        const parentCenter = trainingCenters.find((c) => c.id === inst.centerId);
        if (parentCenter && parentCenter.status === 'suspended') return false;
      }
      if (!doesInstructorMatchGenderPolicy(inst, studentProfile.gender, filterGender)) {
        return false;
      }
      if (
        (selectedAreaEn || selectedAreaAr) &&
        !doesInstructorCoverArea(inst, selectedAreaEn, selectedAreaAr)
      ) {
        return false;
      }
      return true;
    });
  }, [
    backendAreaCoaches,
    instructors,
    trainingCenters,
    studentProfile.gender,
    filterGender,
    selectedAreaEn,
    selectedAreaAr,
  ]);

  const localApprovedCenters = useMemo(
    () =>
      trainingCenters.filter(
        (c) =>
          c.status === 'approved' &&
          doesAreaMatch(
            [c.locationArea, c.locationAreaAr, ...(c.serviceAreas || [])],
            [studentProfile.area, studentProfile.areaAr]
          )
      ),
    [trainingCenters, studentProfile.area, studentProfile.areaAr]
  );

  const localCentersCount = localApprovedCenters.length;
  const hasApprovedCenterInArea = localCentersCount > 0;

  const {
    selectedDateOption,
    alternatives: alternateAvailability,
    fallbackMessageEn,
    fallbackMessageAr,
  } = matchingInstructorsResult;

  const hasActiveFilter =
    selectedDateIso !== 'all' ||
    selectedShift !== 'all' ||
    filterGender !== 'all';

  const displayCoaches = useMemo(() => {
    if (!hasActiveFilter) return activeVerifiedInstructors;
    return activeVerifiedInstructors.filter((inst) => {
      if (!doesInstructorMatchGenderPolicy(inst, studentProfile.gender, filterGender)) {
        return false;
      }
      return doesInstructorMatchDateAndShift(inst, selectedDateOption, selectedShift);
    });
  }, [
    hasActiveFilter,
    activeVerifiedInstructors,
    studentProfile.gender,
    filterGender,
    selectedDateOption,
    selectedShift,
  ]);
  const TOP_MATCH_LIMIT = 6;

  const rankedMatches = useMemo(() => {
    const base = rankMatchingInstructors(displayCoaches, {
      preferredArea: studentProfile.area || '',
      preferredTransmission: studentProfile.transmission || 'automatic',
      selectedDateOption,
      selectedShift,
    });
    const q = coachesSearchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(({ instructor }) => {
      const hay = [
        instructor.name,
        instructor.nameAr,
        instructor.vehicleModel,
        instructor.locationArea,
        instructor.locationAreaAr,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [
    displayCoaches,
    studentProfile.area,
    studentProfile.transmission,
    selectedDateOption,
    selectedShift,
    coachesSearchQuery,
  ]);

  const visibleRankedMatches = useMemo(
    () => (showAllMatchingDrivers ? rankedMatches : rankedMatches.slice(0, TOP_MATCH_LIMIT)),
    [rankedMatches, showAllMatchingDrivers]
  );

  const activeCustomTimeRequests = useMemo(() => {
    const statusPriority: Record<string, number> = {
      confirmed: 5,
      driver_proposed: 4,
      awaiting_driver_selection: 3,
      accepted: 2,
      pending: 1,
      rejected: 0,
    };

    const filtered = (centerRequests || []).filter((r) => {
      if (r.status === 'cancelled' || r.status === 'completed' || r.status === 'claimed_by_other') {
        return false;
      }
      if (
        (studentProfile.area || studentProfile.areaAr) &&
        !doesAreaMatch([r.locationArea, r.locationAreaAr], [studentProfile.area, studentProfile.areaAr])
      ) {
        return false;
      }
      return true;
    });

    const byGroup = new Map<string, CenterBookingRequest>();
    for (const req of filtered) {
      const groupKey = req.broadcastGroupId || req.id;
      const existing = byGroup.get(groupKey);
      if (!existing) {
        byGroup.set(groupKey, req);
        continue;
      }
      const nextScore = statusPriority[req.status] ?? 0;
      const prevScore = statusPriority[existing.status] ?? 0;
      if (nextScore > prevScore) {
        byGroup.set(groupKey, req);
      }
    }

    // A paid request has become a lesson, so it no longer waits for anything.
    return Array.from(byGroup.values()).filter((r) => r.status !== 'confirmed');
  }, [centerRequests, studentProfile.area, studentProfile.areaAr]);

  const hasProposedDriversActive = activeCustomTimeRequests.some(
    (r) => r.status === 'driver_proposed' && (r.proposedDrivers?.length || 0) > 0
  );

  const handleSubmitCustomTimeRequest = async (
    payload?:
      | string
      | {
          centerId?: string;
          preferredDateIso?: string;
          preferredTimeLabel?: string;
          packageId?: string;
        }
  ): Promise<boolean> => {
    setSubmittingCustomTimeReq(true);
    setCustomTimeReqError(null);
    try {
      const targetCenterId =
        typeof payload === 'string' && payload.trim()
          ? payload.trim()
          : typeof payload === 'object' && payload?.centerId?.trim()
          ? payload.centerId.trim()
          : 'auto';
      const isBroadcast = targetCenterId === 'auto';
      const requestedPkgId =
        typeof payload === 'object' ? payload?.packageId : undefined;
      const chosenPkg =
        (requestedPkgId
          ? activePackagesList.find((p) => p.id === requestedPkgId)
          : null) ||
        selectedPackage ||
        lowestPackage;
      const requestedDateIso =
        typeof payload === 'object' ? payload?.preferredDateIso : undefined;
      const dateOpt =
        (requestedDateIso ? buildDateOptionFromIso(requestedDateIso) : null) ||
        selectedDateOption;
      const dayLabel = dateOpt
        ? `${dateOpt.compactDateEn} (${dateOpt.isoDate})`
        : requestedDateIso || upcomingDates[1]?.displayLabelEn || 'Tomorrow';
      const requestedTimeLabel =
        typeof payload === 'object' ? payload?.preferredTimeLabel : undefined;
      const timeLabel =
        requestedTimeLabel ||
        (selectedShift === 'all'
          ? '08:00 AM - 04:00 PM'
          : `${SHIFT_MAP[selectedShift].rangeEn} (${SHIFT_MAP[selectedShift].defaultSlots[0]})`);
      const areaLabels = resolveAreaBilingualLabels(studentProfile.area || studentProfile.areaAr);

      const res = await submitBookingRequest({
        centerId: targetCenterId,
        broadcast: isBroadcast,
        studentId: studentProfile.id || '',
        studentName: studentProfile.name || (isRtl ? 'متدرب دريفو' : 'Drevo Learner'),
        studentPhone: studentProfile.phone || '',
        packageId: chosenPkg.id,
        packageTitle: chosenPkg.title,
        packageTitleAr: chosenPkg.titleAr,
        amountEgp: resolveCustomerDisplayPrice({ pkg: chosenPkg, mode: pricingDisplayMode }),
        serviceType: 'Preferred Area & Slot Broadcast',
        transmission: studentProfile.transmission || 'automatic',
        locationArea: areaLabels.en,
        locationAreaAr: areaLabels.ar,
        preferredDate: dayLabel,
        preferredTime: timeLabel,
        notes: customTimeNote.trim(),
      });

      if (res.success) {
        setCustomTimeNote('');
        await refreshCenterEcosystem();
        const totalTargets =
          res.totalTargets ?? ((res.dispatchedCenterCount ?? 0) + (res.dispatchedDriverCount ?? 0) || 1);
        setShowBookingSuccessToast(
          isRtl
            ? `تم إرسال طلبك إلى ${totalTargets} مدرب في منطقتك! أول من يؤكد توفره سيظهر هنا فوراً.`
            : `Coach request sent in your area! The first available coach to accept will appear here right away.`
        );
        return true;
      } else {
        const msg = isRtl
          ? res.errorAr || res.error || 'تعذر إرسال الطلب حالياً'
          : res.error || 'Could not submit request right now';
        setCustomTimeReqError(msg);
        setShowBookingSuccessToast(msg);
        return false;
      }
    } finally {
      setSubmittingCustomTimeReq(false);
    }
  };

  const handleCancelCustomTimeRequest = async (requestId: string) => {
    await ApiService.updateCenterBookingStatus(
      requestId,
      'cancelled',
      'Cancelled by student',
      'student'
    );
    await refreshCenterEcosystem();
  };

  const upcomingPassSessionsList = useMemo(
    () =>
      (packagePass?.sessions || []).filter((s) =>
        ['confirmed', 'upcoming', 'requested', 'scheduled', 'reschedule_requested'].includes(
          s.status
        )
      ),
    [packagePass?.sessions]
  );
  const isActiveSessionUpcoming = Boolean(
    activeSession && activeSession.status !== 'cancelled' && activeSession.status !== 'completed'
  );
  const hasUpcomingLesson = Boolean(isActiveSessionUpcoming || upcomingPassSessionsList.length > 0);
  const hasSelectedInstructor = Boolean(packagePass || isActiveSessionUpcoming);

  const openChatWithTarget = (target: {
    bookingId: string;
    partnerName: string;
    partnerAvatar?: string;
    pickupLocation: string;
    recipientRole: 'instructor' | 'center_driver' | 'center_manager';
    recipientId?: string;
    requestId?: string;
    driverId?: string;
    centerId?: string;
  }) => {
    setChatTarget(target);
    setShowChatModal(true);
  };

  const buildCoachFromProposedDriver = (
    drv: CenterProposedDriver,
    req: CenterBookingRequest
  ): Instructor => {
    const existing = instructors.find((i) => i.id === drv.driverId);
    const mergedGalleryPhotos =
      drv.galleryPhotos && drv.galleryPhotos.length > 0
        ? drv.galleryPhotos
        : existing?.galleryPhotos && existing.galleryPhotos.length > 0
        ? existing.galleryPhotos
        : existing?.imageUrls;
    const mergedVideoReels =
      drv.videoReels && drv.videoReels.length > 0
        ? drv.videoReels
        : existing?.videoReels;
    if (existing) {
      return {
        ...existing,
        name: drv.driverName || existing.name,
        nameAr: drv.driverNameAr || existing.nameAr,
        avatar: drv.avatar || existing.avatar,
        vehicleModel: drv.vehicleModel || existing.vehicleModel,
        rating: drv.rating || existing.rating,
        galleryPhotos: mergedGalleryPhotos,
        imageUrls: mergedGalleryPhotos,
        videoReels: mergedVideoReels,
        experienceYears: drv.experienceYears ?? existing.experienceYears,
        gender: drv.gender ?? existing.gender,
        isCenterManaged: req.providerType !== 'independent',
        centerCustomerPriceEgp: drv.centerCustomerPriceEgp ?? existing.centerCustomerPriceEgp,
        centerPackagePricing: drv.centerPackagePricing ?? existing.centerPackagePricing,
        sessionDurationMinutes:
          drv.sessionDurationMinutes ??
          req.sessionDurationMinutes ??
          existing.sessionDurationMinutes,
        address: drv.address || req.centerAddress || existing.address,
        addressAr: drv.addressAr || req.centerAddressAr || existing.addressAr,
        coordinates: drv.coordinates || req.centerCoordinates || existing.coordinates,
        points:
          drv.points && drv.points.length > 0
            ? drv.points
            : req.centerPoints && req.centerPoints.length > 0
            ? req.centerPoints
            : existing.points,
      };
    }
    return {
      id: drv.driverId,
      name: drv.driverName,
      nameAr: drv.driverNameAr || drv.driverName,
      gender: drv.gender,
      avatar: drv.avatar || '',
      rating: drv.rating || 0,
      reviewsCount: drv.reviewsCount || 12,
      phone: drv.phone || '',
      vehicleModel: drv.vehicleModel || 'Hyundai Elantra',
      vehicleYear: drv.vehicleYear || 2024,
      transmission: (drv.transmission as any) || req.transmission || 'automatic',
      locationArea: drv.locationArea || req.locationArea || studentProfile.area || 'New Cairo & 5th Settlement',
      locationAreaAr:
        drv.locationAreaAr || req.locationAreaAr || studentProfile.areaAr || 'القاهرة الجديدة والتجمع الخامس',
      hourlyRateEgp: drv.hourlyRateEgp || 350,
      bio: drv.bio || '',
      bioAr: drv.bioAr || '',
      verified: true,
      status: 'active',
      badges: drv.badges && drv.badges.length > 0 ? drv.badges : ['Verified Coach', 'Dual-Control Car'],
      nationalIdNumber: '',
      licenseNumber: '',
      rokhsaExpiry: '',
      criminalRecordChecked: true,
      completedLessons: drv.completedLessons ?? 24,
      passRate: drv.passRate ?? 0,
      cancellationRate: 0,
      penaltyFinesTotalEgp: 0,
      rejectionCount30Days: 0,
      experienceYears: drv.experienceYears ?? 3,
      qualifications: drv.qualifications || ['Defensive Driving'],
      galleryPhotos: drv.galleryPhotos,
      imageUrls: drv.galleryPhotos,
      videoReels: drv.videoReels,
      isCenterManaged: req.providerType !== 'independent',
      centerCustomerPriceEgp: drv.centerCustomerPriceEgp,
      centerPackagePricing: drv.centerPackagePricing,
      sessionDurationMinutes: drv.sessionDurationMinutes ?? req.sessionDurationMinutes,
      address: drv.address || req.centerAddress,
      addressAr: drv.addressAr || req.centerAddressAr,
      coordinates: drv.coordinates || req.centerCoordinates,
      points:
        drv.points && drv.points.length > 0
          ? drv.points
          : req.centerPoints,
    };
  };

  const handleBookProposedDriver = (
    req: CenterBookingRequest,
    drv: CenterProposedDriver,
    selectedPoint?: CenterPoint
  ) => {
    const coach = buildCoachFromProposedDriver(drv, req);
    const openSlots = (drv.confirmedSlots || []).filter((s) => s.confirmedAvailable);
    const chosenSlot =
      selectedProposedSlotChoice?.requestId === req.id &&
      selectedProposedSlotChoice?.driverId === drv.driverId
        ? openSlots.find((s) => s.slotId === selectedProposedSlotChoice.slotId) || openSlots[0]
        : openSlots[0];

    const slotDate = chosenSlot?.date || req.preferredDate || upcomingDates[1]?.displayLabelEn || 'Tomorrow';
    const slotTime = chosenSlot?.timeSlot || req.preferredTime || '10:00 AM - 12:00 PM';
    const resolvedPoint = selectedPoint || coach.points?.[0];
    const pickupCoordinates = resolvedPoint?.coordinates || coach.coordinates;
    const matchInfo = {
      requestId: req.id,
      driverId: drv.driverId,
      slotId: chosenSlot?.slotId,
      date: slotDate,
      timeSlot: slotTime,
      selectedPoint: resolvedPoint,
      pickupCoordinates,
    };

    setBookingConfirmationTarget({
      instructor: coach,
      date: slotDate,
      timeSlot: slotTime,
      selectedPoint: resolvedPoint,
      centerRequestMatch: matchInfo,
    });
  };

  const resolveChosenKickoffSlot = (coach: Instructor) => {
    const coachShifts = getDriverAvailableShiftsForDay(coach, selectedDateOption || undefined);
    const chosenShiftId: ShiftId =
      selectedShift !== 'all' ? selectedShift : coachShifts[0] || 'morning';
    const dateLabel = selectedDateOption
      ? isRtl
        ? selectedDateOption.displayLabelAr
        : selectedDateOption.displayLabelEn
      : upcomingDates[1]?.displayLabelEn || 'Tomorrow';
    const timeLabel = SHIFT_MAP[chosenShiftId].defaultSlots[0];
    return { date: dateLabel, time: timeLabel, shiftId: chosenShiftId };
  };


  const handleBookWithCoach = (coach: Instructor) => {
    setJourneyTarget({
      instructor: coach,
      step: 'coach',
    });
  };


  const completedSessionsCount = packagePass
    ? packagePass.sessions.filter((s) => s.status === 'completed').length
    : 0;
  const totalSessionsCount = packagePass ? packagePass.totalSessions : 10;
  const remainingSessionsCount = Math.max(0, totalSessionsCount - completedSessionsCount);
  const passCompletionPct =
    totalSessionsCount > 0 ? Math.round((completedSessionsCount / totalSessionsCount) * 100) : 0;
  const needsNextSlotBooking = Boolean(
    packagePass && !hasUpcomingLesson && remainingSessionsCount > 0
  );
  const isCourseCompleted = Boolean(
    packagePass && !hasUpcomingLesson && remainingSessionsCount === 0 && completedSessionsCount > 0
  );
  const hasNoDriversInArea = rankedMatches.length === 0 && activeVerifiedInstructors.length === 0;

  // Readiness KPIs for Home ring
  const totalHours = Math.max(1, studentProfile.totalRequiredHours || 20);
  const completedHours = Math.max(0, studentProfile.completedHours || 0);
  const hoursPercent = Math.min(100, Math.round((completedHours / totalHours) * 100));
  const masteredSkillsCount = skills.filter((s) => s.mastered).length;
  const totalSkillsCount = Math.max(1, skills.length);
  const skillsPercent = Math.round((masteredSkillsCount / totalSkillsCount) * 100);
  const readinessPct = Math.min(100, Math.round(hoursPercent * 0.55 + skillsPercent * 0.45));
  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (readinessPct / 100) * ringCircumference;

  const bookedInstructorIds = useMemo(() => {
    const ids = new Set<string>();
    if (packagePass?.instructorId) ids.add(packagePass.instructorId);
    if (activeSession && activeSession.status !== 'cancelled' && activeSession.instructorId) {
      ids.add(activeSession.instructorId);
    }
    (centerRequests || []).forEach((r) => {
      if ((r.status === 'confirmed' || r.status === 'completed') && r.selectedDriverId) {
        ids.add(r.selectedDriverId);
      }
    });
    return ids;
  }, [packagePass?.instructorId, activeSession, centerRequests]);

  const handleShareStudentLiveLocation = async (sessionId: string) => {
    setSharingLiveLocation(true);
    setLiveLocationError(null);
    try {
      const coords = await getNativeLocation();
      if (!coords) {
        const msg = isRtl
          ? 'تعذر الوصول إلى موقعك الحالي عبر نظام تحديد المواقع. يرجى تفعيل أذونات الموقع من المتصفح.'
          : 'Could not access your live GPS location. Please enable location permissions.';
        setLiveLocationError(msg);
        setShowBookingSuccessToast(msg);
        return;
      }
      const res = await ApiService.shareSessionLiveLocation(sessionId, {
        lat: coords.lat,
        lng: coords.lng,
      });
      if (!res.success) {
        const msg =
          (isRtl ? res.errorAr : res.error) ||
          (isRtl ? 'تعذر مشاركة الموقع المباشر.' : 'Failed to share live location.');
        setLiveLocationError(msg);
        return;
      }
      if (activeSession && activeSession.id === sessionId) {
        setActiveSession({
          ...activeSession,
          studentLat: coords.lat,
          studentLng: coords.lng,
          studentLocationUpdatedAt: res.updatedAt || new Date().toISOString(),
          liveLocationSharing: true,
        });
      }
      await refreshAllDataFromDb();
      setShowBookingSuccessToast(
        isRtl
          ? `تمت مشاركة موقعك المباشر (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}) مع المدرب والمركز!`
          : `Live GPS location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}) shared with your coach & center!`
      );
    } finally {
      setSharingLiveLocation(false);
    }
  };

  const handleBookNextSubmit = async (override?: {
    date: string;
    isoDate?: string;
    time: string;
  }) => {
    setBookingSlotError(null);
    setSubmittingNextSlot(true);
    try {
      const targetDate = override?.date || selectedBookingDay;
      const targetTime = override?.time || selectedBookingTime;
      const res = await bookNextSessionSlot({
        date: targetDate,
        isoDate: override?.isoDate,
        time: targetTime,
        targetFocus: 'Highway speed regulation & heavy microbus traffic',
        targetFocusAr: 'تثبيت السرعة على المحاور والتعامل مع زحام الميكروباصات',
      });
      if (!res.success) {
        setBookingSlotError(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'تعذر حجز هذا الموعد.' : 'Could not schedule this slot.')
        );
        return;
      }
      setShowBookingSlotDrawer(false);
    } finally {
      setSubmittingNextSlot(false);
    }
  };

  const handleRescheduleSubmit = async (override?: {
    date: string;
    isoDate?: string;
    time: string;
  }) => {
    setBookingSlotError(null);
    setSubmittingNextSlot(true);
    try {
      const targetDate = override?.date || selectedBookingDay;
      const targetTime = override?.time || selectedBookingTime;
      const targetSessId = activeSession?.id || '';
      const reschedResult = await requestRescheduleSession(targetSessId, targetDate, targetTime, {
        sessionNumber: rescheduleTargetPassSession?.sessionNumber || rescheduleSessionNumber,
        currentDate: rescheduleTargetPassSession?.scheduledDate || activeSession?.date,
        currentTime: rescheduleTargetPassSession?.scheduledTime || activeSession?.timeSlot,
        status: rescheduleTargetPassSession?.status || activeSession?.status,
        isoDate: override?.isoDate,
      });
      if (!reschedResult.success) {
        setBookingSlotError(
          (isRtl ? reschedResult.errorAr : reschedResult.error) ||
            (isRtl ? 'يُغلق تعديل الموعد قبل الحصة بأقل من ٦ ساعات.' : 'Rescheduling closes 6 hours before lesson start.')
        );
        return;
      }
      setShowBookingSlotDrawer(false);
      setSlotDrawerMode('next');
      setRescheduleTargetPassSession(null);
      setLessonScenarioTarget(null);
      await refreshAllDataFromDb();
      setShowBookingSuccessToast(
        isRtl
          ? `تم إرسال طلب تعديل الموعد إلى (${targetDate} - ${targetTime}) للمدرب بنجاح!`
          : `Reschedule request for ${targetDate} (${targetTime}) sent to your coach!`
      );
    } catch (err: any) {
      setBookingSlotError(
        (isRtl ? err?.errorAr : err?.error) ||
          (isRtl ? 'تعذر إرسال طلب التعديل.' : 'Could not submit reschedule request.')
      );
    } finally {
      setSubmittingNextSlot(false);
    }
  };

  const studentNotifications = partnerNotifications.filter((n) => n.recipientRole === 'student');
  const unreadStudentNotifications = studentNotifications.filter((n) => !n.isRead);
  const latestUnreadPickupAlert = unreadStudentNotifications.find((n) =>
    ['request_accepted', 'drivers_proposed', 'booking_confirmed', 'payment_verified', 'chat_message'].includes(
      n.eventType
    )
  );

  // Filtered lessons list for Lessons tab

  const liveBannersBlock = (
    <div className="space-y-3">
      {latestUnreadPickupAlert && (
        <div
          data-testid="student-pickup-alert-banner"
          className="p-3.5 rounded-2xl bg-[#E6F5EC] border border-[#0B7A4B]/35 text-[#0A1230] flex items-start justify-between gap-3 shadow-xs dm-animate-in"
        >
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0B7A4B] text-white flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#0B7A4B] block">
                {latestUnreadPickupAlert.eventType === 'chat_message'
                  ? isRtl
                    ? 'رسالة جديدة في المحادثة'
                    : 'New Chat Message'
                  : isRtl
                  ? 'تنبيه فوري — تحديث مباشر'
                  : 'Live Request Update'}
              </span>
              <h4 className="font-extrabold text-xs sm:text-sm text-[#0A1230]">
                {isRtl ? latestUnreadPickupAlert.titleAr : latestUnreadPickupAlert.titleEn}
              </h4>
              <p className="text-xs text-[#3D4466] mt-0.5 leading-snug">
                {isRtl ? latestUnreadPickupAlert.messageAr : latestUnreadPickupAlert.messageEn}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {latestUnreadPickupAlert.eventType === 'chat_message' && (
              <button
                type="button"
                onClick={() => {
                  markNotificationRead(latestUnreadPickupAlert.id);
                  const targetReq = centerRequests.find(
                    (r) =>
                      r.id === latestUnreadPickupAlert.requestId ||
                      r.id === latestUnreadPickupAlert.bookingId ||
                      r.assignedSessionId === latestUnreadPickupAlert.bookingId
                  );
                  openChatWithTarget({
                    bookingId:
                      latestUnreadPickupAlert.bookingId ||
                      latestUnreadPickupAlert.requestId ||
                      activeSession?.id ||
                      '',
                    partnerName:
                      activeSession?.instructorName ||
                      packagePass?.instructorName ||
                      (isRtl ? 'منسق التدريب' : 'Booking Coordinator'),
                    partnerAvatar: activeSession?.instructorAvatar || packagePass?.instructorAvatar,
                    pickupLocation:
                      (activeSession
                        ? isRtl
                          ? activeSession.pickupLocationAr || activeSession.pickupLocation
                          : activeSession.pickupLocation
                        : targetReq
                        ? isRtl
                          ? targetReq.locationAreaAr || targetReq.locationArea
                          : targetReq.locationArea
                        : '') ||
                      (isRtl
                        ? studentProfile.areaAr || studentProfile.area || 'القاهرة الجديدة'
                        : studentProfile.area || studentProfile.areaAr || 'New Cairo'),
                    recipientRole: targetReq?.selectedDriverId
                      ? 'center_driver'
                      : targetReq
                      ? 'center_manager'
                      : 'instructor',
                    requestId: targetReq?.id,
                    driverId: targetReq?.selectedDriverId || activeSession?.instructorId,
                    centerId: targetReq?.centerId,
                  });
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white text-[11px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isRtl ? 'فتح المحادثة' : 'Open Chat'}</span>
              </button>
            )}
            {(latestUnreadPickupAlert.eventType === 'request_accepted' ||
              latestUnreadPickupAlert.eventType === 'drivers_proposed') && (
              <button
                type="button"
                data-testid="notification-view-request-btn"
                onClick={() => {
                  markNotificationRead(latestUnreadPickupAlert.id);
                  setCenterRequestModalMode('status');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white text-[11px] font-bold shrink-0 cursor-pointer"
              >
                {isRtl ? 'عرض الطلب' : 'View request'}
              </button>
            )}
            <button
              type="button"
              onClick={() => markNotificationRead(latestUnreadPickupAlert.id)}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#F6F7FA] text-[#0B7A4B] border border-[#0B7A4B]/30 text-[11px] font-bold shrink-0 cursor-pointer"
            >
              {isRtl ? 'تم الاطلاع ✓' : 'Got it ✓'}
            </button>
          </div>
        </div>
      )}

      
    </div>
  );

  const supportBannerBlock = SUPPORT_PHONE ? (
    <a href={`tel:${SUPPORT_PHONE}`} className="bg-white border border-[#E4E7EF] rounded-2xl p-3.5 flex items-center gap-2.5 text-xs font-bold text-[#0A1230]">
      <span className="w-9 h-9 rounded-xl bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0"><Phone className="w-4 h-4" /></span>
      {isRtl ? 'اتصل بالدعم' : 'Call support'} <span dir="ltr" className="tabular-nums">{SUPPORT_PHONE}</span>
    </a>
  ) : null;

  // Shared Package Pass / Active Session Block (Matched to Drevo-Prototype scr.lessons UI/UX)
  const renderActivePassOrSessionHud = () => {
    const parseDateBadge = (dateStr?: string, fallbackNum?: number) => {
      if (dateStr) {
        const isoMatch = dateStr.match(/\d{4}-\d{2}-\d{2}/);
        if (isoMatch) {
          const dt = new Date(isoMatch[0] + 'T12:00:00');
          if (!Number.isNaN(dt.getTime())) {
            return {
              dow: dt.toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', { weekday: 'short' }),
              num: String(dt.getDate()),
            };
          }
        }
        const dayNumMatch = dateStr.match(/\b(\d{1,2})\b/);
        const word = dateStr.split(',')[0]?.split(' ')[0]?.slice(0, 3) || (isRtl ? 'حصة' : 'Day');
        if (dayNumMatch) {
          return { dow: word, num: dayNumMatch[1] };
        }
      }
      return {
        dow: isRtl ? 'حصة' : 'Lesson',
        num: String(fallbackNum || 1),
      };
    };

    const getStatusBadgeMeta = (status: string) => {
      if (status === 'completed') {
        return {
          label: isRtl ? 'مكتملة' : 'Completed',
          bg: 'bg-[#E6F5EC]',
          fg: 'text-[#0B7A4B]',
          dbg: 'bg-[#E6F5EC]',
          dfg: 'text-[#0B7A4B]',
        };
      }
      if (status === 'cancelled') {
        return {
          label: isRtl ? 'ملغاة' : 'Cancelled',
          bg: 'bg-[#FDECEA]',
          fg: 'text-[#B42318]',
          dbg: 'bg-[#FDECEA]',
          dfg: 'text-[#B42318]',
        };
      }
      if (status === 'requested' || status === 'reschedule_requested') {
        return {
          label: isRtl ? 'بانتظار المدرب' : 'Awaiting coach',
          bg: 'bg-[#FFF4DC]',
          fg: 'text-[#8A5A00]',
          dbg: 'bg-[#EBF0FF]',
          dfg: 'text-[#0044FC]',
        };
      }
      return {
        label: isRtl ? 'مؤكدة' : 'Confirmed',
        bg: 'bg-[#E6F5EC]',
        fg: 'text-[#0B7A4B]',
        dbg: 'bg-[#0044FC]',
        dfg: 'text-white',
      };
    };

    if (packagePass) {
      const coachDisplay = isRtl ? packagePass.instructorNameAr : packagePass.instructorName;
      const doneHrs = completedSessionsCount * 2;
      const totalHrs = totalSessionsCount * 2;
      const scheduledUpcomingSessions = packagePass.sessions.filter((s) =>
        ['confirmed', 'upcoming', 'requested', 'scheduled', 'reschedule_requested'].includes(
          s.status
        )
      );
      const pastOrDoneSessions = packagePass.sessions.filter(
        (s) => s.status === 'completed' || s.status === 'cancelled'
      );

      // Build display rows matching Drevo-Prototype ls.items
      const lessonRows: Array<{
        key: string;
        sessionNumber: number;
        title: string;
        subtitle: string;
        dateStr?: string;
        status: string;
        passSession: StudentPackageSessionCredit | null;
      }> = [];

      if (lessonsFilter === 'upcoming') {
        if (scheduledUpcomingSessions.length > 0) {
          scheduledUpcomingSessions.forEach((s) => {
            const useActive =
              activeSession &&
              activeSession.status !== 'cancelled' &&
              activeSession.status !== 'completed' &&
              (activeSession.sessionNumber === s.sessionNumber ||
                (!activeSession.sessionNumber && s.sessionNumber === 1));
            const effectiveStatus = useActive ? activeSession.status : s.status;
            const effectiveDate = useActive
              ? activeSession.date
              : s.scheduledDate || (isRtl ? 'غداً' : 'Tomorrow');
            const effectiveTime = useActive
              ? activeSession.timeSlot || activeSession.time
              : s.scheduledTime || '10:00 AM - 12:00 PM';
            lessonRows.push({
              key: `up-${s.sessionNumber}`,
              sessionNumber: s.sessionNumber,
              title:
                (isRtl ? s.targetFocusAr || s.targetFocus : s.targetFocus) ||
                (isRtl ? `الحصة العملية ${s.sessionNumber}` : `Practical Lesson ${s.sessionNumber}`),
              subtitle: isRtl
                ? `الحصة ${s.sessionNumber} · ${effectiveDate} · ${effectiveTime}`
                : `Lesson ${s.sessionNumber} · ${effectiveDate} · ${effectiveTime}`,
              dateStr: effectiveDate,
              status: effectiveStatus,
              passSession: s,
            });
          });
        } else if (isActiveSessionUpcoming && activeSession) {
          lessonRows.push({
            key: `active-${activeSession.id}`,
            sessionNumber: activeSession.sessionNumber || 1,
            title:
              (isRtl ? activeSession.targetSkillsAr?.[0] : activeSession.targetSkills?.[0]) ||
              (isRtl ? 'حصة عملية معتمدة' : 'Practical Driving Lesson'),
            subtitle: isRtl
              ? `الحصة ${activeSession.sessionNumber || 1} · ${activeSession.date} · ${activeSession.timeSlot || activeSession.time}`
              : `Lesson ${activeSession.sessionNumber || 1} · ${activeSession.date} · ${activeSession.timeSlot || activeSession.time}`,
            dateStr: activeSession.date,
            status: activeSession.status,
            passSession: null,
          });
        }
      } else {
        pastOrDoneSessions.forEach((s) => {
          lessonRows.push({
            key: `done-${s.sessionNumber}`,
            sessionNumber: s.sessionNumber,
            title:
              (isRtl ? s.targetFocusAr || s.targetFocus : s.targetFocus) ||
              (isRtl ? `الحصة العملية ${s.sessionNumber}` : `Practical Lesson ${s.sessionNumber}`),
            subtitle: isRtl
              ? `الحصة ${s.sessionNumber} · ${s.scheduledDate || ''} ${s.scheduledTime ? `· ${s.scheduledTime}` : ''}`
              : `Lesson ${s.sessionNumber}${s.scheduledDate ? ` · ${s.scheduledDate}` : ''}${s.scheduledTime ? ` · ${s.scheduledTime}` : ''}`,
            dateStr: s.scheduledDate,
            status: s.status,
            passSession: s,
          });
        });
      }

      return (
        <div data-testid="active-pass-hud" className="space-y-3.5">
          {/* Prototype Pass Summary Card (ps) */}
          <section className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center gap-3.5">
              <Avatar
                src={packagePass.instructorAvatar}
                name={coachDisplay}
                size="lg"
                verified
              />
              <div className="flex-1 min-w-0">
                <h3 className="text-[17px] leading-[22px] font-bold text-[#0A1230] truncate">
                  {coachDisplay}
                </h3>
                <p className="text-[13px] leading-[18px] font-medium text-[#5F6582] truncate mt-0.5">
                  {isRtl ? packagePass.packageTitleAr : packagePass.packageTitle}
                </p>
              </div>
              <button
                type="button"
                aria-label={isRtl ? 'محادثة المدرب' : 'Chat with coach'}
                onClick={() => setShowChatModal(true)}
                className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press shrink-0"
              >
                <MessageCircle className="w-[22px] h-[22px]" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[13px] tabular-nums">
                <span className="font-bold text-[#0A1230]">
                  {isRtl
                    ? `${doneHrs} من ${totalHrs} ساعة مكتملة`
                    : `${doneHrs} of ${totalHrs} hours done`}
                </span>
                <span className="font-medium text-[#5F6582]">
                  {isRtl
                    ? `متبقي ${remainingSessionsCount} حصص`
                    : `${remainingSessionsCount} lessons left`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EBF0FF] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0044FC] transition-all duration-300"
                  style={{ width: `${Math.max(passCompletionPct, doneHrs > 0 ? 10 : 4)}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-0.5 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  setSelectedCalendarSessionNum(undefined);
                  setShowCalendarModal(true);
                }}
                className="font-bold text-[#0044FC] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{isRtl ? 'كل الجدول' : 'Full schedule'}</span>
              </button>
            </div>

            {/* Book Next Slot CTA matching Prototype ps.canBook */}
            {needsNextSlotBooking && (
              <button
                type="button"
                data-testid="lessons-book-next-slot-btn"
                onClick={() => setShowBookingSlotDrawer(true)}
                className="w-full h-[52px] rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
              >
                <Calendar className="w-[18px] h-[18px]" />
                <span>{isRtl ? 'احجز موعد الحصة التالية' : 'Book next slot'}</span>
              </button>
            )}
          </section>

          {/* Segmented Toggle: Upcoming | Completed */}
          <div className="flex p-1 rounded-[16px] bg-[#E9ECF3] gap-1">
            <button
              type="button"
              aria-pressed={lessonsFilter === 'upcoming'}
              onClick={() => setLessonsFilter('upcoming')}
              className={`flex-1 h-11 rounded-[12px] text-[14px] font-bold border transition-all cursor-pointer ${
                lessonsFilter === 'upcoming'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              {isRtl ? 'القادمة' : 'Upcoming'}
            </button>
            <button
              type="button"
              aria-pressed={lessonsFilter === 'completed'}
              onClick={() => setLessonsFilter('completed')}
              className={`flex-1 h-11 rounded-[12px] text-[14px] font-bold border transition-all cursor-pointer ${
                lessonsFilter === 'completed'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              {isRtl ? 'السابقة' : 'Completed'}
            </button>
          </div>

          {/* Booked Lesson Cards matching Prototype ls.items + explicit View lesson & Chat */}
          {lessonRows.length > 0 ? (
            <div className="space-y-2.5">
              {lessonRows.map((row) => {
                const badge = getStatusBadgeMeta(row.status);
                const dBadge = parseDateBadge(row.dateStr, row.sessionNumber);
                return (
                  <div
                    key={row.key}
                    data-testid={`lesson-card-${row.sessionNumber}`}
                    className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3 shadow-xs"
                  >
                    <div
                      onClick={() =>
                        setLessonScenarioTarget({
                          initialStep: 'detail',
                          passSession: row.passSession,
                        })
                      }
                      className="flex items-center gap-3.5 cursor-pointer"
                    >
                      <span
                        className={`w-[56px] h-[60px] rounded-[16px] flex flex-col items-center justify-center shrink-0 tabular-nums ${badge.dbg} ${badge.dfg}`}
                      >
                        <span className="text-[11px] font-bold leading-tight">{dBadge.dow}</span>
                        <span className="text-[20px] leading-[24px] font-extrabold">{dBadge.num}</span>
                      </span>

                      <div className="flex-1 min-w-0 space-y-0.5">
                        <h4 className="text-[15px] leading-[21px] font-bold text-[#0A1230] truncate">
                          {row.title}
                        </h4>
                        <p className="text-[13px] leading-[18px] font-medium text-[#5F6582] truncate">
                          {row.subtitle}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 ${badge.bg} ${badge.fg}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {/* Explicit View lesson + Chat actions matching Prototype UI/UX */}
                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        data-testid={`lesson-card-view-btn-${row.sessionNumber}`}
                        onClick={() =>
                          setLessonScenarioTarget({
                            initialStep: 'detail',
                            passSession: row.passSession,
                          })
                        }
                        className="flex-1 h-[46px] px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                      >
                        <span>{isRtl ? 'عرض الحصة' : 'View lesson'}</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`lesson-card-chat-btn-${row.sessionNumber}`}
                        aria-label={isRtl ? 'محادثة المدرب' : 'Chat with coach'}
                        onClick={() => setShowChatModal(true)}
                        className="h-[46px] px-4 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] font-bold text-[14px] flex items-center justify-center gap-1.5 cursor-pointer yd-press shrink-0"
                      >
                        <MessageCircle className="w-[18px] h-[18px]" />
                        <span>{isRtl ? 'محادثة' : 'Chat'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-6 text-center space-y-3">
              <p className="text-[15px] font-medium text-[#3D4466]">
                {lessonsFilter === 'upcoming'
                  ? needsNextSlotBooking
                    ? isRtl
                      ? 'لا توجد حصص قادمة حالياً. احجز موعد حصتك التالية من الأعلى.'
                      : 'No upcoming lessons. Book your next slot above.'
                    : isRtl
                    ? 'أتممت جميع حصص الباقة!'
                    : 'All sessions in this pass are complete!'
                  : isRtl
                  ? 'ستظهر الحصص المكتملة والملغاة هنا.'
                  : 'Completed lessons will show here.'}
              </p>
              {lessonsFilter === 'upcoming' && needsNextSlotBooking && (
                <button
                  type="button"
                  onClick={() => setShowBookingSlotDrawer(true)}
                  className="h-11 px-5 rounded-[14px] bg-[#0044FC] text-white font-bold text-[14px] cursor-pointer yd-press"
                >
                  {isRtl ? 'اختر موعد الحصة التالية' : 'Book next slot'}
                </button>
              )}
            </div>
          )}

          {/* Compact Utility Row keeping all advanced features accessible */}
          <div className="pt-1 flex items-center justify-between gap-2 flex-wrap text-[12px] px-1">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowMultiBooking(true)}
                className="font-bold text-[#0044FC] hover:underline cursor-pointer"
              >
                {isRtl ? 'جدولة متعددة' : 'Bulk schedule'}
              </button>
              <span className="text-[#C9CEDB]">·</span>
              <button
                type="button"
                onClick={() => setShowProgressModal(true)}
                className="font-bold text-[#0A1230] hover:underline cursor-pointer"
              >
                {isRtl ? 'التقدم والمهارات' : 'Progress'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (isActiveSessionUpcoming && activeSession) {
      const dBadge = parseDateBadge(activeSession.date, activeSession.sessionNumber || 1);
      const badge = getStatusBadgeMeta(activeSession.status);
      return (
        <div data-testid="active-session-locked-hud" className="space-y-3">
          <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 space-y-3 shadow-xs">
            <div className="flex items-center gap-3.5">
              <span
                className={`w-[56px] h-[60px] rounded-[16px] flex flex-col items-center justify-center shrink-0 tabular-nums ${badge.dbg} ${badge.dfg}`}
              >
                <span className="text-[11px] font-bold leading-tight">{dBadge.dow}</span>
                <span className="text-[20px] leading-[24px] font-extrabold">{dBadge.num}</span>
              </span>
              <div className="flex-1 min-w-0">
                <h4 className="text-[16px] font-bold text-[#0A1230] truncate">
                  {isRtl
                    ? activeSession.instructorNameAr || activeSession.instructorName
                    : activeSession.instructorName}
                </h4>
                <p className="text-[13px] text-[#5F6582] truncate">
                  {activeSession.date} · {activeSession.timeSlot || activeSession.time}
                </p>
              </div>
              <span
                className={`inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-bold whitespace-nowrap ${badge.bg} ${badge.fg}`}
              >
                {badge.label}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setLessonScenarioTarget({ initialStep: 'detail', passSession: null })
                }
                className="flex-1 h-[48px] px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[15px] flex items-center justify-center cursor-pointer yd-press"
              >
                {isRtl ? 'عرض الحصة' : 'View lesson'}
              </button>
              <button
                type="button"
                onClick={() => setShowChatModal(true)}
                className="h-[48px] px-4 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] font-bold text-[14px] flex items-center justify-center gap-1.5 cursor-pointer yd-press shrink-0"
              >
                <MessageCircle className="w-[18px] h-[18px]" />
                <span>{isRtl ? 'محادثة' : 'Chat'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  // Coaches Discovery Block (Used in Coaches Tab)
  const renderCoachesDiscoveryContent = () => {
    return (
      <div
        data-testid="instructors-discovery-section"
        className="space-y-3.5"
      >
        {hasSelectedInstructor && (
          <div className="p-3.5 rounded-[18px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <span className="font-extrabold text-[#0044FC] block">
                {isRtl ? 'لديك حجز نشط مع مدربك' : 'Active Booking with Your Coach'}
              </span>
              <p className="text-[11px] text-[#3D4466]">
                {isRtl
                  ? 'مدربك الحالي مميز بـ (مدربك). يمكنك تصفح باقي المدربين والاطلاع على ملفاتهم.'
                  : 'You can still browse other coaches and view their profiles.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('lessons')}
              className="px-3.5 py-1.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs shrink-0 cursor-pointer yd-press"
            >
              {isRtl ? 'عرض حصصي' : 'Go to Lessons'}
            </button>
          </div>
        )}

        {/* Active Broadcast Requests & Proposed Coaches */}
        {activeCustomTimeRequests.length > 0 && (
          <div className="space-y-3">
            {activeCustomTimeRequests.map((req) => (
              <div
                key={req.id}
                data-testid={`custom-time-request-${req.id}`}
                className="p-4 rounded-3xl bg-white border border-[#0044FC]/30 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="font-extrabold text-[#0A1230] block">
                      {isRtl ? 'طلب تنسيق موعد ومنطقة:' : 'Priority Slot & Area Request:'}{' '}
                      <span className="text-[#0044FC]">
                        {req.preferredDate} · {req.preferredTime}
                      </span>
                    </span>
                    <span className="text-[11px] text-[#5F6582] tabular-nums">
                      {(() => {
                        const reqPkg = activePackagesList.find((p) => p.id === req.packageId) || lowestPackage;
                        const isStillPending = ['pending', 'accepted', 'awaiting_driver_selection'].includes(req.status);
                        const headerAmount = isStillPending ? reqPkg?.priceEgp || req.amountEgp : req.amountEgp;
                        return (
                          <>
                            {isRtl ? req.locationAreaAr || req.locationArea : req.locationArea} ·{' '}
                            {isRtl ? req.packageTitleAr : req.packageTitle} ·{' '}
                            <span className="font-bold text-[#0A1230]">
                              {headerAmount.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                            </span>
                            {isStillPending && pricingDisplayMode === 'center_value' && (
                              <span className="text-[#5F6582]"> ({isRtl ? 'سعر مرجعي' : 'est.'})</span>
                            )}
                          </>
                        );
                      })()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <span
                      className={`text-[11px] font-bold ${
                        req.status === 'driver_proposed'
                          ? 'text-[#0B7A4B]'
                          : req.status === 'rejected'
                          ? 'text-[#B42318]'
                          : 'text-[#B26A00]'
                      }`}
                    >
                      {req.status === 'driver_proposed'
                        ? isRtl
                          ? 'تم ترشيح مدرب ✓'
                          : 'Coach Matched ✓'
                        : req.status === 'rejected'
                        ? isRtl
                          ? 'غير متاح'
                          : 'Unavailable'
                        : isRtl
                        ? 'بانتظار موافقة'
                        : 'Matching Live'}
                    </span>
                    <button
                      type="button"
                      data-testid={`chat-coordinator-btn-${req.id}`}
                      onClick={() =>
                        openChatWithTarget({
                          bookingId: req.id,
                          partnerName: isRtl ? 'منسق التدريب' : 'Booking Coordinator',
                          pickupLocation: isRtl ? req.locationAreaAr || req.locationArea : req.locationArea,
                          recipientRole: 'center_manager',
                          requestId: req.id,
                          centerId: req.centerId,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>{isRtl ? 'المحادثة' : 'Chat'}</span>
                    </button>
                    {['pending', 'accepted', 'awaiting_driver_selection'].includes(req.status) && (
                      <>
                        <button
                          type="button"
                          data-testid={`track-request-status-btn-${req.id}`}
                          onClick={async () => {
                            const statusRes = await trackBookingRequestStatus({ requestId: req.id });
                            await refreshCenterEcosystem();
                            if (statusRes.success) {
                              setShowBookingSuccessToast(
                                statusRes.isDriverProposed
                                  ? isRtl
                                    ? 'تم ترشيح مدرب متاح لطلبك الآن!'
                                    : 'Coach availability matched for your request!'
                                  : statusRes.isAcceptedByPartner
                                  ? isRtl
                                    ? 'تم استلام الطلب وجاري تحديد المدرب والمواعيد.'
                                    : 'Request accepted; coach slots are being assigned.'
                                  : isRtl
                                  ? 'الطلب نشط وبانتظار موافقة أول مركز أو مدرب في منطقتك.'
                                  : 'Request active and awaiting first partner approval in your area.'
                              );
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-[#F6F7FA] hover:bg-[#E4E7EF] text-[#3D4466] border border-[#E4E7EF] font-bold text-[11px] cursor-pointer"
                        >
                          {isRtl ? 'تحديث' : 'Status'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelCustomTimeRequest(req.id)}
                          className="text-[11px] text-[#5F6582] hover:text-[#B42318] underline cursor-pointer"
                        >
                          {isRtl ? 'إلغاء' : 'Cancel'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {['pending', 'accepted', 'awaiting_driver_selection'].includes(req.status) && (
                  <p className="text-[11px] text-[#3D4466] bg-[#F6F7FA] p-2.5 rounded-xl border border-[#E4E7EF] leading-relaxed">
                    {isRtl
                      ? req.providerType === 'independent'
                        ? 'تم إرسال طلبك إلى المدربين المستقلين في منطقتك — أول مدرب يقبل سيظهر هنا فوراً.'
                        : req.broadcastTotalTargets && req.broadcastTotalTargets > 1
                        ? `تم إرسال طلبك إلى ${req.broadcastTotalTargets} جهات معتمدة في منطقتك — سيظهر المدربون المتاحون فور القبول.`
                        : 'طلبك قيد المراجعة لدى الجهات المعتمدة في منطقتك.'
                      : req.providerType === 'independent'
                      ? 'Broadcasted strictly to verified independent coaches in your area.'
                      : req.broadcastTotalTargets && req.broadcastTotalTargets > 1
                      ? `Sent strictly to ${req.broadcastTotalTargets} verified partners in your area.`
                      : 'Pending review in your area.'}
                  </p>
                )}

                {req.status === 'driver_proposed' && req.proposedDrivers && req.proposedDrivers.length > 0 && (
                  <div className="space-y-3">
                    {req.proposedDrivers.map((drv) => {
                      const coach = buildCoachFromProposedDriver(drv, req);
                      if (!doesInstructorMatchGenderPolicy(coach, studentProfile.gender, 'all')) {
                        return null;
                      }
                      const displayPkg =
                        selectedPackage || activePackagesList.find((p) => p.id === req.packageId) || lowestPackage;
                      const openSlots = (drv.confirmedSlots || []).filter((s) => s.confirmedAvailable);
                      return (
                        <div
                          key={drv.driverId}
                          data-testid={`proposed-coach-card-${drv.driverId}`}
                          className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] hover:border-[#0044FC] transition-all space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                onClick={() => setSelectedMediaCoach(coach)}
                                className="relative shrink-0 group cursor-pointer focus:outline-none"
                              >
                                <Avatar src={coach.avatar} name={coach.name} size="lg" verified />
                                <span className="absolute inset-0 rounded-2xl bg-[#0A1230]/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <Play className="w-4 h-4 fill-white" />
                                </span>
                              </button>

                              <div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedMediaCoach(coach)}
                                    className="font-extrabold text-sm text-[#0A1230] hover:text-[#0044FC] transition-colors text-start cursor-pointer"
                                  >
                                    {isRtl ? coach.nameAr : coach.name}
                                  </button>
                                  <span className="text-[11px] font-bold text-[#0044FC]">
                                    · {isRtl ? 'معتمد' : 'Verified'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 text-xs text-[#5F6582] mt-0.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedReviewsCoach(coach);
                                      setShowReviewsModal(true);
                                    }}
                                    className="flex items-center gap-1 font-bold text-[#0A1230] hover:underline cursor-pointer tabular-nums"
                                  >
                                    <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#FFB547]" />
                                    <span>{coach.rating ? coach.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                                    <span className="text-[#5F6582] font-normal text-[11px]">
                                      ({coach.reviewsCount})
                                    </span>
                                  </button>
                                  <span>·</span>
                                  <span className="text-[#3D4466] font-medium text-[11px] truncate max-w-[130px]">
                                    {coach.vehicleModel}
                                  </span>
                                  <span>·</span>
                                  <span className="text-[11px] font-medium text-[#5F6582]">
                                    {coach.transmission === 'both'
                                      ? isRtl
                                        ? 'أوتوماتيك ومانيوال'
                                        : 'Auto/Manual'
                                      : coach.transmission === 'automatic'
                                      ? isRtl
                                        ? 'أوتوماتيك'
                                        : 'Auto'
                                      : isRtl
                                      ? 'مانيوال'
                                      : 'Manual'}
                                  </span>
                                </div>

                                <p className="text-[11px] text-[#5F6582] flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <MapPin className="w-3 h-3 text-[#0044FC] shrink-0" />
                                  <span className="truncate max-w-[180px]">
                                    {(() => {
                                      const loc = resolveAreaBilingualLabels(
                                        coach.locationArea || coach.locationAreaAr
                                      );
                                      return isRtl ? loc.ar : loc.en;
                                    })()}
                                  </span>
                                  {(() => {
                                    const dKm = distanceFromStudent(
                                      coach.coordinates ||
                                        (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                                          ? { lat: coach.lat, lng: coach.lng }
                                          : null)
                                    );
                                    return dKm !== null ? (
                                      <span className="font-bold text-[#0044FC] font-mono tabular-nums">
                                        · {dKm} {isRtl ? 'كم' : 'km'}
                                      </span>
                                    ) : null;
                                  })()}
                                </p>
                              </div>
                            </div>

                            <div className="text-end shrink-0">
                              {(() => {
                                const resolvedEgp = resolveCustomerDisplayPrice({
                                  pkg: displayPkg,
                                  coach,
                                  requestAmountEgp: req.amountEgp,
                                  mode: pricingDisplayMode,
                                });
                                const benchmarkEgp = displayPkg.priceEgp;
                                const diffEgp = resolvedEgp - benchmarkEgp;
                                const showCenterDelta =
                                  req.providerType !== 'independent' &&
                                  pricingDisplayMode === 'center_value' &&
                                  diffEgp !== 0;

                                return (
                                  <>
                                    {showCenterDelta && (
                                      <span className="text-[10px] text-[#5F6582] line-through font-mono tabular-nums block">
                                        {benchmarkEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                                      </span>
                                    )}
                                    <span className="text-sm font-mono tabular-nums font-black text-[#0A1230] block">
                                      {resolvedEgp.toLocaleString()}{' '}
                                      <span className="text-[10px] font-normal text-[#5F6582]">
                                        {isRtl ? 'ج.م' : 'EGP'}
                                      </span>
                                    </span>
                                    {showCenterDelta ? (
                                      <span
                                        data-testid={`center-price-delta-${drv.driverId}`}
                                        className={`text-[10px] font-bold block mt-0.5 tabular-nums ${
                                          diffEgp < 0 ? 'text-[#0B7A4B]' : 'text-[#B26A00]'
                                        }`}
                                      >
                                        {diffEgp < 0
                                          ? isRtl
                                            ? `سعر المركز (-${Math.abs(diffEgp).toLocaleString()} ج.م)`
                                            : `Centre price, ${Math.abs(diffEgp).toLocaleString()} EGP less`
                                          : isRtl
                                          ? `سعر المركز (+${diffEgp.toLocaleString()} ج.م)`
                                          : `Centre price, ${diffEgp.toLocaleString()} EGP more`}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] text-[#0B7A4B] font-bold block mt-0.5">
                                        {isRtl ? 'متاح الآن' : 'Available'}
                                      </span>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          </div>

                          {openSlots.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[10px] font-bold text-[#5F6582]">
                                {isRtl ? 'الموعد المؤكد:' : 'Confirmed Slot:'}
                              </span>
                              {openSlots.map((slot, sIdx) => {
                                const isPicked =
                                  selectedProposedSlotChoice?.requestId === req.id &&
                                  selectedProposedSlotChoice?.driverId === drv.driverId
                                    ? selectedProposedSlotChoice.slotId === slot.slotId
                                    : sIdx === 0;
                                return (
                                  <button
                                    key={slot.slotId}
                                    type="button"
                                    onClick={() =>
                                      setSelectedProposedSlotChoice({
                                        requestId: req.id,
                                        driverId: drv.driverId,
                                        driverName: drv.driverName,
                                        driverNameAr: drv.driverNameAr,
                                        avatar: drv.avatar,
                                        transmission: drv.transmission,
                                        slotId: slot.slotId,
                                        date: slot.date,
                                        timeSlot: slot.timeSlot,
                                      })
                                    }
                                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                                      isPicked
                                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                                        : 'bg-white text-[#3D4466] border-[#E4E7EF] hover:border-[#0044FC]'
                                    }`}
                                  >
                                    {slot.date} · {slot.timeSlot}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div className="pt-2 border-t border-[#E4E7EF]">
                            <InstructorMediaSlider
                              instructor={coach}
                              isRtl={isRtl}
                              compact={true}
                              onOpenMediaModal={(tab, reel) => {
                                setSelectedMediaCoach(coach);
                                setMediaModalInitialTab(tab || 'reels');
                                setMediaModalInitialReel(reel || null);
                              }}
                            />
                          </div>

                          <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-[#E4E7EF]">
                            <button
                              type="button"
                              data-testid={`proposed-pay-pass-btn-${drv.driverId}`}
                              onClick={() => handleBookProposedDriver(req, drv)}
                              className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-1.5 dm-press cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span className="tabular-nums">
                                {(() => {
                                  const pkgForDisplay = selectedPackage || displayPkg;
                                  const resolvedEgp = resolveCustomerDisplayPrice({
                                    pkg: pkgForDisplay,
                                    coach,
                                    requestAmountEgp: req.amountEgp,
                                    mode: pricingDisplayMode,
                                  });
                                  return selectedPackage
                                    ? isRtl
                                      ? `حجز ${selectedPackage.titleAr} (${resolvedEgp.toLocaleString()} ج.م)`
                                      : `Book ${selectedPackage.title} (${resolvedEgp.toLocaleString()} EGP)`
                                    : isRtl
                                    ? `اختر الباقة واحجز (${resolvedEgp.toLocaleString()} ج.م)`
                                    : `Choose Package & Book (${resolvedEgp.toLocaleString()} EGP)`;
                                })()}
                              </span>
                            </button>

                            <button
                              type="button"
                              data-testid={`proposed-chat-driver-btn-${drv.driverId}`}
                              onClick={() =>
                                openChatWithTarget({
                                  bookingId: req.id,
                                  partnerName: isRtl ? coach.nameAr || coach.name : coach.name,
                                  partnerAvatar: coach.avatar,
                                  pickupLocation: isRtl ? req.locationAreaAr || req.locationArea : req.locationArea,
                                  recipientRole: req.providerType === 'independent' ? 'instructor' : 'center_driver',
                                  recipientId: coach.id,
                                  requestId: req.id,
                                  driverId: coach.id,
                                  centerId: req.centerId,
                                })
                              }
                              className="min-h-[44px] py-2 px-3 rounded-xl bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] font-bold text-xs shrink-0 cursor-pointer flex items-center gap-1"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'محادثة' : 'Chat'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedMediaCoach(coach)}
                              className="min-h-[44px] py-2 px-3 rounded-xl bg-[#0A1230] hover:bg-[#10205A] text-white font-bold text-xs shrink-0 cursor-pointer flex items-center gap-1.5"
                            >
                              <Film className="w-3.5 h-3.5 text-[#9DB7FF]" />
                              <span>{isRtl ? 'الشروحات' : 'Reels'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Matching Drivers Results (always keep all area coaches visible below any proposed-driver card) */}
        {rankedMatches.length === 0 ? (
          <div
            data-testid="student-no-coaches-card"
            className="p-5 rounded-[24px] bg-white border border-[#E4E7EF] space-y-4"
          >
            {/* Prototype fc.none clean centered empty state + Broadcast Request UX */}
            <div className="flex flex-col items-center text-center gap-3 py-3">
              <span className="w-[72px] h-[72px] rounded-[24px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center">
                <Search className="w-8 h-8" />
              </span>
              <div className="space-y-1.5 max-w-xs">
                <h2 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                  {hasActiveFilter || coachesSearchQuery.trim()
                    ? isRtl
                      ? 'لا يوجد مدربون مطابقون'
                      : 'No coaches match'
                    : isRtl
                    ? 'لا يوجد مدربون متاحون حالياً'
                    : 'No coaches available right now'}
                </h2>
                <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                  {isRtl
                    ? `أرسل طلبك الآن وسيصل إشعار للمدربين في ${studentProfile.areaAr || studentProfile.area} — وأول من يقبل سيظهر لك فوراً.`
                    : `Send a request to coaches in ${studentProfile.area} — they get notified immediately and the first to accept appears here.`}
                </p>
              </div>

              <div className="w-full max-w-xs space-y-2 pt-1">
                <button
                  type="button"
                  data-testid="no-coaches-request-btn"
                  onClick={() =>
                    setCenterRequestModalMode(activeCustomTimeRequests.length > 0 ? 'status' : 'form')
                  }
                  className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer yd-press"
                >
                  <Send className="w-[18px] h-[18px]" />
                  <span>
                    {activeCustomTimeRequests.length > 0
                      ? isRtl
                        ? 'متابعة حالة طلبك المباشر'
                        : 'View your active request'
                      : isRtl
                      ? 'طلب مدرب'
                      : 'Request a coach'}
                  </span>
                </button>

                {(hasActiveFilter || coachesSearchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoachesSearchQuery('');
                      resetBookingPreferences();
                    }}
                    className="w-full h-[48px] px-5 rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] font-bold text-[15px] cursor-pointer yd-press"
                  >
                    {isRtl ? 'مسح الفلاتر' : 'Clear filters'}
                  </button>
                )}
              </div>
            </div>

            {(alternateAvailability.sameDateOtherShifts.length > 0 ||
              alternateAvailability.otherDatesSameShift.length > 0 ||
              alternateAvailability.nearestOpenOptions.length > 0) && (
              <NoAvailabilityAlternativesCard
                isRtl={isRtl}
                selectedDateOption={selectedDateOption}
                selectedShift={selectedShift}
                fallbackMessageEn={fallbackMessageEn}
                fallbackMessageAr={fallbackMessageAr}
                sameDateOtherShifts={alternateAvailability.sameDateOtherShifts}
                otherDatesSameShift={alternateAvailability.otherDatesSameShift}
                nearestOpenOptions={alternateAvailability.nearestOpenOptions}
                onSwitchDateAndShift={(dateIso, shift) =>
                  updateBookingPreferences({ selectedDateIso: dateIso, selectedShift: shift })
                }
              />
            )}

            {!hasApprovedCenterInArea && activeVerifiedInstructors.length === 0 && (
              <div
                data-testid="no-centers-in-area-card"
                className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] text-[#0A1230] text-xs flex items-center justify-between gap-2 flex-wrap"
              >
                <span className="font-medium text-[#3D4466]">
                  {isRtl
                    ? `المنطقة الحالية: ${studentProfile.areaAr || studentProfile.area}`
                    : `Current area: ${studentProfile.area}`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowOnboardingModal(true)}
                  className="font-bold text-[#0044FC] hover:underline cursor-pointer"
                >
                  {isRtl ? 'تغيير المنطقة' : 'Change area'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[13px] leading-[18px] font-medium text-[#5F6582] px-1">
              {rankedMatches.length}{' '}
              {isRtl
                ? rankedMatches.length === 1
                  ? 'مدرب معتمد'
                  : 'مدربين معتمدين'
                : rankedMatches.length === 1
                ? 'verified coach'
                : 'verified coaches'}
            </p>

            <div data-testid="search-results-grid" className="flex flex-col gap-3">
              {rankedMatches.map(({ instructor: coach }) => {
                const isCoachMine = packagePass?.instructorId === coach.id;
                const coachPkgs = resolveCoachPackages(coach, activePackagesList);
                const firstCoachPkg = coachPkgs[0] || lowestPackage;
                const displayStartingPrice = firstCoachPkg?.isCenterPackage
                  ? Math.min(...coachPkgs.map((p) => p.priceEgp))
                  : resolveCustomerDisplayPrice({
                      pkg: lowestPackage,
                      coach,
                      mode: pricingDisplayMode,
                    });
                return (
                  <button
                    key={coach.id}
                    type="button"
                    data-testid={`coach-card-${coach.id}`}
                    onClick={() => setJourneyTarget({ instructor: coach, step: 'coach' })}
                    className="w-full bg-white border border-[#E4E7EF] hover:border-[#0044FC]/40 rounded-[20px] p-4 flex gap-3.5 text-start cursor-pointer transition-all yd-press shadow-xs hover:shadow-md items-start shrink-0"
                  >
                    {/* Avatar 52x52 rounded-full with initials or photo */}
                    <span
                      aria-hidden="true"
                      className="relative w-[52px] h-[52px] rounded-full bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center font-black text-[19px] shrink-0 overflow-hidden"
                    >
                      {coach.name.charAt(0)}
                      {coach.avatar && (
                        <img
                          src={coach.avatar}
                          alt={coach.name}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      )}
                    </span>

                    {/* Info column */}
                    <span className="flex-1 min-w-0 flex flex-col gap-1">
                      {/* Name + Verified Shield */}
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="font-bold text-[16px] leading-[22px] text-[#0A1230] truncate">
                          {isRtl ? coach.nameAr || coach.name : coach.name}
                        </span>
                        <span className="text-[#0044FC] shrink-0 inline-flex">
                          <ShieldCheck className="w-[18px] h-[18px]" />
                        </span>
                      </span>

                      {/* Area · Vehicle · Distance */}
                      <span className="text-[13px] leading-[18px] font-medium text-[#5F6582] truncate">
                        {isRtl ? coach.locationAreaAr || coach.locationArea : coach.locationArea} · {coach.vehicleModel}
                        {(() => {
                          const dKm = distanceFromStudent(
                            coach.coordinates ||
                              (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                                ? { lat: coach.lat, lng: coach.lng }
                                : null)
                          );
                          return dKm !== null ? ` · ${dKm} ${isRtl ? 'كم' : 'km'}` : '';
                        })()}
                      </span>

                      {/* Rating · Gear · Years */}
                      <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#0A1230] flex-wrap">
                        <span className="text-[#B26A00] inline-flex items-center gap-0.5">
                          <Star className="w-4 h-4 fill-[#FFB547] stroke-[#B26A00]" />
                          <span>{coach.rating ? coach.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                        </span>
                        <span className="font-medium text-[#5F6582]">
                          ·{' '}
                          {isRtl
                            ? coach.transmission === 'automatic'
                              ? 'أوتوماتيك'
                              : coach.transmission === 'manual'
                              ? 'مانيوال'
                              : 'أوتوماتيك / مانيوال'
                            : coach.transmission === 'both'
                            ? 'Auto / Manual'
                            : coach.transmission === 'automatic'
                            ? 'Automatic'
                            : 'Manual'}{' '}
                          · {coach.experienceYears || 5} {isRtl ? 'سنوات خبرة' : 'years exp'}
                        </span>
                        {(coach.points?.length || 0) > 0 && (
                          <span className="text-[11px] font-bold text-[#0B7A4B]">
                            · {coach.points!.length} {isRtl ? 'نقاط تجمع' : 'pickup pts'}
                          </span>
                        )}
                      </span>

                      {/* Is Mine badge */}
                      {isCoachMine && (
                        <span className="self-start mt-0.5 h-6 px-2.5 rounded-full bg-[#EBF0FF] text-[#0044FC] text-[12px] font-bold flex items-center">
                          {isRtl ? 'مدربك' : 'Your coach'}
                        </span>
                      )}
                    </span>

                    {/* Price from column */}
                    <span className="flex flex-col items-end gap-0.5 shrink-0 rtl:items-start">
                      <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                        {isRtl ? 'من' : 'from'}
                      </span>
                      <span className="text-[15px] font-extrabold text-[#0A1230] whitespace-nowrap tabular-nums">
                        {displayStartingPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F6F7FA] pb-8 overflow-x-hidden selection:bg-[#0044FC] selection:text-white">
      {/* =====================================================================
          TAB 1: HOME (Prototype scr.home: Clean Cobalt Hero + Floating Card + Bare 4x2 Grid + Videos + Coaches + Your Car)
          ===================================================================== */}
      {sectionTab === 'home' && (() => {
        const currentHour = new Date().getHours();
        const greetEn =
          currentHour < 12 ? 'Good morning' : currentHour < 17 ? 'Good afternoon' : 'Good evening';
        const greetAr = currentHour < 12 ? 'صباح الخير' : 'مساء الخير';
        const firstName = studentProfile.name?.trim() ? studentProfile.name.trim().split(' ')[0] : '';
        const areaDisplay = isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area;

        const homeVideoModules = [
          {
            id: 'engine',
            lessonId: 'lesson-mech-hood',
            videoUrl: 'https://www.youtube.com/watch?v=0zC-CLcdkN4',
            videoUrlAr: 'https://www.youtube.com/watch?v=0kETVAJqlKE',
            fallbackPoster: theoryEnginePoster,
            titleEn: 'Under the hood: battery, oil, coolant & brake fluid',
            titleAr: 'تحت الكبوت: البطارية، الزيت، الردياتير وسائل الفرامل',
            dur: '06:40',
            progressPct: 100,
          },
          {
            id: 'faults',
            lessonId: 'lesson-common-faults',
            videoUrl: 'https://www.youtube.com/watch?v=2hTrfdUpGNg',
            videoUrlAr: 'https://www.youtube.com/watch?v=f4f9DbzF43Y',
            fallbackPoster: theoryFaultsPoster,
            titleEn: 'Dashboard warning lights & safe lane discipline',
            titleAr: 'لمبات تحذيرات التابلوه وأخطاء القيادة الشائعة',
            dur: '05:15',
            progressPct: 45,
          },
          {
            id: 'signs',
            lessonId: 'lesson-traffic-rules',
            videoUrl: 'https://www.youtube.com/watch?v=RalPMCy81dg',
            videoUrlAr: 'https://www.youtube.com/watch?v=wikPxoWGl14',
            fallbackPoster: theorySignsPoster,
            titleEn: 'Moroor traffic signs & right-of-way at roundabouts',
            titleAr: 'إشارات المرور وقواعد الأولوية في الميادين',
            dur: '07:20',
            progressPct: 0,
          },
          {
            id: 'brakes',
            lessonId: 'lesson-cool-system',
            videoUrl: 'https://www.youtube.com/watch?v=Obctu_NABQI',
            videoUrlAr: 'https://www.youtube.com/watch?v=Y4Bp21FidQc',
            fallbackPoster: theoryBrakesPoster,
            titleEn: 'Cooling system & preventing overheating on highways',
            titleAr: 'دورة التبريد ومنع سخونة المحرك على الطرق السريعة',
            dur: '04:50',
            progressPct: 0,
          },
        ].map((item) => ({
          ...item,
          poster:
            getYouTubeThumbnailUrl(isRtl ? item.videoUrlAr : item.videoUrl) || item.fallbackPoster,
        }));

        const showMoroorReadinessCard = false;

        return (
          <div className="space-y-3">
            {/* Clean Drevo Cobalt Hero Header (compact top spacing above floating hero card) */}
            <div className="yd-herohead text-white px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-12 relative rounded-b-[28px] overflow-hidden shrink-0">
              <svg
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 390 236"
                preserveAspectRatio="none"
                fill="none"
              >
                <path d="M-40 200C90 150 230 130 430 80V260H-40Z" fill="#FFFFFF" fillOpacity=".07" />
                <path d="M230 -20C290 70 350 150 440 210" stroke="#FFFFFF" strokeOpacity=".28" strokeWidth="1.2" />
              </svg>
              <img
                aria-hidden="true"
                src={markWhiteImg}
                alt=""
                className="pointer-events-none absolute top-[56px] end-5 w-[76px] h-auto opacity-[0.13]"
              />

              <div className="relative z-10 max-w-lg mx-auto space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <DrevoLogo variant="light" size="xs" />
                </div>

                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setShowAccountSheet(true)}
                    className="w-13 h-13 rounded-full border-2 border-white/60 bg-white text-[#0044FC] flex items-center justify-center font-extrabold text-[18px] shrink-0 cursor-pointer yd-press overflow-hidden shadow-xs"
                    title={isRtl ? 'تبديل الحساب أو البوابة' : 'Switch Account / Portal'}
                  >
                    <Avatar src={undefined} name={studentProfile.name || 'DM'} size="lg" />
                  </button>

                  <div className="flex-1 min-w-0">
                    <h1 className="text-[21px] leading-[26px] font-extrabold text-white tracking-[-0.015em] truncate">
                      {firstName
                        ? isRtl
                          ? `${greetAr}، ${firstName}`
                          : `${greetEn}, ${firstName}`
                        : isRtl
                        ? 'أهلاً بك في دريفو'
                        : 'Welcome to Drevo'}
                    </h1>
                    <p className="text-[14px] leading-[20px] font-medium text-[#DCE4FF] mt-0.5 truncate">
                      {isRtl ? `متدرب · ${areaDisplay}` : `Learner · ${areaDisplay}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="student-notifications-btn"
                    onClick={() => setShowNotificationsDrawer(true)}
                    aria-label={isRtl ? 'الإشعارات' : 'Notifications'}
                    className="relative w-11 h-11 rounded-[14px] bg-white/14 hover:bg-white/24 border border-white/35 flex items-center justify-center text-white cursor-pointer yd-press shrink-0"
                  >
                    <Bell className="w-[22px] h-[22px]" />
                    {unreadStudentNotifications.length > 0 && (
                      <span
                        data-testid="student-notifications-badge"
                        className="absolute top-[9px] end-[10px] w-2.5 h-2.5 rounded-full bg-[#FFB547] border-2 border-[#0044FC]"
                      />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Overlapping Floating Hero Card (-mt-8, tight vertical rhythm) */}
            <div className="-mt-8 px-5 relative z-10 max-w-lg mx-auto w-full">
              <div className="bg-white border border-[#E4E7EF] rounded-[24px] p-4 sm:p-5 yd-card-shadow space-y-3">
                {(() => {
                  // 1. mc.next — Upcoming / Confirmed / Requested Lesson (View lesson + Chat)
                  if (hasUpcomingLesson) {
                    const nextPassSess = upcomingPassSessionsList[0] || null;
                    const sessNum =
                      activeSession?.sessionNumber || nextPassSess?.sessionNumber || 1;
                    const dateVal =
                      activeSession?.date ||
                      nextPassSess?.scheduledDate ||
                      (isRtl ? 'غداً' : 'Tomorrow');
                    const timeVal =
                      activeSession?.timeSlot ||
                      activeSession?.time ||
                      nextPassSess?.scheduledTime ||
                      '10:00 AM - 12:00 PM';
                    const coachDisplay =
                      (isRtl
                        ? activeSession?.instructorNameAr || packagePass?.instructorNameAr
                        : activeSession?.instructorName || packagePass?.instructorName) ||
                      (isRtl ? 'مدرب دريفو' : 'Coach');
                    const coachFirst = coachDisplay.split(' ')[0] || coachDisplay;
                    const topicText =
                      (isRtl
                        ? nextPassSess?.targetFocusAr || activeSession?.targetSkillsAr?.[0]
                        : nextPassSess?.targetFocus || activeSession?.targetSkills?.[0]) ||
                      (isRtl ? 'تدريب عملي على الطريق' : 'Practical road training');
                    const isAwaiting =
                      (activeSession?.status === 'requested' ||
                        nextPassSess?.status === 'requested') &&
                      isActiveSessionUpcoming;

                    return (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-bold ${
                              isAwaiting
                                ? 'bg-[#FFF4DC] text-[#8A5A00]'
                                : 'bg-[#EBF0FF] text-[#0044FC]'
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>
                              {isAwaiting
                                ? isRtl
                                  ? 'بانتظار تأكيد المدرب'
                                  : 'Awaiting coach'
                                : isRtl
                                ? 'حصتك القادمة'
                                : 'Next lesson'}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab('lessons')}
                            className="text-[13px] font-bold text-[#0044FC] hover:underline cursor-pointer flex items-center gap-0.5"
                          >
                            <span>{isRtl ? 'كل الحصص' : 'All lessons'}</span>
                            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                          </button>
                        </div>

                        <h2 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                          {dateVal}, {timeVal}
                        </h2>

                        <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                          {isRtl
                            ? `الحصة ${sessNum} مع ${coachFirst} · ${topicText}`
                            : `Lesson ${sessNum} with ${coachFirst} · ${topicText}`}
                        </p>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            data-testid="home-hero-view-lesson-btn"
                            onClick={() =>
                              setLessonScenarioTarget({
                                initialStep: 'detail',
                                passSession: nextPassSess,
                              })
                            }
                            className="flex-1 min-w-0 h-[52px] px-3.5 sm:px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[15px] sm:text-[16px] flex items-center justify-center gap-2 yd-press cursor-pointer"
                          >
                            <span className="truncate">{isRtl ? 'عرض الحصة' : 'View lesson'}</span>
                          </button>

                          <button
                            type="button"
                            data-testid="home-hero-chat-btn"
                            aria-label={isRtl ? 'محادثة المدرب' : 'Chat with coach'}
                            onClick={() => setShowChatModal(true)}
                            className="h-[52px] px-3.5 sm:px-4 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] font-bold text-[14px] sm:text-[15px] flex items-center justify-center gap-1.5 yd-press cursor-pointer shrink-0"
                          >
                            <MessageCircle className="w-[20px] h-[20px] shrink-0" />
                            <span>{isRtl ? 'محادثة' : 'Chat'}</span>
                          </button>
                        </div>
                      </>
                    );
                  }

                  // 2. mc.slot — Lesson 1 completed, remaining pass credits -> Book next slot!
                  if (needsNextSlotBooking) {
                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#EBF0FF] text-[#0044FC] text-[13px] font-bold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'الخطوة التالية' : 'Next step'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab('lessons')}
                            className="text-[13px] font-bold text-[#0044FC] hover:underline cursor-pointer flex items-center gap-0.5"
                          >
                            <span>{isRtl ? 'كل الحصص' : 'All lessons'}</span>
                            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                          </button>
                        </div>

                        <h2 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                          {isRtl ? 'احجز موعد حصتك التالية' : 'Book your next slot'}
                        </h2>

                        <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                          {isRtl
                            ? `متبقي ${remainingSessionsCount} حصص في باقتك. اختر الموعد والمدرب يؤكده لك.`
                            : `${remainingSessionsCount} lessons left in your pass. Pick a time and your coach confirms it.`}
                        </p>

                        <button
                          type="button"
                          data-testid="home-hero-choose-time-btn"
                          onClick={() => setShowBookingSlotDrawer(true)}
                          className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 yd-press cursor-pointer"
                        >
                          <span>{isRtl ? 'اختر الموعد' : 'Choose a time'}</span>
                        </button>
                      </div>
                    );
                  }

                  // 3. mc.done — All package lessons completed
                  if (isCourseCompleted) {
                    return (
                      <div className="space-y-3">
                        <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#E6F5EC] text-[#0B7A4B] text-[13px] font-bold">
                          <Award className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'اكتملت الباقة' : 'All done'}</span>
                        </span>
                        <h2 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                          {isRtl ? 'أتممت جميع حصصك!' : 'Course completed'}
                        </h2>
                        <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                          {isRtl
                            ? 'يمكنك مراجعة سجل مهاراتك وجاهزيتك لاختبار المرور في أي وقت.'
                            : 'Review your skill passport and Moroor readiness anytime.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowProgressModal(true)}
                          className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 yd-press cursor-pointer"
                        >
                          <span>{isRtl ? 'عرض التقدم' : 'View progress'}</span>
                        </button>
                      </div>
                    );
                  }

                  // 4. mc.request — Student sent a broadcast/center request (first-accept-wins)
                  if (activeCustomTimeRequests.length > 0) {
                    const req = activeCustomTimeRequests[0];
                    const firstDrv = req.proposedDrivers?.[0];
                    return (
                      <div className="space-y-3">
                        <span
                          className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-bold ${
                            hasProposedDriversActive
                              ? 'bg-[#E6F5EC] text-[#0B7A4B]'
                              : 'bg-[#FFF4DC] text-[#8A5A00]'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {hasProposedDriversActive
                              ? isRtl
                                ? 'تم قبول الطلب ✓'
                                : 'Coach accepted ✓'
                              : isRtl
                              ? 'تم إرسال الطلب'
                              : 'Request sent'}
                          </span>
                        </span>

                        <h2 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                          {hasProposedDriversActive && firstDrv
                            ? isRtl
                              ? `أول قبول: ${firstDrv.driverNameAr || firstDrv.driverName}`
                              : `Matched: ${firstDrv.driverName}`
                            : isRtl
                            ? `بانتظار أول مدرب`
                            : `Waiting for first coach`}
                        </h2>

                        <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
                          {hasProposedDriversActive
                            ? isRtl
                              ? 'قبل المدرب طلبك! اضغط عرض الطلب لإتمام الحجز والدفع.'
                              : 'A coach accepted your request! Tap View request to confirm and book.'
                            : isRtl
                            ? `تم إشعار المدربين في ${areaDisplay} — أول من يقبل سيظهر هنا.`
                            : `Coaches in ${areaDisplay} were notified — first to accept appears here.`}
                        </p>

                        <button
                          type="button"
                          data-testid="home-hero-view-request-btn"
                          onClick={() => setCenterRequestModalMode('status')}
                          className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 yd-press cursor-pointer"
                        >
                          <span>{isRtl ? 'عرض حالة الطلب' : 'View request'}</span>
                        </button>
                      </div>
                    );
                  }

                  // 5. mc.find — Default Get Started card (with no-driver request enhancement)
                  return (
                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#EBF0FF] text-[#0044FC] text-[13px] font-bold">
                          <Search className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'ابدأ رحلتك' : 'Get started'}</span>
                        </span>
                        <h3 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
                          {isRtl ? 'اختر مدربك' : 'Find your coach'}
                        </h3>
                        <p className="text-[14px] leading-[20px] text-[#3D4466] line-clamp-2">
                          {hasNoDriversInArea
                            ? isRtl
                              ? `لا يوجد مدربون متصلون في ${areaDisplay}. استكشف أو أرسل طلباً.`
                              : `No coaches online in ${areaDisplay}. Explore or send a request.`
                            : isRtl
                            ? `مدربون معتمدون في ${areaDisplay} حسب مواعيدك.`
                            : `Verified coaches in ${areaDisplay}, matched to your schedule.`}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          data-testid="home-hero-explore-coaches-btn"
                          onClick={() => setActiveTab('coaches')}
                          className="w-full h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center gap-2 yd-press cursor-pointer"
                        >
                          <span>{isRtl ? 'استكشف المدربين' : 'Explore coaches'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="px-5 space-y-5 max-w-lg mx-auto w-full">
              {liveBannersBlock}

              {/* Bare 4x2 Quick Action Tiles Directly on #F6F7FA (scr.home) */}
              <div className="grid grid-cols-4 gap-x-1.5 gap-y-2.5 text-center pt-1">
                {[
                  {
                    id: 'coaches',
                    label: isRtl ? 'المدربون' : 'Coaches',
                    icon: Car,
                    onClick: () => setActiveTab('coaches'),
                  },
                  {
                    id: 'schedule',
                    label: isRtl ? 'احجز حصة' : 'Book lesson',
                    icon: Calendar,
                    onClick: () => {
                      // A lesson needs a package first, so without one this starts at the coaches.
                      if (!packagePass || packagePass.remainingSessions <= 0) { setActiveTab('coaches'); return; }
                      setSelectedCalendarSessionNum(undefined);
                      setSelectedCalendarCoach(null);
                      setShowCalendarModal(true);
                    },
                  },
                  {
                    id: 'videos',
                    label: isRtl ? 'فيديوهات' : 'Videos',
                    icon: PlayCircle,
                    onClick: () => {
                      setLearnSegment('videos');
                      setSelectedLearnLessonId(null);
                      setActiveTab('learn');
                    },
                  },
                  {
                    id: 'reels',
                    label: isRtl ? 'ريلز' : 'Reels',
                    icon: Film,
                    onClick: () => setShowReelsFeed(true),
                  },
                  {
                    id: 'signs',
                    label: isRtl ? 'الإشارات' : 'Signs',
                    icon: ShieldCheck,
                    onClick: () => {
                      setLearnSegment('signs');
                      setSelectedLearnLessonId(null);
                      setActiveTab('learn');
                    },
                  },
                  {
                    id: 'exams',
                    label: isRtl ? 'اختبارات' : 'Mock exams',
                    icon: Award,
                    onClick: () => {
                      setLearnSegment('exams');
                      setSelectedLearnLessonId(null);
                      setActiveTab('learn');
                    },
                  },
                  {
                    id: 'progress',
                    label: isRtl ? 'التقدم' : 'Progress',
                    icon: TrendingUp,
                    onClick: () => setShowProgressModal(true),
                  },
                  {
                    id: 'payments',
                    label: isRtl ? 'المدفوعات' : 'Payments',
                    icon: Wallet,
                    onClick: () => setShowEscrowLedger(true),
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className="flex flex-col items-center gap-1.5 py-1 cursor-pointer yd-press"
                    >
                      <div className="w-[50px] h-[50px] sm:w-[56px] sm:h-[56px] rounded-[16px] sm:rounded-[18px] bg-white border border-[#E4E7EF] text-[#0044FC] flex items-center justify-center hover:border-[#0044FC]/40 transition-colors">
                        <Icon className="w-[20px] h-[20px] sm:w-[22px] sm:h-[22px]" />
                      </div>
                      <span className="text-[11px] sm:text-[13px] leading-[15px] sm:leading-[16px] font-bold text-[#0A1230] truncate max-w-full px-0.5">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Readiness / Progress Row Card (Hidden per current product direction) */}
              {showMoroorReadinessCard && (
                <div
                  onClick={() => setShowProgressModal(true)}
                  className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex items-center gap-3.5 cursor-pointer yd-press hover:border-[#0044FC]/40 transition-colors"
                >
                  <div className="relative w-[52px] h-[52px] shrink-0 flex items-center justify-center">
                    <svg className="w-[52px] h-[52px] -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
                      <circle cx="26" cy="26" r={ringRadius} fill="none" stroke="#E9ECF3" strokeWidth="4.5" />
                      <circle
                        cx="26"
                        cy="26"
                        r={ringRadius}
                        fill="none"
                        stroke="#0044FC"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-[13px] font-extrabold font-mono tabular-nums text-[#0A1230]">
                        {readinessPct}%
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#0044FC] shrink-0" />
                      <h4 className="font-bold text-[15px] text-[#0A1230] truncate">
                        {hasGraduated
                          ? isRtl
                            ? 'جاهز لرخصة المرور ✓'
                            : 'Moroor Test Ready ✓'
                          : isRtl
                          ? 'جاهزية اختبار المرور'
                          : 'Moroor readiness'}
                      </h4>
                    </div>
                    <p className="text-[13px] text-[#5F6582] tabular-nums font-medium mt-0.5">
                      {completedHours}/{totalHours}h · {masteredSkillsCount}/{totalSkillsCount}{' '}
                      {isRtl ? 'مهارات' : 'skills'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSkillPassportModal(true);
                    }}
                    className="h-9 px-3 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] text-[12px] font-bold shrink-0 cursor-pointer"
                  >
                    {isRtl ? 'الجواز' : 'Passport'}
                  </button>
                </div>
              )}

              {/* Recommended Coaches Horizontal Strip (Placed after 4x2 Tabs & BEFORE Videos) */}
              {!hasSelectedInstructor && visibleRankedMatches.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[18px] leading-[24px] font-bold tracking-[-0.015em] text-[#0A1230]">
                      {isRtl ? 'كباتن في منطقتك' : 'Coaches near you'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('coaches')}
                      className="h-9 px-1 text-[14px] font-bold text-[#0044FC] hover:underline cursor-pointer"
                    >
                      {isRtl ? 'الكل' : 'All'}
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto pb-1 -mx-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {visibleRankedMatches.slice(0, 6).map(({ instructor: coach }) => {
                      const coachPkgs = resolveCoachPackages(coach, activePackagesList);
                      const firstCoachPkg = coachPkgs[0] || lowestPackage;
                      const startingPrice = firstCoachPkg?.isCenterPackage
                        ? Math.min(...coachPkgs.map((p) => p.priceEgp))
                        : resolveCustomerDisplayPrice({
                            pkg: lowestPackage,
                            coach,
                            mode: pricingDisplayMode,
                          });
                      return (
                        <button
                          key={`home-teaser-${coach.id}`}
                          type="button"
                          onClick={() => setJourneyTarget({ instructor: coach, step: 'coach' })}
                          className="w-[164px] shrink-0 bg-white border border-[#E4E7EF] rounded-[20px] p-4 text-center flex flex-col items-center gap-2 cursor-pointer yd-press yd-card-subtle hover:border-[#0044FC]/50 transition-all"
                        >
                          <div className="relative w-14 h-14 rounded-full bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
                            <Avatar src={coach.avatar} name={coach.name} size="lg" />
                            {coach.verified !== false && (
                              <span
                                aria-hidden="true"
                                className="absolute -bottom-0.5 -end-0.5 w-5 h-5 rounded-full bg-white border border-[#E4E7EF] flex items-center justify-center"
                              >
                                <ShieldCheck className="w-3.5 h-3.5 text-[#0044FC]" />
                              </span>
                            )}
                          </div>

                          <div className="w-full space-y-0.5">
                            <span className="font-bold text-[15px] leading-[20px] text-[#0A1230] truncate block w-full">
                              {isRtl ? coach.nameAr || coach.name : coach.name}
                            </span>
                            <span className="text-[12px] leading-[16px] font-medium text-[#5F6582] truncate block w-full">
                              {coach.vehicleModel}
                            </span>
                          </div>

                          <div className="flex items-center justify-center gap-1 text-[12px] leading-[16px] font-bold text-[#0A1230] tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#B26A00] shrink-0" />
                            <span>{coach.rating ? coach.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                            <span className="text-[#5F6582] font-medium">
                              · {(() => {
                                const dKm = distanceFromStudent(
                                  coach.coordinates ||
                                    (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                                      ? { lat: coach.lat, lng: coach.lng }
                                      : null)
                                );
                                return dKm !== null
                                  ? `${dKm} ${isRtl ? 'كم' : 'km'}`
                                  : recommendedCoachIds.has(coach.id)
                                  ? isRtl
                                    ? 'ترشيح لك'
                                    : 'Top pick'
                                  : `${coach.reviewsCount || 0}`;
                              })()}
                            </span>
                          </div>

                          <div className="w-full pt-2.5 mt-0.5 border-t border-[#E4E7EF] flex items-baseline justify-between gap-1">
                            <span className="text-[11px] font-medium text-[#5F6582]">
                              {isRtl ? 'تبدأ من' : 'From'}
                            </span>
                            <span className="text-[13px] font-extrabold text-[#0044FC] tabular-nums">
                              {startingPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Start with these videos (Horizontal Strip matching scr.home) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[18px] leading-[24px] font-bold tracking-[-0.015em] text-[#0A1230]">
                    {isRtl ? 'ابدأ بهذه الفيديوهات' : 'Start with these videos'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setLearnSegment('videos');
                      setSelectedLearnLessonId(null);
                      setActiveTab('learn');
                    }}
                    className="h-9 px-1 text-[14px] font-bold text-[#0044FC] hover:underline cursor-pointer"
                  >
                    {isRtl ? 'عرض الكل' : 'See all'}
                  </button>
                </div>

                <div className="flex gap-3 overflow-x-auto pb-1 -mx-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {homeVideoModules.map((vid) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => {
                        setLearnSegment('videos');
                        setSelectedLearnLessonId(vid.lessonId);
                        setActiveTab('learn');
                      }}
                      className="w-[236px] shrink-0 text-start cursor-pointer yd-press"
                    >
                      <div className="relative w-full aspect-video rounded-[16px] overflow-hidden bg-[#0A1230] border border-[#E4E7EF]">
                        <img
                          src={vid.poster}
                          alt={isRtl ? vid.titleAr : vid.titleEn}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.dataset.fallbackApplied) return;
                            e.currentTarget.dataset.fallbackApplied = '1';
                            e.currentTarget.src = vid.fallbackPoster;
                          }}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-[#0A1230]/20 flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-[#FF0000]/95 text-white shadow-md flex items-center justify-center">
                            <Play className="w-4.5 h-4.5 fill-white ms-0.5" />
                          </span>
                        </div>
                        <span
                          dir="ltr"
                          className="absolute top-2 start-2 px-2 py-0.5 rounded-[7px] bg-[#0A1230]/80 text-white text-[10px] font-bold flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 text-[#FF4E45]" />
                          <span>YouTube</span>
                        </span>
                        <span
                          dir="ltr"
                          className="absolute bottom-2.5 end-2 px-2 py-0.5 rounded-[7px] bg-[#0A1230]/80 text-white text-[12px] font-bold font-mono tabular-nums"
                        >
                          {vid.dur}
                        </span>
                        {vid.progressPct > 0 && (
                          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/30">
                            <div
                              className="h-full bg-[#FFB547]"
                              style={{ width: `${vid.progressPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                      <h4 className="text-[14px] leading-[19px] font-bold text-[#0A1230] mt-2 line-clamp-2">
                        {isRtl ? vid.titleAr : vid.titleEn}
                      </h4>
                    </button>
                  ))}
                </div>
              </div>

              {supportBannerBlock}
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          TAB 2: COACHES (Exact Drevo-Prototype scr.coaches Header + Filter + Search + List|Map)
          ===================================================================== */}
      {sectionTab === 'coaches' && (
        <div className="space-y-3 bg-[#F6F7FA]">
          <header className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-1 max-w-lg mx-auto w-full flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="m-0 font-extrabold text-[28px] leading-[34px] tracking-[-0.02em] text-[#0A1230] truncate">
                {isRtl ? 'المدربون' : 'Coaches'}
              </h1>
              <p className="text-[13px] leading-[18px] text-[#5F6582] font-medium truncate flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                <span>{isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}</span>
                {recommendedCoachIds.size > 0 && (
                  <span className="text-[#0044FC] font-bold">
                    · {recommendedCoachIds.size} {isRtl ? 'مطابقة ذكية' : 'smart picks'}
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="refresh-coaches-btn"
                onClick={() => setCoachesRefreshTick((t) => t + 1)}
                className="w-11 h-11 rounded-[14px] bg-white hover:bg-[#F0F2F7] border border-[#E4E7EF] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press"
                title={isRtl ? 'تحديث قائمة المدربين' : 'Refresh coaches'}
                aria-label={isRtl ? 'تحديث قائمة المدربين' : 'Refresh coaches'}
              >
                <RefreshCw className="w-[19px] h-[19px]" />
              </button>

              <button
                type="button"
                data-testid="explore-nearby-map-btn"
                onClick={() => setShowNearbyMapModal(true)}
                className="w-11 h-11 rounded-[14px] bg-white hover:bg-[#F0F2F7] border border-[#E4E7EF] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press"
                title={isRtl ? 'خريطة ملء الشاشة' : 'Full GPS Map'}
              >
                <Navigation className="w-[20px] h-[20px]" />
              </button>

              {coachListView === 'map' && (
                <button
                  type="button"
                  data-testid="coaches-filter-btn"
                  onClick={() => setShowFiltersSheet(true)}
                  className={`relative w-11 h-11 rounded-[14px] border flex items-center justify-center cursor-pointer yd-press ${
                    hasActiveFilter || filterGender !== 'all'
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white hover:bg-[#F0F2F7] border-[#E4E7EF] text-[#0A1230]'
                  }`}
                  aria-label={isRtl ? 'فلاتر المدربين' : 'Coach filters'}
                >
                  <SlidersHorizontal className="w-[22px] h-[22px]" />
                  {(hasActiveFilter || filterGender !== 'all') && (
                    <span className="absolute top-[9px] end-[9px] w-2.5 h-2.5 rounded-full bg-[#0044FC] border-2 border-white" />
                  )}
                </button>
              )}
            </div>
          </header>

          <div className="px-5 space-y-3 max-w-lg mx-auto w-full">
            {coachListView === 'list' && (
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-[22px] h-[22px] text-[#5F6582] absolute top-[15px] start-4 pointer-events-none" />
                  <input
                    type="search"
                    value={coachesSearchQuery}
                    onChange={(e) => setCoachesSearchQuery(e.target.value)}
                    placeholder={
                      isRtl ? 'الاسم، السيارة أو المنطقة' : 'Name, car or area'
                    }
                    className="w-full h-[52px] ps-12 pe-4 rounded-[14px] bg-white border border-[#C9CEDB] text-[16px] font-medium text-[#0A1230] placeholder:text-[#5F6582]/75 focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  data-testid="coaches-filter-btn"
                  onClick={() => setShowFiltersSheet(true)}
                  className={`relative w-[52px] h-[52px] rounded-[14px] border flex items-center justify-center cursor-pointer yd-press shrink-0 transition-colors ${
                    hasActiveFilter || filterGender !== 'all'
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white hover:bg-[#F0F2F7] border-[#C9CEDB] text-[#0A1230]'
                  }`}
                  aria-label={isRtl ? 'فلاتر المدربين' : 'Coach filters'}
                >
                  <SlidersHorizontal className="w-[22px] h-[22px]" />
                  {(hasActiveFilter || filterGender !== 'all') && (
                    <span className="absolute top-[10px] end-[10px] w-2.5 h-2.5 rounded-full bg-[#0044FC] border-2 border-white" />
                  )}
                </button>
              </div>
            )}

            {/* Segmented Toggle: List | Map */}
            <div className="flex p-1 rounded-[16px] bg-[#E9ECF3] gap-1">
              <button
                type="button"
                onClick={() => setCoachListView('list')}
                className={`flex-1 h-11 rounded-[12px] text-[14px] font-bold border transition-all cursor-pointer ${
                  coachListView === 'list'
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                    : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                {isRtl ? 'القائمة' : 'List'}
              </button>
              <button
                type="button"
                onClick={() => setCoachListView('map')}
                className={`flex-1 h-11 rounded-[12px] text-[14px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  coachListView === 'map'
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                    : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                <MapIcon className="w-4 h-4" />
                <span>{isRtl ? 'الخريطة' : 'Map'}</span>
              </button>
            </div>
          </div>

          <div className="px-5 space-y-4 max-w-lg mx-auto w-full">
            {liveBannersBlock}

            {coachListView === 'map' ? (
              <NearbyInstructorsMapView
                instructors={activeVerifiedInstructors}
                isRtl={isRtl}
                isModal={false}
                onBookInstructor={(inst) => handleBookWithCoach(inst)}
                onViewMediaProfile={(inst) => {
                  setMediaModalInitialTab('reels');
                  setMediaModalInitialReel(null);
                  setSelectedMediaCoach(inst);
                }}
                onOpenChatWithInstructor={(inst) => {
                  openChatWithTarget({
                    bookingId: `inquiry-${inst.id}`,
                    partnerName: isRtl ? inst.nameAr || inst.name : inst.name,
                    partnerAvatar: inst.avatar,
                    pickupLocation: isRtl
                      ? studentProfile.areaAr || studentProfile.area
                      : studentProfile.area,
                    recipientRole: inst.providerType === 'center_driver' ? 'center_driver' : 'instructor',
                    recipientId: inst.id,
                    driverId: inst.id,
                  });
                }}
              />
            ) : (
              renderCoachesDiscoveryContent()
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: LESSONS (Drevo Cobalt Header + Logo + Active Pass HUD + Schedule + Escrow)
          ===================================================================== */}
      {sectionTab === 'lessons' && (
        <div className="space-y-4">
          <div className="yd-herohead text-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5 relative rounded-b-[28px] overflow-hidden shrink-0">
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 390 200"
              preserveAspectRatio="none"
              fill="none"
            >
              <path d="M-40 175C90 125 230 105 430 55V220H-40Z" fill="#FFFFFF" fillOpacity=".07" />
              <path d="M230 -20C290 65 350 140 440 190" stroke="#FFFFFF" strokeOpacity=".26" strokeWidth="1.2" />
            </svg>
            <img
              aria-hidden="true"
              src={markWhiteImg}
              alt=""
              className="pointer-events-none absolute top-14 end-5 w-[84px] h-auto opacity-[0.13]"
            />

            <div className="relative z-10 max-w-lg mx-auto space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <DrevoLogo variant="light" size="xs" />
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCalendarSessionNum(undefined);
                      setShowCalendarModal(true);
                    }}
                    className="h-9 px-3 rounded-[12px] bg-white text-[#0044FC] text-xs font-bold flex items-center gap-1.5 cursor-pointer yd-press shadow-xs"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'الجدول' : 'Calendar'}</span>
                  </button>
                </div>
              </div>

              <div>
                <h1 className="font-extrabold text-[28px] leading-[34px] tracking-[-0.02em] text-white">
                  {isRtl ? 'الحصص' : 'Lessons'}
                </h1>
                <p className="text-[14px] leading-[20px] text-[#DCE4FF] font-medium mt-0.5">
                  {packagePass
                    ? isRtl
                      ? `${completedSessionsCount} مكتملة من ${totalSessionsCount} حصص`
                      : `${completedSessionsCount} of ${totalSessionsCount} sessions completed`
                    : isRtl
                    ? 'إدارة مواعيدك ونقاط اللقاء'
                    : 'Track your bookings and schedule'}
                </p>
              </div>
            </div>
          </div>

          <div className="px-4 space-y-4 max-w-lg mx-auto w-full">
            {liveBannersBlock}

            {renderActivePassOrSessionHud() || (
              <div className="bg-white border border-[#E4E7EF] rounded-[24px] p-6 text-center space-y-4 yd-card-shadow">
                <div className="w-16 h-16 rounded-[20px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center mx-auto">
                  <Calendar className="w-7 h-7" />
                </div>
                <div className="space-y-1.5 max-w-sm mx-auto">
                  <h3 className="font-extrabold text-[18px] text-[#0A1230]">
                    {isRtl ? 'لا توجد حصص محجوزة بعد' : 'No Active Lessons Yet'}
                  </h3>
                  <p className="text-[15px] leading-[22px] text-[#5F6582]">
                    {isRtl
                      ? 'اختر مدرباً معتمداً وباقة تدريب في منطقتك لحجز أول حصة عملية.'
                      : 'Choose a verified coach and training package in your area to schedule your first lesson.'}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('coaches')}
                    className="h-[52px] px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[15px] cursor-pointer yd-press shadow-[0_8px_20px_-6px_rgba(0,68,252,0.4)]"
                  >
                    {isRtl ? 'ابحث عن مدرب الآن' : 'Find a Coach'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCalendarModal(true)}
                    className="h-[52px] px-4 rounded-[14px] bg-white hover:bg-[#F6F7FA] text-[#0A1230] border border-[#E4E7EF] font-bold text-[15px] cursor-pointer yd-press"
                  >
                    {isRtl ? 'استعراض المواعيد' : 'View Calendar'}
                  </button>
                </div>
              </div>
            )}

            {supportBannerBlock}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: LEARN (Prototype scr.learn: Cobalt Header + Videos | Signs | Exams)
          ===================================================================== */}
      {sectionTab === 'learn' && (
        <div className="space-y-4">
          <div className="yd-herohead text-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5 relative rounded-b-[28px] overflow-hidden shrink-0">
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 390 200"
              preserveAspectRatio="none"
              fill="none"
            >
              <path d="M-40 175C90 125 230 105 430 55V220H-40Z" fill="#FFFFFF" fillOpacity=".07" />
              <path d="M230 -20C290 65 350 140 440 190" stroke="#FFFFFF" strokeOpacity=".26" strokeWidth="1.2" />
            </svg>
            <img
              aria-hidden="true"
              src={markWhiteImg}
              alt=""
              className="pointer-events-none absolute top-14 end-5 w-[84px] h-auto opacity-[0.13]"
            />

            <div className="relative z-10 max-w-lg mx-auto space-y-3">
              <div className="flex items-center justify-between gap-2">
                <DrevoLogo variant="light" size="xs" />
              </div>

              <div>
                <h1 className="font-extrabold text-[28px] leading-[34px] tracking-[-0.02em] text-white">
                  {isRtl ? 'تعلّم' : 'Learn'}
                </h1>
              </div>
            </div>
          </div>

          <PrototypeLearnScreen
            isRtl={isRtl}
            activeSegment={learnSegment}
            onSegmentChange={setLearnSegment}
            initialLessonId={selectedLearnLessonId}
            onConsumeInitialLesson={() => setSelectedLearnLessonId(null)}
          />
        </div>
      )}

      {/* =====================================================================
          SHARED BOOKING / TRACKING / RATING / CHAT / SOS MODALS
          ===================================================================== */}
      {/* Prototype Book Next Slot & Reschedule (scr.slot) */}
      <PrototypeBookNextSlotModal
        isOpen={showBookingSlotDrawer}
        mode={slotDrawerMode}
        sessionNumber={rescheduleSessionNumber}
        targetPassSession={rescheduleTargetPassSession}
        packagePass={packagePass}
        activeSession={activeSession}
        coachName={
          isRtl
            ? activeSession?.instructorNameAr || packagePass?.instructorNameAr
            : activeSession?.instructorName || packagePass?.instructorName
        }
        isRtl={isRtl}
        submitting={submittingNextSlot}
        errorMessage={bookingSlotError}
        onClose={() => {
          setBookingSlotError(null);
          setShowBookingSlotDrawer(false);
          setSlotDrawerMode('next');
          setRescheduleTargetPassSession(null);
        }}
        onSubmit={async ({ date, isoDate, time }) => {
          if (slotDrawerMode === 'reschedule') {
            await handleRescheduleSubmit({ date, isoDate, time });
          } else {
            setSelectedBookingDay(date);
            setSelectedBookingTime(time);
            await handleBookNextSubmit({ date, isoDate, time });
          }
        }}
      />

      {/* Request Coach & Status Modal */}
      <PrototypeCenterRequestModal
        isOpen={centerRequestModalMode !== null}
        initialMode={centerRequestModalMode || 'form'}
        isRtl={isRtl}
        studentArea={studentProfile.area || 'New Cairo'}
        studentAreaAr={studentProfile.areaAr}
        studentTransmission={studentProfile.transmission || 'automatic'}
        localCenters={localApprovedCenters}
        activeVerifiedDriversCount={activeVerifiedInstructors.length}
        availablePackages={activePackagesList}
        selectedPackage={selectedPackage || lowestPackage}
        onSelectPackage={(pkg) => setSelectedPackage(pkg)}
        pricingDisplayMode={pricingDisplayMode}
        selectedShift={selectedShift}
        selectedDateIso={selectedDateIso}
        upcomingDates={upcomingDates}
        note={customTimeNote}
        onChangeNote={setCustomTimeNote}
        onSelectShift={(sh) => updateBookingPreferences({ selectedShift: sh })}
        onSelectDateIso={(iso) => updateBookingPreferences({ selectedDateIso: iso })}
        activeRequests={activeCustomTimeRequests}
        submitting={submittingCustomTimeReq}
        errorMessage={customTimeReqError}
        onSubmitRequest={(payload) => handleSubmitCustomTimeRequest(payload)}
        onCheckStatus={async (reqId) => {
          const statusRes = await trackBookingRequestStatus({ requestId: reqId });
          await refreshCenterEcosystem();
          if (statusRes.success && statusRes.isDriverProposed) {
            setShowBookingSuccessToast(
              isRtl
                ? 'تم قبول الطلب وتحديد المدرب المتاح الآن!'
                : 'Coach matched for your request!'
            );
          }
        }}
        onCancelRequest={handleCancelCustomTimeRequest}
        onBuildCoachFromDriver={buildCoachFromProposedDriver}
        onBookProposedDriver={(req, drv, chosenPoint) => {
          setCenterRequestModalMode(null);
          handleBookProposedDriver(req, drv, chosenPoint);
        }}
        onChatWithTarget={(target) => openChatWithTarget(target)}
        onClose={() => setCenterRequestModalMode(null)}
      />

      {/* Prototype Lesson Detail -> Live Lesson -> Rate -> Rated Scenario */}
      <PrototypeLessonScenarioModal
        isOpen={lessonScenarioTarget !== null}
        initialStep={lessonScenarioTarget?.initialStep || 'detail'}
        session={activeSession}
        passSession={lessonScenarioTarget?.passSession || null}
        packagePass={packagePass}
        coach={
          instructors.find(
            (i) => i.id === (activeSession?.instructorId || packagePass?.instructorId)
          ) || null
        }
        canBookNextSlot={Boolean(packagePass && remainingSessionsCount > 0)}
        isRtl={isRtl}
        sharingLiveLocation={sharingLiveLocation}
        liveLocationError={liveLocationError}
        onClose={() => setLessonScenarioTarget(null)}
        onOpenChat={() => setShowChatModal(true)}
        onOpenReschedule={() => {
          setSlotDrawerMode('reschedule');
          setRescheduleTargetPassSession(lessonScenarioTarget?.passSession || null);
          setRescheduleSessionNumber(
            lessonScenarioTarget?.passSession?.sessionNumber ||
              activeSession?.sessionNumber ||
              1
          );
          setLessonScenarioTarget(null);
          setShowBookingSlotDrawer(true);
        }}
        onOpenCancel={() => {
          setCancelTargetPassSession(lessonScenarioTarget?.passSession || null);
          setShowCancelModal(true);
        }}
        onOpenSos={() => setShowSosModal(true)}
        onShareLiveLocation={handleShareStudentLiveLocation}
        onCheckInProximity={() => void handleShareStudentLiveLocation(lessonScenarioTarget?.passSession?.sessionId || activeSession?.id || '')}
        onCompleteAndSubmitRating={async ({ stars, tags, comment }) => {
          const coachId =
            activeSession?.instructorId ||
            packagePass?.instructorId ||
            activeVerifiedInstructors[0]?.id ||
            '';
          const sessId = activeSession?.id || '';
          const sessNum =
            lessonScenarioTarget?.passSession?.sessionNumber ||
            activeSession?.sessionNumber ||
            1;
          const alreadyDone =
            lessonScenarioTarget?.passSession?.status === 'completed' ||
            activeSession?.status === 'completed';
          if (!alreadyDone) {
            setShowBookingSuccessToast(isRtl ? 'يمكنك التقييم بعد أن ينهي المدرب الحصة.' : 'You can rate this lesson after your coach completes it.');
            return false;
          }
          const res = await ApiService.submitInstructorRating(coachId, {
            sessionId: sessId,
            sessionNumber: sessNum,
            packagePassId: packagePass?.id,
            studentId: studentProfile.id || '',
            studentName: studentProfile.name || (isRtl ? 'متدرب دريفو' : 'Drevo Learner'),
            rating: stars,
            tags,
            comment,
          });
          if (res?.newAverageRating !== undefined && res?.newReviewsCount !== undefined) {
            setInstructors((prev) =>
              prev.map((inst) =>
                inst.id === coachId
                  ? { ...inst, rating: res.newAverageRating!, reviewsCount: res.newReviewsCount! }
                  : inst
              )
            );
          }
          await refreshAllDataFromDb();
          return Boolean(res?.success);
        }}
        onBookNextSlot={() => {
          setLessonScenarioTarget(null);
          setShowBookingSlotDrawer(true);
        }}
        onBackToLessons={() => {
          setLessonScenarioTarget(null);
          setLessonsFilter('completed');
          setActiveTab('lessons');
        }}
      />

      {showEscrowLedger && <EscrowLedgerDrawer onClose={() => setShowEscrowLedger(false)} />}

      {showMultiBooking && <MultiSessionBookingModal onClose={() => setShowMultiBooking(false)} />}

      <InteractiveBookingCalendarModal
        isOpen={showCalendarModal}
        onClose={() => setShowCalendarModal(false)}
        targetSessionNumber={selectedCalendarSessionNum}
        initialInstructor={selectedCalendarCoach}
      />

      <StudentCancelLessonModal
        isOpen={showCancelModal}
        targetPassSession={cancelTargetPassSession}
        onClose={() => {
          setShowCancelModal(false);
          setCancelTargetPassSession(null);
        }}
      />

      {/* Real-Time Meeting Point Coordination Chat Modal */}
      {(() => {
        const activeCoach = instructors.find(
          (i) => i.id === (activeSession?.instructorId || packagePass?.instructorId)
        );
        const linkedReq = centerRequests.find(
          (r) =>
            r.assignedSessionId === (activeSession?.id || '') ||
            (activeSession?.instructorId && r.selectedDriverId === activeSession.instructorId)
        );
        const defaultBookingId = activeSession?.id || '';
        const defaultRecipientRole: 'instructor' | 'center_driver' | 'center_manager' =
          activeCoach?.providerType === 'center_driver' ? 'center_driver' : 'instructor';
        const target = chatTarget || {
          bookingId: defaultBookingId,
          partnerName:
            activeSession?.instructorName ||
            packagePass?.instructorName ||
            activeVerifiedInstructors[0]?.name ||
            (isRtl ? 'المدرب' : 'Instructor'),
          partnerAvatar:
            activeSession?.instructorAvatar ||
            packagePass?.instructorAvatar ||
            activeVerifiedInstructors[0]?.avatar,
          pickupLocation: activeSession
            ? isRtl
              ? activeSession.pickupLocationAr || activeSession.pickupLocation
              : activeSession.pickupLocation
            : studentProfile.areaAr || studentProfile.area || 'Road 90 North, New Cairo',
          recipientRole: defaultRecipientRole,
          recipientId:
            activeSession?.instructorId || packagePass?.instructorId || activeVerifiedInstructors[0]?.id,
          requestId: linkedReq?.id,
          driverId: activeSession?.instructorId || packagePass?.instructorId,
          centerId: linkedReq?.centerId || activeCoach?.centerId,
        };
        return (
          <BookingMeetingPointChatModal
            isOpen={showChatModal}
            onClose={() => {
              setShowChatModal(false);
              setChatTarget(null);
            }}
            bookingId={target.bookingId}
            currentRole="student"
            currentUserName={studentProfile.name || (isRtl ? 'المتدرب' : 'Student')}
            partnerName={target.partnerName}
            partnerAvatar={target.partnerAvatar}
            pickupLocation={target.pickupLocation}
            recipientRole={target.recipientRole}
            recipientId={target.recipientId}
            requestId={target.requestId}
            driverId={target.driverId}
            centerId={target.centerId}
            studentId={studentProfile.id || ''}
            isRtl={isRtl}
          />
        );
      })()}

      {/* Student Lesson & Instructor Rating Modal */}
      <StudentRatingModal
        isOpen={showRatingModal}
        onClose={() => {
          setShowRatingModal(false);
          setSelectedRatingCoach(null);
          setSelectedRatingSessionNum(undefined);
        }}
        instructorId={
          selectedRatingCoach?.id ||
          activeSession?.instructorId ||
          packagePass?.instructorId ||
          activeVerifiedInstructors[0]?.id ||
          ''
        }
        instructorName={
          selectedRatingCoach
            ? isRtl
              ? selectedRatingCoach.nameAr
              : selectedRatingCoach.name
            : activeSession?.instructorName ||
              packagePass?.instructorName ||
              activeVerifiedInstructors[0]?.name ||
              (isRtl ? 'المدرب' : 'Instructor')
        }
        instructorAvatar={
          selectedRatingCoach?.avatar ||
          activeSession?.instructorAvatar ||
          packagePass?.instructorAvatar ||
          activeVerifiedInstructors[0]?.avatar
        }
        sessionId={activeSession?.id || ''}
        sessionNumber={selectedRatingSessionNum}
        packagePassId={packagePass?.id}
        studentId={studentProfile.id || ''}
        studentName={studentProfile.name || (isRtl ? 'المتدرب' : 'Student')}
        isRtl={isRtl}
        onRatingSubmitted={(newRating, count) => {
          const coachId =
            selectedRatingCoach?.id || activeSession?.instructorId || packagePass?.instructorId || '';
          setInstructors((prev) =>
            prev.map((inst) =>
              inst.id === coachId ? { ...inst, rating: newRating, reviewsCount: count } : inst
            )
          );
          refreshAllDataFromDb();
          setShowBookingSuccessToast(
            isRtl
              ? `تم اعتماد تقييمك (${newRating} ★) بنجاح وحفظه في سجل الكابتن!`
              : `Rating submitted successfully (${newRating} ★)!`
          );
        }}
      />

      {showReviewsModal && selectedReviewsCoach && (
        <InstructorReviewsModal
          isOpen={showReviewsModal}
          onClose={() => {
            setShowReviewsModal(false);
            setSelectedReviewsCoach(null);
          }}
          instructor={selectedReviewsCoach}
          isRtl={isRtl}
          canRate={bookedInstructorIds.has(selectedReviewsCoach.id)}
          onOpenWriteReview={(coach) => {
            setSelectedRatingCoach(coach);
            setSelectedRatingSessionNum(activeSession?.sessionNumber || 1);
            setShowRatingModal(true);
          }}
        />
      )}

      {selectedMediaCoach && (
        <InstructorMediaProfileModal
          instructor={selectedMediaCoach}
          isRtl={isRtl}
          initialTab={mediaModalInitialTab}
          initialReel={mediaModalInitialReel}
          onClose={() => {
            setSelectedMediaCoach(null);
            setMediaModalInitialReel(null);
          }}
          onBook={(coach) => {
            setSelectedMediaCoach(null);
            setMediaModalInitialReel(null);
            const matchingReq = activeCustomTimeRequests.find(
              (r) =>
                r.status === 'driver_proposed' &&
                r.proposedDrivers?.some((d) => d.driverId === coach.id)
            );
            const matchingDrv = matchingReq?.proposedDrivers?.find((d) => d.driverId === coach.id);
            if (matchingReq && matchingDrv) {
              handleBookProposedDriver(matchingReq, matchingDrv);
            } else {
              handleBookWithCoach(coach);
            }
          }}
        />
      )}

      {/* Package Picker Modal */}
      {packagePickerCoach && (
        <div
          data-testid="package-picker-modal"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-white border border-[#E4E7EF] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 dm-animate-in">
            <div className="flex items-center justify-between border-b border-[#E4E7EF] pb-3">
              <div className="flex items-center gap-2.5">
                <Avatar src={packagePickerCoach.avatar} name={isRtl ? packagePickerCoach.nameAr : packagePickerCoach.name} size="md" verified />
                <div>
                  <h4 className="font-extrabold text-sm text-[#0A1230]">
                    {isRtl ? 'اختر باقة التدريب مع الكابتن' : 'Choose Your Package with Coach'}
                  </h4>
                  <p className="text-[11px] text-[#5F6582]">
                    {isRtl ? packagePickerCoach.nameAr : packagePickerCoach.name} ·{' '}
                    {packagePickerCoach.vehicleModel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                onClick={() => setPackagePickerCoach(null)}
                className="w-8 h-8 rounded-full bg-[#F6F7FA] text-[#5F6582] hover:text-[#0A1230] flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5">
              {activePackagesList.map((pkg) => {
                const picked = (pickerSelectedPackageId || lowestPackage.id) === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setPickerSelectedPackageId(pkg.id)}
                    className={`w-full text-start p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      picked
                        ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/20'
                        : 'bg-[#F6F7FA] border-[#E4E7EF] hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-[#0A1230]">
                          {isRtl ? pkg.titleAr : pkg.title}
                        </span>
                        {pkg.isRecommended && (
                          <span className="text-[10px] font-extrabold text-[#0044FC]">
                            ★ {isRtl ? 'الأكثر طلباً' : 'Popular'}
                          </span>
                        )}
                      </div>
                      {(() => {
                        const pickerDur = resolveSessionDurationMinutes(packagePickerCoach);
                        const pickerLessons = calculatePackageSessionsCount(pkg.hours, pickerDur);
                        return (
                          <span className="text-[11px] text-[#5F6582] block mt-0.5 tabular-nums">
                            {pkg.hours} {isRtl ? 'ساعة عملية' : 'hrs'} · {pickerLessons}{' '}
                            {isRtl ? 'حصص' : 'lessons'} ·{' '}
                            {formatSessionDurationLabel(pickerDur, isRtl, true)}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="text-end shrink-0">
                      <span className="font-mono tabular-nums font-black text-sm text-[#0044FC] block">
                        {resolveCustomerDisplayPrice({
                          pkg,
                          coach: packagePickerCoach,
                          mode: pricingDisplayMode,
                        }).toLocaleString()}{' '}
                        {isRtl ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#E4E7EF]">
              <button
                type="button"
                onClick={() => setPackagePickerCoach(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F0F2F7] text-[#3D4466] font-bold text-xs cursor-pointer"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="confirm-picked-package-btn"
                onClick={() => {
                  const baseChosen =
                    activePackagesList.find((p) => p.id === (pickerSelectedPackageId || lowestPackage.id)) ||
                    lowestPackage;
                  const coach = packagePickerCoach;
                  const chosen = {
                    ...baseChosen,
                    priceEgp: resolveCustomerDisplayPrice({
                      pkg: baseChosen,
                      coach,
                      mode: pricingDisplayMode,
                    }),
                  };
                  const matchRef =
                    pendingCenterRequestMatch && pendingCenterRequestMatch.driverId === coach.id
                      ? pendingCenterRequestMatch
                      : undefined;
                  setSelectedPackage(chosen);
                  setPackagePickerCoach(null);
                  setPendingCenterRequestMatch(null);
                  const fallbackKickoff = resolveChosenKickoffSlot(coach);
                  purchasePackagePass(
                    coach,
                    chosen,
                    'rolling_session',
                    matchRef ? { date: matchRef.date, time: matchRef.timeSlot } : fallbackKickoff,
                    matchRef
                  );
                }}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs cursor-pointer shadow-sm dm-press"
              >
                {(() => {
                  const chosen =
                    activePackagesList.find((p) => p.id === (pickerSelectedPackageId || lowestPackage.id)) ||
                    lowestPackage;
                  const displayEgp = resolveCustomerDisplayPrice({
                    pkg: chosen,
                    coach: packagePickerCoach,
                    mode: pricingDisplayMode,
                  });
                  return isRtl
                    ? `متابعة السداد (${displayEgp.toLocaleString()} ج.م)`
                    : `Continue to Checkout (${displayEgp.toLocaleString()} EGP)`;
                })()}
              </button>
            </div>
          </div>
        </div>
      )}

      <ReelsFeedModal
        isOpen={showReelsFeed}
        isRtl={isRtl}
        instructors={activeVerifiedInstructors}
        onClose={() => setShowReelsFeed(false)}
        onBookCoach={(coach) => {
          setJourneyTarget({ instructor: coach, step: 'coach' });
        }}
        onExploreCoaches={() => setActiveTab('coaches')}
      />

      {/* Nearby Instructors GPS Map View Modal */}
      {showNearbyMapModal && (
        <div
          data-testid="nearby-instructors-map-modal"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0A1230]/75 backdrop-blur-xs overflow-y-auto"
        >
          <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-3xl shadow-2xl bg-white border border-[#E4E7EF]">
            <NearbyInstructorsMapView
              instructors={activeVerifiedInstructors}
              isRtl={isRtl}
              isModal={true}
              onClose={() => setShowNearbyMapModal(false)}
              onBookInstructor={(inst) => {
                setShowNearbyMapModal(false);
                setJourneyTarget({ instructor: inst, step: 'coach' });
              }}
              onViewMediaProfile={(inst) => {
                setShowNearbyMapModal(false);
                setMediaModalInitialTab('reels');
                setMediaModalInitialReel(null);
                setSelectedMediaCoach(inst);
              }}
              onOpenChatWithInstructor={() => {
                setShowNearbyMapModal(false);
                setShowChatModal(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Emergency Roadside SOS Modal */}
      <EmergencySosModal
        isOpen={showSosModal}
        onClose={() => setShowSosModal(false)}
        instructorName={activeSession?.instructorName || packagePass?.instructorName}
        instructorPhone={packagePass?.instructorPhone}
        isRtl={isRtl}
      />

      {/* Certified Skill Passport Modal */}
      <Modal
        isOpen={showSkillPassportModal}
        onClose={() => setShowSkillPassportModal(false)}
        title={isRtl ? 'جواز المهارات الرقمي المعتمد' : 'Certified Driving Skill Passport'}
        subtitle={isRtl ? 'شهادة تقدم وتقييم المهارات الموثقة' : 'Verified practical skill assessment record'}
        icon={<Award className="w-4 h-4" />}
        maxWidth="lg"
      >
        <SkillPassportView />
      </Modal>

      {/* Progress & Roadmap Modal (opened from Dashboard Progress tile) */}
      <Modal
        isOpen={showProgressModal}
        onClose={() => setShowProgressModal(false)}
        title={isRtl ? 'تقدمي وخريطة التعلم' : 'Progress & Roadmap'}
        subtitle={isRtl ? 'سجل الساعات العملية والمهارات المتقنة' : 'Practical hours, roadmap & Moroor readiness'}
        icon={<TrendingUp className="w-4 h-4" />}
        maxWidth="lg"
      >
        <StudentProgressDashboard
          onOpenCalendar={(sessionNum) => {
            setShowProgressModal(false);
            setSelectedCalendarSessionNum(sessionNum);
            setShowCalendarModal(true);
          }}
          onOpenBookingTab={() => {
            setShowProgressModal(false);
            setActiveTab('coaches');
          }}
          onOpenSkillPassport={() => {
            setShowProgressModal(false);
            setShowSkillPassportModal(true);
          }}
          onRateLesson={(sessNum) => {
            setShowProgressModal(false);
            const coachObj =
              instructors.find((i) => i.id === packagePass?.instructorId) ||
              ({
                id: packagePass?.instructorId,
                name: packagePass?.instructorName,
                nameAr: packagePass?.instructorNameAr,
                avatar: packagePass?.instructorAvatar,
              } as Instructor);
            setSelectedRatingCoach(coachObj);
            setSelectedRatingSessionNum(sessNum);
            setShowRatingModal(true);
          }}
        />
      </Modal>

      {/* Booking Confirmation Modal */}
      <BookingConfirmation
        isOpen={Boolean(bookingConfirmationTarget)}
        onClose={() => setBookingConfirmationTarget(null)}
        instructor={bookingConfirmationTarget?.instructor || null}
        selectedDate={bookingConfirmationTarget?.date || ''}
        selectedTimeSlot={bookingConfirmationTarget?.timeSlot || ''}
        selectedShiftId={bookingConfirmationTarget?.shiftId}
        packages={activePackagesList}
        initialPackage={selectedPackage || lowestPackage}
        pricingDisplayMode={pricingDisplayMode}
        pickupArea={isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}
        studentCoordinates={studentCoords}
        initialSelectedPoint={bookingConfirmationTarget?.selectedPoint}
        isRtl={isRtl}
        onConfirmBooking={({
          instructor,
          pkg,
          date,
          timeSlot,
          strategy,
          selectedPoint,
          pickupCoordinates,
        }) => {
          const baseMatchRef = bookingConfirmationTarget?.centerRequestMatch;
          const matchRef = baseMatchRef
            ? {
                ...baseMatchRef,
                selectedPoint: selectedPoint || baseMatchRef.selectedPoint,
                pickupCoordinates: pickupCoordinates || baseMatchRef.pickupCoordinates,
              }
            : undefined;
          if (!matchRef) {
            activeCustomTimeRequests
              .filter((r) => ['pending', 'accepted', 'awaiting_driver_selection'].includes(r.status))
              .forEach((r) => {
                ApiService.updateCenterBookingStatus(
                  r.id,
                  'cancelled',
                  'Student selected an immediately available coach',
                  'student'
                ).then(() => refreshCenterEcosystem());
              });
          }
          setSelectedPackage(pkg);
          setBookingConfirmationTarget(null);
          setPendingCenterRequestMatch(null);
          purchasePackagePass(
            instructor,
            pkg,
            strategy,
            { date, time: timeSlot },
            matchRef,
            { selectedPoint, pickupCoordinates }
          );
        }}
      />

      {/* Multi-Step Prototype Coach Profile -> Package -> Slot -> Review Journey */}
      <CoachBookingJourneyModal
        isOpen={Boolean(journeyTarget)}
        instructor={journeyTarget?.instructor || null}
        isRtl={isRtl}
        isMyCoach={Boolean(
          journeyTarget?.instructor &&
            packagePass?.instructorId === journeyTarget.instructor.id
        )}
        packages={resolveCoachPackages(journeyTarget?.instructor, activePackagesList)}
        initialPackage={
          resolveCoachPackages(journeyTarget?.instructor, activePackagesList)[0] ||
          selectedPackage ||
          lowestPackage
        }
        pricingDisplayMode={pricingDisplayMode}
        pickupArea={isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}
        studentCoordinates={studentCoords}
        initialStep={journeyTarget?.step || 'coach'}
        initialDate={journeyTarget?.date}
        initialTimeSlot={journeyTarget?.timeSlot}
        initialShiftId={journeyTarget?.shiftId}
        onClose={() => setJourneyTarget(null)}
        onOpenMedia={(coach, tab) => {
          setSelectedMediaCoach(coach);
          setMediaModalInitialTab(tab || 'reels');
          setMediaModalInitialReel(null);
        }}
        onOpenReviews={(coach) => {
          setSelectedReviewsCoach(coach);
          setShowReviewsModal(true);
        }}
        onProceedToPayment={({
          instructor,
          pkg,
          date,
          timeSlot,
          strategy,
          selectedPoint,
          pickupCoordinates,
        }) => {
          activeCustomTimeRequests
            .filter((r) => ['pending', 'accepted', 'awaiting_driver_selection'].includes(r.status))
            .forEach((r) => {
              ApiService.updateCenterBookingStatus(
                r.id,
                'cancelled',
                'Student selected an immediately available coach',
                'student'
              ).then(() => refreshCenterEcosystem());
            });
          setSelectedPackage(pkg);
          setJourneyTarget(null);
          setPendingCenterRequestMatch(null);
          purchasePackagePass(
            instructor,
            pkg,
            strategy,
            { date, time: timeSlot },
            undefined,
            { selectedPoint, pickupCoordinates }
          );
        }}
      />

      {/* Prototype-Matched Notifications Overlay (scr.notifications) */}
      <DrevoNotificationsOverlay
        isOpen={showNotificationsDrawer}
        onClose={() => setShowNotificationsDrawer(false)}
        roleFilter="student"
        onOpenCoachOrSession={() => {
          setShowNotificationsDrawer(false);
          setActiveTab(hasSelectedInstructor ? 'lessons' : 'coaches');
        }}
      />

      {/* Coaches Filters Bottom Sheet (Prototype shf.filter) */}
      {showFiltersSheet && (
        <div
          data-testid="coaches-filters-sheet"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-[#0A1230]/45 flex flex-col justify-end sm:items-center sm:justify-center p-0 sm:p-4"
          onClick={() => setShowFiltersSheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 max-h-[86vh] overflow-y-auto shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-[#C9CEDB] mx-auto -mt-1 sm:hidden" />

            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[20px] font-extrabold text-[#0A1230]">
                {isRtl ? 'تصفية المدربين' : 'Filters'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFiltersSheet(false)}
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Area pills (multi-area toggle) */}
            <div className="space-y-2">
              <span className="text-[13px] font-bold text-[#0A1230] block">
                {isRtl ? 'مناطق التدريب' : 'Training areas'}
              </span>
              <div className="flex flex-wrap gap-2">
                {CANONICAL_EGYPT_REGIONS.map((reg) => {
                  const selected = doesAreaMatch([reg.en, reg.ar], [studentProfile.area, studentProfile.areaAr]);
                  return (
                    <button
                      key={reg.key}
                      type="button"
                      onClick={() => {
                        const currentList = CANONICAL_EGYPT_REGIONS.filter((r) =>
                          doesAreaMatch([r.en, r.ar], [studentProfile.area, studentProfile.areaAr])
                        ).map((r) => r.en);
                        const exists = currentList.includes(reg.en);
                        const nextList = exists
                          ? currentList.length > 1
                            ? currentList.filter((item) => item !== reg.en)
                            : currentList
                          : [...currentList, reg.en];
                        const resolved = resolveAreaBilingualLabels(nextList.join(', '));
                        const updated = {
                          ...studentProfile,
                          area: resolved.en,
                          areaAr: resolved.ar,
                          areas: nextList,
                          areasAr: nextList.map((a) => resolveAreaBilingualLabels(a).ar),
                        };
                        setStudentProfile(updated);
                        ApiService.saveStudent({ id: studentProfile.id, ...updated }).catch(() => {});
                      }}
                      className={`min-h-[40px] px-3.5 rounded-full text-[13px] font-bold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                      }`}
                    >
                      {isRtl ? reg.ar : reg.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preferred Date Strip */}
            <div className="space-y-2">
              <span className="text-[13px] font-bold text-[#0A1230] block">
                {isRtl ? 'اليوم المفضل' : 'Preferred day'}
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  data-testid="coaches-day-filter-all"
                  onClick={() => updateBookingPreferences({ selectedDateIso: 'all' })}
                  className={`min-h-[40px] px-4 rounded-full text-[13px] font-bold border shrink-0 cursor-pointer ${
                    selectedDateIso === 'all'
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                  }`}
                >
                  {isRtl ? 'أي يوم' : 'Any day'}
                </button>
                {upcomingDates.slice(0, 7).map((d) => {
                  const active = selectedDateIso === d.isoDate;
                  return (
                    <button
                      key={d.isoDate}
                      type="button"
                      data-testid={`coaches-day-filter-${d.isoDate}`}
                      onClick={() => updateBookingPreferences({ selectedDateIso: d.isoDate })}
                      className={`min-h-[40px] px-3.5 rounded-full text-[13px] font-bold border shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                      }`}
                    >
                      {isRtl ? d.displayLabelAr : d.displayLabelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preferred Time / Shift */}
            <div className="space-y-2">
              <span className="text-[13px] font-bold text-[#0A1230] block">
                {isRtl ? 'الوقت المفضل' : 'Preferred time'}
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', en: 'Any time', ar: 'أي وقت' },
                    { id: 'morning', en: 'Morning (8am–4pm)', ar: 'صباحاً (٨ص–٤م)' },
                    { id: 'evening', en: 'Afternoon (4pm–12am)', ar: 'مساءً (٤م–١٢ص)' },
                    { id: 'night', en: 'Night (12am–8am)', ar: 'ليلاً (١٢ص–٨ص)' },
                  ] as const
                ).map((sh) => {
                  const active = selectedShift === sh.id;
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      data-testid={`coaches-time-filter-${sh.id}`}
                      onClick={() => updateBookingPreferences({ selectedShift: sh.id })}
                      className={`min-h-[40px] px-3.5 rounded-full text-[13px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                      }`}
                    >
                      {isRtl ? sh.ar : sh.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Transmission (Gear) */}
            <div className="space-y-2">
              <span className="text-[13px] font-bold text-[#0A1230] block">
                {isRtl ? 'ناقل الحركة' : 'Gear'}
              </span>
              <div className="flex gap-2">
                {(['automatic', 'manual'] as const).map((tr) => {
                  const active = studentProfile.transmission === tr;
                  return (
                    <button
                      key={tr}
                      type="button"
                      onClick={() => {
                        const updated = { ...studentProfile, transmission: tr };
                        setStudentProfile(updated);
                        ApiService.saveStudent({ id: studentProfile.id, ...updated }).catch(() => {});
                      }}
                      className={`min-h-[40px] px-4 rounded-full text-[13px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                      }`}
                    >
                      {tr === 'automatic' ? (isRtl ? 'أوتوماتيك' : 'Automatic') : isRtl ? 'مانيوال' : 'Manual'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Coach Gender Preference */}
            <div className="space-y-2">
              <span className="text-[13px] font-bold text-[#0A1230] block">
                {isRtl ? 'تفضيل نوع المدرب' : 'Coach gender'}
              </span>
              <div className="flex gap-2">
                {(['all', 'female', 'male'] as const).map((g) => {
                  const active = filterGender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateBookingPreferences({ genderFilter: g })}
                      className={`min-h-[40px] px-4 rounded-full text-[13px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:border-[#0044FC]/50'
                      }`}
                    >
                      {g === 'all' ? (isRtl ? 'الكل' : 'All') : g === 'female' ? (isRtl ? 'مدربة سيدة' : 'Female') : isRtl ? 'مدرب رجل' : 'Male'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() => setShowFiltersSheet(false)}
                className="w-full h-[52px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] cursor-pointer yd-press"
              >
                {isRtl ? `عرض ${rankedMatches.length} مدرب` : `Show ${rankedMatches.length} coaches`}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetBookingPreferences();
                  setShowFiltersSheet(false);
                }}
                className="w-full h-11 rounded-[14px] text-[14px] font-bold text-[#0044FC] hover:bg-[#EBF0FF] cursor-pointer"
              >
                {isRtl ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spotlight Walkthrough Guide Overlay (Prototype gd) */}
      {showSpotlightGuide && (() => {
        const steps = [
          {
            titleEn: 'Start with a verified coach',
            titleAr: 'ابدأ مع مدرب معتمد',
            bodyEn: 'Tap Explore coaches to compare dual-control vehicles, ratings, and packages in your zone.',
            bodyAr: 'اضغط استكشف المدربين لمقارنة السيارات المجهزة، التقييمات والباقات المحمية بحماية الدفع.',
            ctaEn: 'Next',
            ctaAr: 'التالي',
          },
          {
            titleEn: 'Watch theory videos & signs',
            titleAr: 'شاهد شروحات النظري والإشارات',
            bodyEn: 'Prepare for the Moroor exam with engine-bay walkthroughs, warning lights guides, and timed mock exams.',
            bodyAr: 'جهّز لاختبار المرور بفيديوهات الأعطال، علامات الطريق والاختبارات التجريبية.',
            ctaEn: 'Next',
            ctaAr: 'التالي',
          },
          {
            titleEn: 'Track your lessons',
            titleAr: 'تابع حصصك',
            bodyEn: 'Every lesson opens in Lessons, with pickup chat and location sharing.',
            bodyAr: 'كل حصة تُدار من تبويب الحصص بمحادثة نقطة اللقاء ورادار التحقق وصرف آمن للمستحقات.',
            ctaEn: 'Finish tour',
            ctaAr: 'إنهاء الجولة',
          },
        ];
        const current = steps[guideStep] || steps[0];
        const isLast = guideStep >= steps.length - 1;
        return (
          <div
            data-testid="drevo-spotlight-guide"
            dir={isRtl ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-50 bg-[#0A1230]/65 flex items-center justify-center p-5"
          >
            <div className="w-full max-w-sm bg-white rounded-[24px] p-5 yd-card-shadow space-y-4 border border-[#E4E7EF]">
              <div className="flex items-center justify-between">
                <span className="h-7 px-3 rounded-full bg-[#EBF0FF] text-[#0044FC] text-[12px] font-bold inline-flex items-center">
                  {isRtl ? `خطوة ${guideStep + 1} من ${steps.length}` : `Step ${guideStep + 1} of ${steps.length}`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSpotlightGuide(false)}
                  className="text-[13px] font-bold text-[#5F6582] hover:text-[#0A1230] cursor-pointer"
                >
                  {isRtl ? 'تخطي' : 'Skip'}
                </button>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[19px] font-extrabold text-[#0A1230]">
                  {isRtl ? current.titleAr : current.titleEn}
                </h3>
                <p className="text-[14px] leading-[21px] text-[#3D4466]">
                  {isRtl ? current.bodyAr : current.bodyEn}
                </p>
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5">
                  {steps.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 rounded-full transition-all ${
                        idx === guideStep ? 'w-5 bg-[#0044FC]' : 'w-2 bg-[#D6E0FF]'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (isLast) {
                      setShowSpotlightGuide(false);
                    } else {
                      setGuideStep((s) => s + 1);
                    }
                  }}
                  className="h-11 px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-[14px] font-bold cursor-pointer yd-press"
                >
                  {isRtl ? current.ctaAr : current.ctaEn}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
