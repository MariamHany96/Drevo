import { SUPPORT_PHONE } from '../../core/config';
import { DrevoButton } from '../../components/UiControls';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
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
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Navigation,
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
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { useMobileNavigation } from '../../navigation/MobileNavigationContext';
import type {
  CenterBookingRequest,
  CenterPoint,
  CenterProposedDriver,
  Coordinates,
  Instructor,
  ShiftId,
  StudentPackageSessionCredit,
} from '../../core/types';
import { COURSE_PACKAGES } from '../../core/data/seedCatalog';
import {
  ApiService,
  submitBookingRequest,
  trackBookingRequestStatus,
} from '../../core/api/apiService';
import { doesInstructorMatchGenderPolicy } from '../../core/booking/genderFilter';
import {
  filterPackagesByRegion,
  resolveCustomerDisplayPrice,
} from '../../core/booking/pricingPolicy';
import { resolveCoachPackages } from '../../core/booking/centerPackages';
import {
  SHIFT_MAP,
  buildDateOptionFromIso,
  doesInstructorMatchDateAndShift,
  getUpcomingDates,
  getDriverAvailableShiftsForDay,
} from '../../core/booking/shiftSchedule';
import {
  CANONICAL_EGYPT_REGIONS,
  doesAreaMatch,
  resolveAreaBilingualLabels,
} from '../../core/booking/areaMatcher';
import {
  rankMatchingInstructors,
} from '../../core/booking/matchingAlgorithm';
import {
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { useStudentLocation } from '../../services/studentLocation';
import { getNativeLocation, openExternalUrl, triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_ASSETS,
  getYouTubeThumbnailUrl,
} from '../../assets/drevoAssets';
import {
  Avatar,
  CobaltWaveHeader,
  DrevoLogo,
  DrevoModal,
  getTopSafeOffset,
} from '../../components';
import { NotificationsSheet } from '../notifications/NotificationsSheet';
import {
  BookingConfirmation,
  BookingMeetingPointChatModal,
  CoachBookingJourneyModal,
  EmergencySosModal,
  PaymentHistoryWindow,
  InstructorMediaProfileModal,
  InstructorReviewsModal,
  InteractiveBookingCalendarModal,
  MultiSessionBookingModal,
  PrototypeBookNextSlotModal,
  PrototypeCenterRequestModal,
  PrototypeLessonScenarioModal,
  ReelsFeedModal,
  SkillPassportView,
  StudentCancelLessonModal,
  StudentProgressDashboard,
  StudentRatingModal,
  type LessonScenarioStep,
} from '../modals';
import { InstructorMediaSlider } from './InstructorMediaSlider';
import { NearbyInstructorsMapView } from './NearbyInstructorsMapView';
import { NoAvailabilityAlternativesCard } from './NoAvailabilityAlternativesCard';
import { PrototypeLearnScreen } from './PrototypeLearnScreen';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { translate } from '../../helpers/translate';

export interface StudentLearnHomeScreenProps {
  sectionTab?: 'home' | 'coaches' | 'lessons' | 'learn';
}

export const StudentLearnHomeScreen: React.FC<StudentLearnHomeScreenProps> = ({
  sectionTab = 'home',
}) => {
  const {
    studentProfile,
    setStudentProfile,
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
  } = useApp();

  const {
    setActiveTab,
    setShowAccountSheet,
    learnSegment,
    setLearnSegment,
    selectedLearnLessonId,
    setSelectedLearnLessonId,
    spotlightReplayCount,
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
  const [backendBrowseCoaches, setBackendBrowseCoaches] = useState<Instructor[] | null>(null);
  const [loadingBrowseCoaches, setLoadingBrowseCoaches] = useState<boolean>(false);
  const [coachesRefreshTick, setCoachesRefreshTick] = useState<number>(0);
  const [browseAreas, setBrowseAreas] = useState<string[] | 'all'>(() => {
    const rawTokens = [
      ...(Array.isArray(studentProfile.areas) ? studentProfile.areas : []),
      ...(studentProfile.area ? studentProfile.area.split(/[،,]+/) : []),
      ...(studentProfile.areaAr ? studentProfile.areaAr.split(/[،,]+/) : []),
    ]
      .map((s) => String(s || '').trim())
      .filter(Boolean);
    if (rawTokens.length === 0) return 'all';
    const matched = CANONICAL_EGYPT_REGIONS.filter((r) =>
      rawTokens.some((a) => doesAreaMatch([r.en, r.ar], [a]))
    ).map((r) => r.en);
    if (matched.length > 0) return matched;
    const split = studentProfile.area
      ? studentProfile.area
          .split(/[،,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    return split.length > 0 ? split : 'all';
  });
  const [failedHomeThumbIds, setFailedHomeThumbIds] = useState<Record<string, boolean>>({});

  // Modals & drawers
  const [showSkillPassportModal, setShowSkillPassportModal] = useState<boolean>(false);
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState<boolean>(false);
  const [packagePickerCoach, setPackagePickerCoach] = useState<Instructor | null>(null);
  const [pickerSelectedPackageId, setPickerSelectedPackageId] = useState<string>('');
  const [showBookingSlotDrawer, setShowBookingSlotDrawer] = useState<boolean>(false);
  const [slotDrawerMode, setSlotDrawerMode] = useState<'next' | 'reschedule'>('next');
  const [rescheduleSessionNumber, setRescheduleSessionNumber] = useState<number>(1);
  const [centerRequestModalMode, setCenterRequestModalMode] = useState<'form' | 'status' | null>(
    null
  );
  const [lessonScenarioTarget, setLessonScenarioTarget] = useState<{
    initialStep: LessonScenarioStep;
    passSession?: StudentPackageSessionCredit | null;
  } | null>(null);
  const [showCalendarModal, setShowCalendarModal] = useState<boolean>(false);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [cancelTargetPassSession, setCancelTargetPassSession] =
    useState<StudentPackageSessionCredit | null>(null);
  const [rescheduleTargetPassSession, setRescheduleTargetPassSession] =
    useState<StudentPackageSessionCredit | null>(null);
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [showRatingModal, setShowRatingModal] = useState<boolean>(false);
  const [showReviewsModal, setShowReviewsModal] = useState<boolean>(false);
  const [selectedReviewsCoach, setSelectedReviewsCoach] = useState<Instructor | null>(null);
  const [selectedRatingCoach, setSelectedRatingCoach] = useState<Instructor | null>(null);
  const [selectedRatingSessionNum, setSelectedRatingSessionNum] = useState<number | undefined>(
    undefined
  );
  const [sharingLiveLocation, setSharingLiveLocation] = useState<boolean>(false);
  const [liveLocationError, setLiveLocationError] = useState<string | null>(null);
  const [bookingSlotError, setBookingSlotError] = useState<string | null>(null);
  const [submittingNextSlot, setSubmittingNextSlot] = useState<boolean>(false);
  const [selectedMediaCoach, setSelectedMediaCoach] = useState<Instructor | null>(null);
  const [mediaModalInitialTab, setMediaModalInitialTab] = useState<'reels' | 'gallery' | 'about'>(
    'reels'
  );
  const [mediaModalInitialReel, setMediaModalInitialReel] = useState<any>(null);
  const [showNearbyMapModal, setShowNearbyMapModal] = useState<boolean>(false);
  const [showSosModal, setShowSosModal] = useState<boolean>(false);
  const [selectedCalendarCoach, setSelectedCalendarCoach] = useState<Instructor | null>(null);
  const [selectedCalendarSessionNum, setSelectedCalendarSessionNum] = useState<number | undefined>(
    undefined
  );
  const [showEscrowLedger, setShowEscrowLedger] = useState<boolean>(false);
  const [showMultiBooking, setShowMultiBooking] = useState<boolean>(false);
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const [selectedBookingDay, setSelectedBookingDay] = useState<string>(
    () => upcomingDates[1]?.displayLabelEn || 'Tomorrow'
  );
  const [selectedBookingTime, setSelectedBookingTime] = useState<string>('03:00 PM - 05:00 PM');
  const { selectedDateIso, selectedShift, genderFilter: filterGender } = bookingPreferences;
  const [showAllMatchingDrivers] = useState<boolean>(false);
  const [showAllCoachesBeyondProposed, setShowAllCoachesBeyondProposed] = useState<boolean>(false);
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

  useEffect(() => {
    if (spotlightReplayCount > 0) {
      setGuideStep(0);
      setShowSpotlightGuide(true);
    }
  }, [spotlightReplayCount]);

  const savedAreaList = useMemo(() => {
    const rawAreas = Array.isArray(studentProfile.areas)
      ? studentProfile.areas.map((s) => String(s || '').trim()).filter(Boolean)
      : [];
    const splitAreaEn = studentProfile.area
      ? studentProfile.area
          .split(/[،,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const splitAreaAr = studentProfile.areaAr
      ? studentProfile.areaAr
          .split(/[،,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const sourceTokens =
      splitAreaEn.length >= rawAreas.length && splitAreaEn.length > 0
        ? splitAreaEn
        : rawAreas.length > 0
        ? rawAreas
        : splitAreaAr;
    if (sourceTokens.length === 0) return [] as string[];
    const matched = CANONICAL_EGYPT_REGIONS.filter((r) =>
      sourceTokens.some((a) => doesAreaMatch([r.en, r.ar], [a]))
    ).map((r) => r.en);
    if (matched.length > 0) return matched;
    return sourceTokens;
  }, [studentProfile.areas, studentProfile.area, studentProfile.areaAr]);

  const savedAreaKey = savedAreaList.join('|');

  useEffect(() => {
    setBrowseAreas(savedAreaList.length > 0 ? savedAreaList : 'all');
  }, [savedAreaKey]);

  const selectedAreaEn =
    savedAreaList.length > 0
      ? savedAreaList.join(', ')
      : studentProfile.area?.trim() ||
        (Array.isArray(studentProfile.areas) ? studentProfile.areas.join(', ') : '');
  const selectedAreaAr = selectedAreaEn ? undefined : studentProfile.areaAr?.trim() || undefined;
  const selectedAreaDisplay = isRtl
    ? studentProfile.areaAr || selectedAreaEn
    : selectedAreaEn || studentProfile.areaAr;

  const instructorsSyncKey = useMemo(
    () =>
      instructors
        .map((i) => `${i.id}|${i.locationArea || ''}|${i.status || ''}|${i.verified ? 1 : 0}|${i.gender || ''}`)
        .sort()
        .join(';'),
    [instructors]
  );

  const isBrowseMatchingSavedArea = useMemo(() => {
    if (savedAreaList.length === 0) return browseAreas === 'all';
    if (browseAreas === 'all') return false;
    if (browseAreas.length !== savedAreaList.length) return false;
    const savedSet = new Set(savedAreaList);
    return browseAreas.every((a) => savedSet.has(a));
  }, [browseAreas, savedAreaList]);

  const orderedBrowseRegions = useMemo(() => {
    if (savedAreaList.length === 0) return CANONICAL_EGYPT_REGIONS;
    const savedSet = new Set(savedAreaList);
    return [
      ...CANONICAL_EGYPT_REGIONS.filter((r) => savedSet.has(r.en)),
      ...CANONICAL_EGYPT_REGIONS.filter((r) => !savedSet.has(r.en)),
    ];
  }, [savedAreaList]);

  const browseAreaDisplay = useMemo(() => {
    if (browseAreas === 'all') {
      return translate('common.ui_all_areas');
    }
    if (browseAreas.length === 0) {
      return translate('common.ui_all_areas');
    }
    return browseAreas
      .map((en) => {
        const reg = CANONICAL_EGYPT_REGIONS.find((r) => r.en === en);
        if (reg) return isRtl ? reg.ar : reg.en;
        const resolved = resolveAreaBilingualLabels(en);
        return isRtl ? resolved.ar : resolved.en;
      })
      .join(translate('common.ui_text_4'));
  }, [browseAreas, isRtl]);

  const browseAreasKey = browseAreas === 'all' ? '__all__' : browseAreas.join('|');

  const toggleBrowseArea = (regionEn: string) => {
    setBrowseAreas((prev) => {
      if (prev === 'all') return [regionEn];
      if (prev.includes(regionEn)) {
        const next = prev.filter((item) => item !== regionEn);
        return next.length > 0 ? next : 'all';
      }
      return [...prev, regionEn];
    });
  };

  useEffect(() => {
    if (sectionTab === 'coaches' || sectionTab === 'home') {
      setCoachesRefreshTick((t) => t + 1);
    }
  }, [sectionTab]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: string) => {
      if (nextState === 'active') {
        setCoachesRefreshTick((t) => t + 1);
      }
    });
    return () => {
      sub.remove();
    };
  }, []);

  useEffect(() => {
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

  useEffect(() => {
    if (isBrowseMatchingSavedArea) {
      setBackendBrowseCoaches(backendAreaCoaches);
      setLoadingBrowseCoaches(false);
      return;
    }
    let active = true;
    setLoadingBrowseCoaches(true);
    const areaQuery = browseAreas === 'all' || browseAreas.length === 0 ? 'all' : browseAreas.join(',');
    ApiService.getInstructors({
      areas: areaQuery,
      audience: 'student',
      studentGender: studentProfile.gender || undefined,
      instructorGender: filterGender !== 'all' ? filterGender : undefined,
    })
      .then((res) => {
        if (!active) return;
        setBackendBrowseCoaches(Array.isArray(res) ? res : []);
      })
      .catch(() => {
        if (active) setBackendBrowseCoaches([]);
      })
      .finally(() => {
        if (active) setLoadingBrowseCoaches(false);
      });
    return () => {
      active = false;
    };
  }, [
    isBrowseMatchingSavedArea,
    backendAreaCoaches,
    browseAreasKey,
    studentProfile.gender,
    filterGender,
    instructorsSyncKey,
    coachesRefreshTick,
  ]);

  useEffect(() => {
    let active = true;
    const recAreas =
      isBrowseMatchingSavedArea
        ? selectedAreaEn || undefined
        : browseAreas === 'all' || browseAreas.length === 0
        ? undefined
        : browseAreas.join(',');
    ApiService.getRecommendations({
      area: isBrowseMatchingSavedArea ? selectedAreaEn || undefined : undefined,
      areaAr: isBrowseMatchingSavedArea ? selectedAreaAr || undefined : undefined,
      areas: !isBrowseMatchingSavedArea ? recAreas : undefined,
      studentId: isBrowseMatchingSavedArea ? studentProfile.id || undefined : undefined,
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
  }, [
    isBrowseMatchingSavedArea,
    browseAreasKey,
    selectedAreaEn,
    selectedAreaAr,
    studentProfile.id,
    studentProfile.transmission,
    studentProfile.gender,
    selectedShift,
    filterGender,
    instructors.length,
  ]);

  const activeRegion = selectedAreaEn;
  const activePackagesList = useMemo(
    () =>
      filterPackagesByRegion(
        packages && packages.length > 0 ? packages : COURSE_PACKAGES,
        activeRegion
      ),
    [packages, activeRegion]
  );

  const lowestPackage = activePackagesList[0] || COURSE_PACKAGES[0];

  const activeVerifiedInstructors = backendAreaCoaches ?? [];
  const browseVerifiedInstructors = isBrowseMatchingSavedArea
    ? activeVerifiedInstructors
    : backendBrowseCoaches ?? [];

  const scopedRecommendedIds = useMemo(() => {
    const validIds = new Set(browseVerifiedInstructors.map((i) => i.id));
    const scoped = new Set<string>();
    recommendedCoachIds.forEach((id) => {
      if (validIds.has(id)) scoped.add(id);
    });
    return scoped;
  }, [browseVerifiedInstructors, recommendedCoachIds]);

  const localApprovedCenters = useMemo(
    () =>
      trainingCenters.filter(
        (c) =>
          c.status === 'approved' &&
          doesAreaMatch(
            [c.locationArea, c.locationAreaAr, ...(c.serviceAreas || [])],
            [selectedAreaEn, selectedAreaAr]
          )
      ),
    [trainingCenters, selectedAreaEn, selectedAreaAr]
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

  const dashboardDisplayCoaches = useMemo(() => {
    if (!hasActiveFilter) return activeVerifiedInstructors;
    return activeVerifiedInstructors.filter((inst) => {
      if (
        !doesInstructorMatchGenderPolicy(
          inst,
          studentProfile.gender,
          filterGender
        )
      ) {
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

  const browseDisplayCoaches = useMemo(() => {
    if (!hasActiveFilter) return browseVerifiedInstructors;
    return browseVerifiedInstructors.filter((inst) => {
      if (
        !doesInstructorMatchGenderPolicy(
          inst,
          studentProfile.gender,
          filterGender
        )
      ) {
        return false;
      }
      return doesInstructorMatchDateAndShift(inst, selectedDateOption, selectedShift);
    });
  }, [
    hasActiveFilter,
    browseVerifiedInstructors,
    studentProfile.gender,
    filterGender,
    selectedDateOption,
    selectedShift,
  ]);

  const TOP_MATCH_LIMIT = 6;

  const dashboardRankedMatches = useMemo(() => {
    return rankMatchingInstructors(dashboardDisplayCoaches, {
      preferredArea: studentProfile.area || '',
      preferredTransmission: studentProfile.transmission || 'automatic',
      selectedDateOption,
      selectedShift,
    });
  }, [
    dashboardDisplayCoaches,
    studentProfile.area,
    studentProfile.transmission,
    selectedDateOption,
    selectedShift,
  ]);

  const rankedMatches = useMemo(() => {
    const preferredAreaForRank =
      browseAreas === 'all' ? '' : browseAreas.join(', ') || studentProfile.area || '';
    const base = rankMatchingInstructors(browseDisplayCoaches, {
      preferredArea: preferredAreaForRank,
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
    browseDisplayCoaches,
    browseAreas,
    studentProfile.area,
    studentProfile.transmission,
    selectedDateOption,
    selectedShift,
    coachesSearchQuery,
  ]);

  const visibleRankedMatches = useMemo(
    () =>
      showAllMatchingDrivers
        ? dashboardRankedMatches
        : dashboardRankedMatches.slice(0, TOP_MATCH_LIMIT),
    [dashboardRankedMatches, showAllMatchingDrivers]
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

    const currentStudentId = String(studentProfile.id || '').trim();
    const currentPhoneDigits = String(studentProfile.phone || '').replace(/\D/g, '').slice(-10);
    if (!currentStudentId && currentPhoneDigits.length < 8) {
      return [];
    }

    const filtered = (centerRequests || []).filter((r) => {
      if (r.status === 'cancelled' || r.status === 'completed' || r.status === 'claimed_by_other') {
        return false;
      }
      const reqStudentId = String(r.studentId || '').trim();
      const reqPhoneDigits = String(r.studentPhone || '').replace(/\D/g, '').slice(-10);
      const matchesByPhone =
        currentPhoneDigits.length >= 8 &&
        reqPhoneDigits.length >= 8 &&
        reqPhoneDigits === currentPhoneDigits;
      const matchesById =
        Boolean(currentStudentId) &&
        Boolean(reqStudentId) &&
        reqStudentId === currentStudentId;
      if (!matchesByPhone && !matchesById) {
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
  }, [centerRequests, studentProfile.id, studentProfile.phone, studentProfile.area, studentProfile.areaAr]);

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
      const requestedPkgId = typeof payload === 'object' ? payload?.packageId : undefined;
      const chosenPkg =
        (requestedPkgId ? activePackagesList.find((p) => p.id === requestedPkgId) : null) ||
        selectedPackage ||
        lowestPackage;
      const requestedDateIso = typeof payload === 'object' ? payload?.preferredDateIso : undefined;
      const dateOpt =
        (requestedDateIso ? buildDateOptionFromIso(requestedDateIso) : null) || selectedDateOption;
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
        studentId: studentProfile.id || studentProfile.phone,
        studentName: studentProfile.name || (translate('common.ui_drevo_learner')),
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
        setCenterRequestModalMode((prev) => (prev !== null ? 'status' : prev));
        const totalTargets =
          res.totalTargets ??
          ((res.dispatchedCenterCount ?? 0) + (res.dispatchedDriverCount ?? 0) || 1);
        setShowBookingSuccessToast(
          translate('common.ui_coach_request_sent_in_your_area_the_first_availa', { value0: (isRtl) ? String(totalTargets) : '' })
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
      drv.videoReels && drv.videoReels.length > 0 ? drv.videoReels : existing?.videoReels;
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
          drv.sessionDurationMinutes ?? req.sessionDurationMinutes ?? existing.sessionDurationMinutes,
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
      locationArea:
        drv.locationArea || req.locationArea || studentProfile.area || 'New Cairo & 5th Settlement',
      locationAreaAr:
        drv.locationAreaAr ||
        req.locationAreaAr ||
        studentProfile.areaAr ||
        'القاهرة الجديدة والتجمع الخامس',
      hourlyRateEgp: drv.hourlyRateEgp || 350,
      bio: drv.bio || '',
      bioAr: drv.bioAr || '',
      verified: true,
      status: 'active',
      badges:
        drv.badges && drv.badges.length > 0 ? drv.badges : ['Verified Coach', 'Dual-Control Car'],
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
      points: drv.points && drv.points.length > 0 ? drv.points : req.centerPoints,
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

    const slotDate =
      chosenSlot?.date || req.preferredDate || upcomingDates[1]?.displayLabelEn || 'Tomorrow';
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
      const res = await ApiService.shareSessionLiveLocation(sessionId, {
        lat: coords.lat,
        lng: coords.lng,
      });
      if (!res.success) {
        const msg =
          (isRtl ? res.errorAr : res.error) ||
          (translate('common.ui_failed_to_share_live_location'));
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
        translate('common.ui_live_gps_location_value0_value1_shared_with_your', { value0: String(coords.lat.toFixed(4)), value1: String(coords.lng.toFixed(4)) })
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
            (translate('common.ui_could_not_schedule_this_slot'))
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
            (translate('common.ui_rescheduling_closes_6_hours_before_lesson_start'))
        );
        return;
      }
      setShowBookingSlotDrawer(false);
      setSlotDrawerMode('next');
      setRescheduleTargetPassSession(null);
      setLessonScenarioTarget(null);
      await refreshAllDataFromDb();
      setShowBookingSuccessToast(
        translate('common.ui_reschedule_request_for_value0_value1_sent_to_you', { value0: String(targetDate), value1: String(targetTime) })
      );
    } catch (err: any) {
      setBookingSlotError(
        (isRtl ? err?.errorAr : err?.error) ||
          (translate('common.ui_could_not_submit_reschedule_request'))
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

  // Live banners block
  const liveBannersBlock = (
    <View style={styles.bannersStack}>
      {latestUnreadPickupAlert && (
        <View style={styles.pickupAlertBanner}>
          <View style={[styles.pickupAlertTop, rtlRow(isRtl)]}>
            <View style={styles.pickupAlertIcon}>
              <BellRing size={16} color="#FFFFFF" />
            </View>
            <View style={styles.pickupAlertTextCol}>
              <Text style={[styles.pickupAlertEyebrow, rtlText(isRtl)]}>
                {latestUnreadPickupAlert.eventType === 'chat_message'
                  ? translate('common.ui_new_chat_message')
                  : translate('common.ui_live_request_update')}
              </Text>
              <Text style={[styles.pickupAlertTitle, rtlText(isRtl)]}>
                {isRtl ? latestUnreadPickupAlert.titleAr : latestUnreadPickupAlert.titleEn}
              </Text>
              <Text style={[styles.pickupAlertMsg, rtlText(isRtl)]}>
                {isRtl ? latestUnreadPickupAlert.messageAr : latestUnreadPickupAlert.messageEn}
              </Text>
            </View>
          </View>

          <View style={[styles.pickupAlertBtns, rtlRow(isRtl)]}>
            {latestUnreadPickupAlert.eventType === 'chat_message' && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => {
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
                      (translate('common.ui_booking_coordinator')),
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
                style={[styles.alertPrimaryBtn, rtlRow(isRtl)]}
              >
                <MessageCircle size={13} color="#FFFFFF" />
                <Text style={styles.alertPrimaryBtnText}>
                  {translate('common.ui_open_chat')}
                </Text>
              </TouchableOpacity>
            )}

            {(latestUnreadPickupAlert.eventType === 'request_accepted' ||
              latestUnreadPickupAlert.eventType === 'drivers_proposed') && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => {
                  markNotificationRead(latestUnreadPickupAlert.id);
                  setCenterRequestModalMode('status');
                }}
                style={styles.alertPrimaryBtn}
              >
                <Text style={styles.alertPrimaryBtnText}>
                  {translate('common.ui_view_request')}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => markNotificationRead(latestUnreadPickupAlert.id)}
              style={styles.alertOutlineBtn}
            >
              <Text style={styles.alertOutlineBtnText}>
                {translate('common.ui_got_it_2')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      
    </View>
  );

  // Support Hotline Banner (19822)
  const supportBannerBlock = SUPPORT_PHONE ? (
    <DrevoButton variant="secondary" isRtl={isRtl} onPress={() => void openExternalUrl(`tel:${SUPPORT_PHONE}`)}>
      {`${translate('common.ui_call_support')} ${SUPPORT_PHONE}`}
    </DrevoButton>
  ) : null;

  // Active Pass / Lesson HUD (Used in Lessons Tab)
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
        const word = dateStr.split(',')[0]?.split(' ')[0]?.slice(0, 3) || (translate('common.ui_day_2'));
        if (dayNumMatch) {
          return { dow: word, num: dayNumMatch[1] };
        }
      }
      return {
        dow: translate('common.ui_lesson_2'),
        num: String(fallbackNum || 1),
      };
    };

    const getStatusBadgeMeta = (status: string) => {
      if (status === 'completed') {
        return {
          label: translate('common.ui_completed_2'),
          bg: DREVO_COLORS.emeraldSoft,
          fg: DREVO_COLORS.emerald,
          dbg: DREVO_COLORS.emeraldSoft,
          dfg: DREVO_COLORS.emerald,
        };
      }
      if (status === 'cancelled') {
        return {
          label: translate('common.ui_cancelled'),
          bg: DREVO_COLORS.crimsonSoft,
          fg: DREVO_COLORS.crimson,
          dbg: DREVO_COLORS.crimsonSoft,
          dfg: DREVO_COLORS.crimson,
        };
      }
      if (status === 'requested' || status === 'reschedule_requested') {
        return {
          label: translate('common.ui_awaiting_coach_2'),
          bg: DREVO_COLORS.amberSoft,
          fg: DREVO_COLORS.amberTextDeep,
          dbg: DREVO_COLORS.cobaltSoft,
          dfg: DREVO_COLORS.cobalt,
        };
      }
      return {
        label: translate('common.ui_confirmed'),
        bg: DREVO_COLORS.emeraldSoft,
        fg: DREVO_COLORS.emerald,
        dbg: DREVO_COLORS.cobalt,
        dfg: '#FFFFFF',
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
              : s.scheduledDate || (translate('common.ui_tomorrow'));
            const effectiveTime = useActive
              ? activeSession.timeSlot || activeSession.time
              : s.scheduledTime || '10:00 AM - 12:00 PM';
            lessonRows.push({
              key: `up-${s.sessionNumber}`,
              sessionNumber: s.sessionNumber,
              title:
                (isRtl ? s.targetFocusAr || s.targetFocus : s.targetFocus) ||
                (translate('common.ui_practical_lesson_value0', { value0: String(s.sessionNumber) })),
              subtitle: translate('common.ui_lesson_value0_value1_value2', { value0: String(s.sessionNumber), value1: String(effectiveDate), value2: String(effectiveTime) }),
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
              (translate('common.ui_practical_driving_lesson')),
            subtitle: translate('common.ui_lesson_value0_value1_value2', { value0: String(activeSession.sessionNumber || 1), value1: String(activeSession.date), value2: String(activeSession.timeSlot || activeSession.time) }),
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
              (translate('common.ui_practical_lesson_value0', { value0: String(s.sessionNumber) })),
            subtitle: translate('common.ui_lesson_value0_value1_value2_2', { value0: String(s.sessionNumber), value1: (isRtl) ? String(s.scheduledDate || '') : String(s.scheduledDate ? ` · ${s.scheduledDate}` : ''), value2: (isRtl) ? String(s.scheduledTime ? `· ${s.scheduledTime}` : '') : String(s.scheduledTime ? ` · ${s.scheduledTime}` : '') }),
            dateStr: s.scheduledDate,
            status: s.status,
            passSession: s,
          });
        });
      }

      return (
        <View style={styles.hudRoot}>
          {/* Pass Summary Card */}
          <View style={[styles.passCard, DREVO_SHADOWS.card]}>
            <View style={[styles.passTopRow, rtlRow(isRtl)]}>
              <Avatar src={packagePass.instructorAvatar} name={coachDisplay} size="lg" verified />
              <View style={styles.passCoachMeta}>
                <Text style={[styles.passCoachName, rtlText(isRtl)]} numberOfLines={1}>
                  {coachDisplay}
                </Text>
                <Text style={[styles.passPkgName, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? packagePass.packageTitleAr : packagePass.packageTitle}
                </Text>
              </View>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setShowChatModal(true)}
                accessibilityLabel={translate('common.ui_chat_with_coach')}
                style={styles.passChatIconBtn}
              >
                <MessageCircle size={20} color={DREVO_COLORS.ink} />
              </TouchableOpacity>
            </View>

            <View style={styles.passProgressSection}>
              <View style={[styles.passProgressTextRow, rtlRow(isRtl)]}>
                <Text
                  style={[
                    styles.passHrsDone,
                    { fontVariant: ['tabular-nums'] as const },
                  ]}
                >
                  {translate('common.ui_value0_of_value1_hours_done', { value0: String(doneHrs), value1: String(totalHrs) })}
                </Text>
                <Text
                  style={[
                    styles.passLessonsLeft,
                    { fontVariant: ['tabular-nums'] as const },
                  ]}
                >
                  {translate('common.ui_value0_lessons_left', { value0: String(remainingSessionsCount) })}
                </Text>
              </View>

              <View style={styles.passProgressTrack}>
                <View
                  style={[
                    styles.passProgressFill,
                    { width: `${Math.max(passCompletionPct, doneHrs > 0 ? 10 : 4)}%` },
                  ]}
                />
              </View>
            </View>

            <View style={[styles.passScheduleLinkRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => {
                  setSelectedCalendarSessionNum(undefined);
                  setShowCalendarModal(true);
                }}
                style={[styles.fullScheduleBtn, rtlRow(isRtl)]}
              >
                <Calendar size={14} color={DREVO_COLORS.cobalt} />
                <Text style={styles.fullScheduleText}>
                  {translate('common.ui_full_schedule')}
                </Text>
              </TouchableOpacity>
            </View>

            {needsNextSlotBooking && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setShowBookingSlotDrawer(true)}
                style={[styles.bookNextSlotBtn, rtlRow(isRtl)]}
              >
                <Calendar size={18} color={DREVO_COLORS.cobalt} />
                <Text style={styles.bookNextSlotBtnText}>
                  {translate('common.ui_book_next_slot')}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Segmented Toggle: Upcoming | Completed */}
          <View style={[styles.segmentedTrack, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setLessonsFilter('upcoming')}
              style={[
                styles.segmentedBtn,
                lessonsFilter === 'upcoming' ? styles.segmentedBtnActive : undefined,
              ]}
            >
              <Text
                style={[
                  styles.segmentedBtnText,
                  lessonsFilter === 'upcoming' ? styles.segmentedBtnTextActive : undefined,
                ]}
              >
                {translate('common.ui_upcoming_2')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setLessonsFilter('completed')}
              style={[
                styles.segmentedBtn,
                lessonsFilter === 'completed' ? styles.segmentedBtnActive : undefined,
              ]}
            >
              <Text
                style={[
                  styles.segmentedBtnText,
                  lessonsFilter === 'completed' ? styles.segmentedBtnTextActive : undefined,
                ]}
              >
                {translate('common.ui_completed_3')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Booked Lesson Cards */}
          {lessonRows.length > 0 ? (
            <View style={styles.lessonRowsStack}>
              {lessonRows.map((row) => {
                const badge = getStatusBadgeMeta(row.status);
                const dBadge = parseDateBadge(row.dateStr, row.sessionNumber);
                return (
                  <View key={row.key} style={styles.lessonRowCard}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() =>
                        setLessonScenarioTarget({
                          initialStep: 'detail',
                          passSession: row.passSession,
                        })
                      }
                      style={[styles.lessonRowHeader, rtlRow(isRtl)]}
                    >
                      <View style={[styles.dateBadgeBox, { backgroundColor: badge.dbg }]}>
                        <Text style={[styles.dateBadgeDow, { color: badge.dfg }]}>
                          {dBadge.dow}
                        </Text>
                        <Text
                          style={[
                            styles.dateBadgeNum,
                            { color: badge.dfg, fontVariant: ['tabular-nums'] as const },
                          ]}
                        >
                          {dBadge.num}
                        </Text>
                      </View>

                      <View style={styles.lessonRowInfo}>
                        <Text style={[styles.lessonRowTitle, rtlText(isRtl)]} numberOfLines={1}>
                          {row.title}
                        </Text>
                        <Text style={[styles.lessonRowSub, rtlText(isRtl)]} numberOfLines={1}>
                          {row.subtitle}
                        </Text>
                      </View>

                      <View style={[styles.lessonStatusChip, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.lessonStatusChipText, { color: badge.fg }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <View style={[styles.lessonActionBtnsRow, rtlRow(isRtl)]}>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() =>
                          setLessonScenarioTarget({
                            initialStep: 'detail',
                            passSession: row.passSession,
                          })
                        }
                        style={styles.lessonViewBtn}
                      >
                        <Text style={styles.lessonViewBtnText}>
                          {translate('common.ui_view_lesson')}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() => setShowChatModal(true)}
                        style={[styles.lessonChatBtn, rtlRow(isRtl)]}
                      >
                        <MessageCircle size={18} color={DREVO_COLORS.ink} />
                        <Text style={styles.lessonChatBtnText}>
                          {translate('common.ui_chat_2')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyLessonsCard}>
              <Text style={styles.emptyLessonsText}>
                {lessonsFilter === 'upcoming'
                  ? needsNextSlotBooking
                    ? translate('common.ui_no_upcoming_lessons_book_your_next_slot_above')
                    : translate('common.ui_all_sessions_in_this_pass_are_complete')
                  : translate('common.ui_completed_lessons_will_show_here')}
              </Text>
              {lessonsFilter === 'upcoming' && needsNextSlotBooking && (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => setShowBookingSlotDrawer(true)}
                  style={styles.emptyLessonsCta}
                >
                  <Text style={styles.emptyLessonsCtaText}>
                    {translate('common.ui_book_next_slot_2')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Compact Utility Row */}
          <View style={[styles.utilityRow, rtlRow(isRtl)]}>
            <View style={[styles.utilityLeft, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button" onPress={() => setShowMultiBooking(true)}>
                <Text style={styles.utilityCobaltLink}>
                  {translate('common.ui_bulk_schedule')}
                </Text>
              </TouchableOpacity>
              <Text style={styles.utilityDot}>·</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => setShowProgressModal(true)}>
                <Text style={styles.utilityInkLink}>
                  {translate('common.ui_progress')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    }

    if (isActiveSessionUpcoming && activeSession) {
      const dBadge = parseDateBadge(activeSession.date, activeSession.sessionNumber || 1);
      const badge = getStatusBadgeMeta(activeSession.status);
      return (
        <View style={styles.lessonRowCard}>
          <View style={[styles.lessonRowHeader, rtlRow(isRtl)]}>
            <View style={[styles.dateBadgeBox, { backgroundColor: badge.dbg }]}>
              <Text style={[styles.dateBadgeDow, { color: badge.dfg }]}>{dBadge.dow}</Text>
              <Text
                style={[
                  styles.dateBadgeNum,
                  { color: badge.dfg, fontVariant: ['tabular-nums'] as const },
                ]}
              >
                {dBadge.num}
              </Text>
            </View>

            <View style={styles.lessonRowInfo}>
              <Text style={[styles.lessonRowTitle, rtlText(isRtl)]} numberOfLines={1}>
                {isRtl
                  ? activeSession.instructorNameAr || activeSession.instructorName
                  : activeSession.instructorName}
              </Text>
              <Text style={[styles.lessonRowSub, rtlText(isRtl)]} numberOfLines={1}>
                {activeSession.date} · {activeSession.timeSlot || activeSession.time}
              </Text>
            </View>

            <View style={[styles.lessonStatusChip, { backgroundColor: badge.bg }]}>
              <Text style={[styles.lessonStatusChipText, { color: badge.fg }]}>
                {badge.label}
              </Text>
            </View>
          </View>

          <View style={[styles.lessonActionBtnsRow, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() =>
                setLessonScenarioTarget({ initialStep: 'detail', passSession: null })
              }
              style={styles.lessonViewBtn}
            >
              <Text style={styles.lessonViewBtnText}>
                {translate('common.ui_view_lesson')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setShowChatModal(true)}
              style={[styles.lessonChatBtn, rtlRow(isRtl)]}
            >
              <MessageCircle size={18} color={DREVO_COLORS.ink} />
              <Text style={styles.lessonChatBtnText}>{translate('common.ui_chat_2')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return null;
  };

  // Coaches Discovery Content (Coaches Tab)
  const renderCoachesDiscoveryContent = () => {
    return (
      <View style={styles.coachesDiscoveryStack}>
        {hasSelectedInstructor && (
          <View style={[styles.activeBookingBanner, rtlRow(isRtl)]}>
            <View style={styles.activeBookingBannerTextWrap}>
              <Text style={[styles.activeBookingBannerTitle, rtlText(isRtl)]}>
                {translate('common.ui_active_booking_with_your_coach')}
              </Text>
              <Text style={[styles.activeBookingBannerSub, rtlText(isRtl)]}>
                {translate('common.ui_you_can_still_browse_other_coaches_and_view_thei')}
              </Text>
            </View>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setActiveTab('lessons')}
              style={styles.goToLessonsBtn}
            >
              <Text style={styles.goToLessonsBtnText}>
                {translate('common.ui_go_to_lessons')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Active Broadcast Requests & Proposed Coaches */}
        {activeCustomTimeRequests.length > 0 && (
          <View style={styles.customReqsStack}>
            {activeCustomTimeRequests.map((req) => {
              const reqPkg =
                activePackagesList.find((p) => p.id === req.packageId) || lowestPackage;
              const isStillPending = ['pending', 'accepted', 'awaiting_driver_selection'].includes(
                req.status
              );
              const headerAmount = isStillPending
                ? reqPkg?.priceEgp || req.amountEgp
                : req.amountEgp;

              return (
                <View key={req.id} style={styles.customReqCard}>
                  <View style={[styles.customReqHeaderRow, rtlRow(isRtl)]}>
                    <View style={styles.customReqMetaCol}>
                      <Text style={[styles.customReqTitle, rtlText(isRtl)]}>
                        {translate('common.ui_priority_slot_area_request')}{' '}
                        <Text style={{ color: DREVO_COLORS.cobalt }}>
                          {req.preferredDate} · {req.preferredTime}
                        </Text>
                      </Text>
                      <Text
                        style={[
                          styles.customReqSub,
                          rtlText(isRtl),
                          { fontVariant: ['tabular-nums'] as const },
                        ]}
                      >
                        {isRtl ? req.locationAreaAr || req.locationArea : req.locationArea} ·{' '}
                        {isRtl ? req.packageTitleAr : req.packageTitle} ·{' '}
                        <Text style={{ fontWeight: '800', color: DREVO_COLORS.ink }}>
                          {headerAmount.toLocaleString()} {translate('common.ui_egp')}
                        </Text>
                        {isStillPending && pricingDisplayMode === 'center_value'
                          ? ` (${translate('common.ui_est')})`
                          : ''}
                      </Text>
                    </View>

                    <View style={[styles.customReqActionRow, rtlRow(isRtl)]}>
                      <Text
                        style={[
                          styles.customReqStatusLabel,
                          {
                            color:
                              req.status === 'driver_proposed'
                                ? DREVO_COLORS.emerald
                                : req.status === 'rejected'
                                ? DREVO_COLORS.crimson
                                : DREVO_COLORS.amberText,
                          },
                        ]}
                      >
                        {req.status === 'driver_proposed'
                          ? translate('common.ui_coach_matched_2')
                          : req.status === 'rejected'
                          ? translate('common.ui_unavailable')
                          : translate('common.ui_matching_live')}
                      </Text>

                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() =>
                          openChatWithTarget({
                            bookingId: req.id,
                            partnerName: translate('common.ui_booking_coordinator'),
                            pickupLocation: isRtl
                              ? req.locationAreaAr || req.locationArea
                              : req.locationArea,
                            recipientRole: 'center_manager',
                            requestId: req.id,
                            centerId: req.centerId,
                          })
                        }
                        style={[styles.coordChatChip, rtlRow(isRtl)]}
                      >
                        <MessageCircle size={12} color={DREVO_COLORS.cobalt} />
                        <Text style={styles.coordChatChipText}>
                          {translate('common.ui_chat_5')}
                        </Text>
                      </TouchableOpacity>

                      {isStillPending && (
                        <>
                          <TouchableOpacity accessibilityRole="button"
                            activeOpacity={0.85}
                            onPress={async () => {
                              const statusRes = await trackBookingRequestStatus({
                                requestId: req.id,
                              });
                              await refreshCenterEcosystem();
                              if (statusRes.success) {
                                setShowBookingSuccessToast(
                                  statusRes.isDriverProposed
                                    ? translate('common.ui_coach_availability_matched_for_your_request')
                                    : statusRes.isAcceptedByPartner
                                    ? translate('common.ui_request_accepted_coach_slots_are_being_assigned')
                                    : translate('common.ui_request_active_and_awaiting_first_partner_approv')
                                );
                              }
                            }}
                            style={styles.coordStatusChip}
                          >
                            <Text style={styles.coordStatusChipText}>
                              {translate('common.ui_status')}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity accessibilityRole="button"
                            onPress={() => void handleCancelCustomTimeRequest(req.id)}
                          >
                            <Text style={styles.coordCancelLink}>
                              {translate('common.ui_cancel')}
                            </Text>
                          </TouchableOpacity>
                        </>
                      )}
                    </View>
                  </View>

                  {isStillPending && (
                    <View style={styles.pendingInfoNote}>
                      <Text style={[styles.pendingInfoNoteText, rtlText(isRtl)]}>
                        {req.providerType === 'independent'
                          ? translate('common.ui_broadcast_independent_coaches_in_area')
                          : req.broadcastTotalTargets && req.broadcastTotalTargets > 1
                          ? translate('common.ui_sent_verified_partners_in_area', { value0: String(req.broadcastTotalTargets) })
                          : translate('common.ui_pending_review_in_area')}
                      </Text>
                    </View>
                  )}

                  {req.status === 'driver_proposed' &&
                    req.proposedDrivers &&
                    req.proposedDrivers.length > 0 && (
                      <View style={styles.proposedDriversStack}>
                        {req.proposedDrivers.map((drv) => {
                          const coach = buildCoachFromProposedDriver(drv, req);
                          if (!doesInstructorMatchGenderPolicy(coach, studentProfile.gender, 'all')) {
                            return null;
                          }
                          const displayPkg =
                            selectedPackage ||
                            activePackagesList.find((p) => p.id === req.packageId) ||
                            lowestPackage;
                          const openSlots = (drv.confirmedSlots || []).filter(
                            (s) => s.confirmedAvailable
                          );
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
                          const locLabels = resolveAreaBilingualLabels(
                            coach.locationArea || coach.locationAreaAr
                          );
                          const dKm = distanceFromStudent(
                            coach.coordinates ||
                              (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                                ? { lat: coach.lat, lng: coach.lng }
                                : null)
                          );

                          return (
                            <View key={drv.driverId} style={styles.proposedDriverCard}>
                              <View style={[styles.proposedTopRow, rtlRow(isRtl)]}>
                                <View style={[styles.proposedLeftRow, rtlRow(isRtl)]}>
                                  <TouchableOpacity accessibilityRole="button"
                                    activeOpacity={0.85}
                                    onPress={() => setSelectedMediaCoach(coach)}
                                  >
                                    <Avatar src={coach.avatar} name={coach.name} size="lg" verified />
                                  </TouchableOpacity>

                                  <View style={styles.proposedMetaCol}>
                                    <View style={[styles.proposedNameRow, rtlRow(isRtl)]}>
                                      <TouchableOpacity accessibilityRole="button"
                                        onPress={() => setSelectedMediaCoach(coach)}
                                      >
                                        <Text style={styles.proposedName}>
                                          {isRtl ? coach.nameAr : coach.name}
                                        </Text>
                                      </TouchableOpacity>
                                      <Text style={styles.proposedVerifiedTag}>
                                        · {translate('common.ui_verified_2')}
                                      </Text>
                                    </View>

                                    <View style={[styles.proposedStatsRow, rtlRow(isRtl)]}>
                                      <TouchableOpacity accessibilityRole="button"
                                        activeOpacity={0.8}
                                        onPress={() => {
                                          setSelectedReviewsCoach(coach);
                                          setShowReviewsModal(true);
                                        }}
                                        style={[styles.proposedRatingTap, rtlRow(isRtl)]}
                                      >
                                        <Star
                                          size={13}
                                          color={DREVO_COLORS.amber}
                                          fill={DREVO_COLORS.amber}
                                        />
                                        <Text
                                          style={[
                                            styles.proposedRatingVal,
                                            { fontVariant: ['tabular-nums'] as const },
                                          ]}
                                        >
                                          {coach.rating ? coach.rating.toFixed(1) : translate('common.ui_new')}
                                        </Text>
                                        <Text style={styles.proposedRatingCount}>
                                          ({coach.reviewsCount})
                                        </Text>
                                      </TouchableOpacity>
                                      <Text style={styles.proposedDot}>·</Text>
                                      <Text style={styles.proposedCar} numberOfLines={1}>
                                        {coach.vehicleModel}
                                      </Text>
                                      <Text style={styles.proposedDot}>·</Text>
                                      <Text style={styles.proposedGear}>
                                        {coach.transmission === 'both'
                                          ? translate('common.ui_auto_manual_2')
                                          : coach.transmission === 'automatic'
                                          ? translate('common.ui_auto')
                                          : translate('common.ui_manual_2')}
                                      </Text>
                                    </View>

                                    <View style={[styles.proposedAreaRow, rtlRow(isRtl)]}>
                                      <MapPin size={12} color={DREVO_COLORS.cobalt} />
                                      <Text style={styles.proposedAreaText} numberOfLines={1}>
                                        {isRtl ? locLabels.ar : locLabels.en}
                                      </Text>
                                      {dKm !== null && (
                                        <Text
                                          style={[
                                            styles.proposedDistText,
                                            { fontVariant: ['tabular-nums'] as const },
                                          ]}
                                        >
                                          · {dKm} {translate('common.ui_km')}
                                        </Text>
                                      )}
                                    </View>
                                  </View>
                                </View>

                                <View style={styles.proposedPriceCol}>
                                  {showCenterDelta && (
                                    <Text
                                      style={[
                                        styles.proposedPriceStrike,
                                        { fontVariant: ['tabular-nums'] as const },
                                      ]}
                                    >
                                      {benchmarkEgp.toLocaleString()} {translate('common.ui_egp')}
                                    </Text>
                                  )}
                                  <Text
                                    style={[
                                      styles.proposedPriceMain,
                                      { fontVariant: ['tabular-nums'] as const },
                                    ]}
                                  >
                                    {resolvedEgp.toLocaleString()}{' '}
                                    <Text style={styles.proposedPriceCurr}>
                                      {translate('common.ui_egp')}
                                    </Text>
                                  </Text>
                                  {showCenterDelta ? (
                                    <Text
                                      style={[
                                        styles.proposedDeltaLabel,
                                        {
                                          color:
                                            diffEgp < 0
                                              ? DREVO_COLORS.emerald
                                              : DREVO_COLORS.amberText,
                                          fontVariant: ['tabular-nums'] as const,
                                        },
                                      ]}
                                    >
                                      {diffEgp < 0
                                        ? translate('common.ui_centre_price_value0_egp_less', { value0: String(Math.abs(diffEgp).toLocaleString()) })
                                        : translate('common.ui_centre_price_value0_egp_more', { value0: String(diffEgp.toLocaleString()) })}
                                    </Text>
                                  ) : (
                                    <Text style={styles.proposedAvailLabel}>
                                      {translate('common.ui_available_5')}
                                    </Text>
                                  )}
                                </View>
                              </View>

                              {openSlots.length > 0 && (
                                <View style={[styles.proposedSlotsRow, rtlRow(isRtl)]}>
                                  <Text style={styles.proposedSlotsTitle}>
                                    {translate('common.ui_confirmed_slot_2')}
                                  </Text>
                                  {openSlots.map((slot, sIdx) => {
                                    const isPicked =
                                      selectedProposedSlotChoice?.requestId === req.id &&
                                      selectedProposedSlotChoice?.driverId === drv.driverId
                                        ? selectedProposedSlotChoice.slotId === slot.slotId
                                        : sIdx === 0;
                                    return (
                                      <TouchableOpacity accessibilityRole="button"
                                        key={slot.slotId}
                                        activeOpacity={0.85}
                                        onPress={() =>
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
                                        style={[
                                          styles.proposedSlotChip,
                                          isPicked ? styles.proposedSlotChipActive : undefined,
                                        ]}
                                      >
                                        <Text
                                          style={[
                                            styles.proposedSlotChipText,
                                            isPicked ? { color: DREVO_COLORS.cobalt } : undefined,
                                          ]}
                                        >
                                          {slot.date} · {slot.timeSlot}
                                        </Text>
                                      </TouchableOpacity>
                                    );
                                  })}
                                </View>
                              )}

                              <View style={styles.proposedMediaWrap}>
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
                              </View>

                              <View style={[styles.proposedBtnsRow, rtlRow(isRtl)]}>
                                <TouchableOpacity accessibilityRole="button"
                                  activeOpacity={0.85}
                                  onPress={() => handleBookProposedDriver(req, drv)}
                                  style={[styles.proposedBookBtn, rtlRow(isRtl)]}
                                >
                                  <CreditCard size={14} color="#FFFFFF" />
                                  <Text
                                    style={[
                                      styles.proposedBookBtnText,
                                      { fontVariant: ['tabular-nums'] as const },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {(() => {
                                      const pkgForDisplay = selectedPackage || displayPkg;
                                      const resPrice = resolveCustomerDisplayPrice({
                                        pkg: pkgForDisplay,
                                        coach,
                                        requestAmountEgp: req.amountEgp,
                                        mode: pricingDisplayMode,
                                      });
                                      return selectedPackage
                                        ? translate('common.ui_book_value0_value1_egp', { value0: (isRtl) ? String(selectedPackage.titleAr) : String(selectedPackage.title), value1: String(resPrice.toLocaleString()) })
                                        : translate('common.ui_choose_package_book_value0_egp', { value0: String(resPrice.toLocaleString()) });
                                    })()}
                                  </Text>
                                </TouchableOpacity>

                                <TouchableOpacity accessibilityRole="button"
                                  activeOpacity={0.85}
                                  onPress={() =>
                                    openChatWithTarget({
                                      bookingId: req.id,
                                      partnerName: isRtl
                                        ? coach.nameAr || coach.name
                                        : coach.name,
                                      partnerAvatar: coach.avatar,
                                      pickupLocation: isRtl
                                        ? req.locationAreaAr || req.locationArea
                                        : req.locationArea,
                                      recipientRole:
                                        req.providerType === 'independent'
                                          ? 'instructor'
                                          : 'center_driver',
                                      recipientId: coach.id,
                                      requestId: req.id,
                                      driverId: coach.id,
                                      centerId: req.centerId,
                                    })
                                  }
                                  style={[styles.proposedChatBtn, rtlRow(isRtl)]}
                                >
                                  <MessageCircle size={14} color={DREVO_COLORS.cobalt} />
                                  <Text style={styles.proposedChatBtnText}>
                                    {translate('common.ui_chat_2')}
                                  </Text>
                                </TouchableOpacity>

                                <TouchableOpacity accessibilityRole="button"
                                  activeOpacity={0.85}
                                  onPress={() => setSelectedMediaCoach(coach)}
                                  style={[styles.proposedReelsBtn, rtlRow(isRtl)]}
                                >
                                  <Film size={14} color="#9DB7FF" />
                                  <Text style={styles.proposedReelsBtnText}>
                                    {translate('common.ui_reels')}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )}
                </View>
              );
            })}
          </View>
        )}

        {/* Matching Drivers Results (always keep all area coaches visible below any proposed-driver card) */}
        {rankedMatches.length === 0 ? (
          <View style={styles.noCoachesCard}>
            <View style={styles.noCoachesCentered}>
              <View style={styles.noCoachesIconBox}>
                <Search size={30} color={DREVO_COLORS.cobalt} />
              </View>
              <Text style={styles.noCoachesTitle}>
                {hasActiveFilter || coachesSearchQuery.trim()
                  ? translate('common.ui_no_coaches_match')
                  : translate('common.ui_no_coaches_available_right_now')}
              </Text>
              <Text style={styles.noCoachesSub}>
                {browseAreas === 'all'
                  ? translate('common.ui_no_coaches_are_currently_available_send_a_reques')
                  : translate('common.ui_send_a_request_to_coaches_in_value0_they_get_not', { value0: String(browseAreaDisplay) })}
              </Text>

              <View style={styles.noCoachesCtaCol}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() =>
                    setCenterRequestModalMode(
                      activeCustomTimeRequests.length > 0 ? 'status' : 'form'
                    )
                  }
                  style={[styles.requestCoachBtn, DREVO_SHADOWS.button, rtlRow(isRtl)]}
                >
                  <Send size={18} color="#FFFFFF" />
                  <Text style={styles.requestCoachBtnText}>
                    {activeCustomTimeRequests.length > 0
                      ? translate('common.ui_view_your_active_request')
                      : translate('common.ui_request_a_coach_2')}
                  </Text>
                </TouchableOpacity>

                {browseAreas !== 'all' && (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => setBrowseAreas('all')}
                    style={styles.clearFiltersBtn}
                  >
                    <Text style={styles.clearFiltersBtnText}>
                      {translate('common.ui_show_coaches_in_all_areas')}
                    </Text>
                  </TouchableOpacity>
                )}

                {(hasActiveFilter || coachesSearchQuery.trim() || !isBrowseMatchingSavedArea) && (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => {
                      setCoachesSearchQuery('');
                      setBrowseAreas(savedAreaList.length > 0 ? savedAreaList : 'all');
                      resetBookingPreferences();
                    }}
                    style={styles.clearFiltersBtn}
                  >
                    <Text style={styles.clearFiltersBtnText}>
                      {translate('common.ui_clear_filters')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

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
              <View style={[styles.noCentersBox, rtlRow(isRtl)]}>
                <Text style={styles.noCentersText}>
                  {translate('common.ui_current_area_value0', { value0: (isRtl) ? String(studentProfile.areaAr || studentProfile.area) : String(studentProfile.area) })}
                </Text>
                <TouchableOpacity accessibilityRole="button" onPress={() => setShowOnboardingModal(true)}>
                  <Text style={styles.changeAreaLink}>
                    {translate('common.ui_change_area')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.matchesWrap}>
            <View style={[styles.matchesCountRow, rtlRow(isRtl)]}>
              <Text style={[styles.matchesCountLabel, rtlText(isRtl)]}>
                {rankedMatches.length}{' '}
                {translate(rankedMatches.length === 1 ? 'common.ui_verified_coach_singular' : 'common.ui_verified_coach_plural')}
                {browseAreas !== 'all' ? ` · ${browseAreaDisplay}` : ''}
              </Text>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => {
                  setCoachesRefreshTick((t) => t + 1);
                  void refreshAllDataFromDb?.();
                }}
                style={[styles.matchesRefreshBtn, rtlRow(isRtl)]}
              >
                <RefreshCw size={13} color={DREVO_COLORS.cobalt} />
                <Text style={styles.matchesUpdatingText}>
                  {loadingBrowseCoaches
                    ? translate('common.ui_updating')
                    : translate('common.ui_refresh')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.matchesList}>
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
                const dKm = distanceFromStudent(
                  coach.coordinates ||
                    (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                      ? { lat: coach.lat, lng: coach.lng }
                      : null)
                );
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={coach.id}
                    activeOpacity={0.88}
                    onPress={() => {
                      triggerHaptic('light');
                      setJourneyTarget({ instructor: coach, step: 'coach' });
                    }}
                    style={[styles.coachListCard, DREVO_SHADOWS.card, rtlRow(isRtl)]}
                  >
                    <Avatar src={coach.avatar} name={coach.name} size="md" />

                    <View style={styles.coachListInfo}>
                      <View style={[styles.coachListNameRow, rtlRow(isRtl)]}>
                        <Text style={[styles.coachListName, rtlText(isRtl)]} numberOfLines={1}>
                          {isRtl ? coach.nameAr || coach.name : coach.name}
                        </Text>
                        <ShieldCheck size={17} color={DREVO_COLORS.cobalt} />
                      </View>

                      <Text style={[styles.coachListAreaCar, rtlText(isRtl)]} numberOfLines={1}>
                        {isRtl ? coach.locationAreaAr || coach.locationArea : coach.locationArea} ·{' '}
                        {coach.vehicleModel}
                        {dKm !== null ? ` · ${dKm} ${translate('common.ui_km')}` : ''}
                      </Text>

                      <View style={[styles.coachListMetaRow, rtlRow(isRtl)]}>
                        <View style={[styles.coachListRatingPill, rtlRow(isRtl)]}>
                          <Star
                            size={15}
                            color={DREVO_COLORS.amberText}
                            fill={DREVO_COLORS.amber}
                          />
                          <Text
                            style={[
                              styles.coachListRatingVal,
                              { fontVariant: ['tabular-nums'] as const },
                            ]}
                          >
                            {coach.rating ? coach.rating.toFixed(1) : translate('common.ui_new')}
                          </Text>
                        </View>
                        <Text style={styles.coachListMetaMuted} numberOfLines={1}>
                          ·{' '}
                          {coach.transmission === 'both'
                            ? translate('common.ui_auto_manual_transmission')
                            : coach.transmission === 'automatic'
                            ? translate('common.ui_automatic_2')
                            : translate('common.ui_manual_2')}{' '}
                          · {coach.experienceYears || 5}{' '}
                          {translate('common.ui_years_exp')}
                        </Text>
                        {(coach.points?.length || 0) > 0 && (
                          <Text style={styles.coachListPointsText}>
                            · {coach.points!.length} {translate('common.ui_pickup_pts')}
                          </Text>
                        )}
                      </View>

                      {isCoachMine && (
                        <View style={styles.myCoachPill}>
                          <Text style={styles.myCoachPillText}>
                            {translate('common.ui_your_coach_2')}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.coachListPriceCol}>
                      <Text style={styles.coachListFromLabel}>{translate('common.ui_from')}</Text>
                      <Text
                        style={[
                          styles.coachListPriceVal,
                          { fontVariant: ['tabular-nums'] as const },
                        ]}
                      >
                        {displayStartingPrice.toLocaleString()} {translate('common.ui_egp')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </View>
    );
  };

  // TAB 1: HOME
  const renderHomeTab = () => {
    const currentHour = new Date().getHours();
    const greetingKey =
      currentHour < 12
        ? 'common.ui_greeting_morning'
        : currentHour < 17
        ? 'common.ui_greeting_afternoon'
        : 'common.ui_greeting_evening';
    const displayName = studentProfile.name?.trim() || '';
    const areaDisplay = isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area;

    const homeVideoModules = [
      {
        id: 'engine',
        lessonId: 'lesson-mech-hood',
        videoUrl: 'https://www.youtube.com/watch?v=0zC-CLcdkN4',
        videoUrlAr: 'https://www.youtube.com/watch?v=0kETVAJqlKE',
        fallbackPoster: DREVO_ASSETS.posterEngine,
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
        fallbackPoster: DREVO_ASSETS.posterFaults,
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
        fallbackPoster: DREVO_ASSETS.posterMoroor,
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
        fallbackPoster: DREVO_ASSETS.posterBrakes,
        titleEn: 'Cooling system & preventing overheating on highways',
        titleAr: 'دورة التبريد ومنع سخونة المحرك على الطرق السريعة',
        dur: '04:50',
        progressPct: 0,
      },
    ].map((item) => ({
      ...item,
      poster: getYouTubeThumbnailUrl(isRtl ? item.videoUrlAr : item.videoUrl),
    }));

    const quickActions = [
      {
        id: 'coaches',
        label: translate('common.ui_coaches'),
        icon: Car,
        onPress: () => setActiveTab('coaches'),
      },
      {
        id: 'schedule',
        label: translate('common.ui_book_lesson'),
        icon: Calendar,
        onPress: () => {
          // A lesson needs a package first, so without one this starts at the coaches.
          if (!packagePass || packagePass.remainingSessions <= 0) { setActiveTab('coaches'); return; }
          setSelectedCalendarSessionNum(undefined);
          setSelectedCalendarCoach(null);
          setShowCalendarModal(true);
        },
      },
      {
        id: 'videos',
        label: translate('common.ui_videos'),
        icon: PlayCircle,
        onPress: () => {
          setLearnSegment('videos');
          setSelectedLearnLessonId(null);
          setActiveTab('learn');
        },
      },
      {
        id: 'reels',
        label: translate('common.ui_reels_3'),
        icon: Film,
        onPress: () => setShowReelsFeed(true),
      },
      {
        id: 'signs',
        label: translate('common.ui_signs'),
        icon: ShieldCheck,
        onPress: () => {
          setLearnSegment('signs');
          setSelectedLearnLessonId(null);
          setActiveTab('learn');
        },
      },
      {
        id: 'exams',
        label: translate('common.ui_mock_exams'),
        icon: Award,
        onPress: () => {
          setLearnSegment('exams');
          setSelectedLearnLessonId(null);
          setActiveTab('learn');
        },
      },
      {
        id: 'progress',
        label: translate('common.ui_progress_2'),
        icon: TrendingUp,
        onPress: () => setShowProgressModal(true),
      },
      {
        id: 'payments',
        label: translate('common.ui_payments'),
        icon: Wallet,
        onPress: () => setShowEscrowLedger(true),
      },
    ];

    return (
      <ScrollView
        style={styles.tabScroll}
        contentContainerStyle={styles.homeScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <CobaltWaveHeader variant="hero" paddingBottom={52} isRtl={isRtl}>
          <View style={styles.heroHeaderInner}>
            <View style={[styles.heroLogoRow, rtlRow(isRtl)]}>
              <DrevoLogo variant="light" size="xs" />
            </View>

            <View style={[styles.heroUserRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setShowAccountSheet(true)}
                style={styles.heroAvatarBtn}
              >
                <Avatar src={undefined} name={studentProfile.name || 'DM'} size="lg" />
              </TouchableOpacity>

              <View style={styles.heroGreetWrap}>
                <Text style={[styles.heroGreetLabel, rtlText(isRtl)]}>
                  {translate(greetingKey)}
                </Text>
                <Text style={[styles.heroGreetTitle, rtlText(isRtl)]}>
                  {displayName || (translate('common.ui_welcome_to_drevo'))}
                </Text>
                {!!areaDisplay && (
                  <View style={[styles.heroAreaRow, rtlRow(isRtl)]}>
                    <MapPin size={14} color="#DCE4FF" />
                    <Text style={[styles.heroGreetSub, rtlText(isRtl)]}>
                      {areaDisplay}
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setShowNotificationsDrawer(true)}
                accessibilityLabel={translate('common.ui_notifications')}
                style={styles.heroBellBtn}
              >
                <Bell size={22} color="#FFFFFF" />
                {unreadStudentNotifications.length > 0 && <View style={styles.heroBellDot} />}
              </TouchableOpacity>
            </View>
          </View>
        </CobaltWaveHeader>

        {/* Overlapping Floating Hero Card */}
        <View style={styles.heroOverlapWrap}>
          <View style={[styles.heroCard, DREVO_SHADOWS.card]}>
            {(() => {
              // 1. Upcoming / Confirmed / Requested Lesson
              if (hasUpcomingLesson) {
                const nextPassSess = upcomingPassSessionsList[0] || null;
                const sessNum = activeSession?.sessionNumber || nextPassSess?.sessionNumber || 1;
                const dateVal =
                  activeSession?.date || nextPassSess?.scheduledDate || (translate('common.ui_tomorrow'));
                const timeVal =
                  activeSession?.timeSlot ||
                  activeSession?.time ||
                  nextPassSess?.scheduledTime ||
                  '10:00 AM - 12:00 PM';
                const coachDisplay =
                  (isRtl
                    ? activeSession?.instructorNameAr || packagePass?.instructorNameAr
                    : activeSession?.instructorName || packagePass?.instructorName) ||
                  (translate('common.ui_coach_5'));
                const coachFirst = coachDisplay.split(' ')[0] || coachDisplay;
                const topicText =
                  (isRtl
                    ? nextPassSess?.targetFocusAr || activeSession?.targetSkillsAr?.[0]
                    : nextPassSess?.targetFocus || activeSession?.targetSkills?.[0]) ||
                  (translate('common.ui_practical_road_training'));
                const isAwaiting =
                  (activeSession?.status === 'requested' || nextPassSess?.status === 'requested') &&
                  isActiveSessionUpcoming;

                return (
                  <View style={styles.heroCardStack}>
                    <View style={[styles.heroCardTopRow, rtlRow(isRtl)]}>
                      <View
                        style={[
                          styles.heroStatusPill,
                          rtlRow(isRtl),
                          {
                            backgroundColor: isAwaiting
                              ? DREVO_COLORS.amberSoft
                              : DREVO_COLORS.cobaltSoft,
                          },
                        ]}
                      >
                        <Calendar
                          size={14}
                          color={isAwaiting ? DREVO_COLORS.amberTextDeep : DREVO_COLORS.cobalt}
                        />
                        <Text
                          style={[
                            styles.heroStatusPillText,
                            {
                              color: isAwaiting
                                ? DREVO_COLORS.amberTextDeep
                                : DREVO_COLORS.cobalt,
                            },
                          ]}
                        >
                          {isAwaiting
                            ? translate('common.ui_awaiting_coach')
                            : translate('common.ui_next_lesson')}
                        </Text>
                      </View>

                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={() => setActiveTab('lessons')}
                        style={[styles.heroAllLinkRow, rtlRow(isRtl)]}
                      >
                        <Text style={styles.heroAllLinkText}>
                          {translate('common.ui_all_lessons')}
                        </Text>
                        <ChevronRight size={14} color={DREVO_COLORS.cobalt} style={rtlFlip(isRtl)} />
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.heroCardHeading, rtlText(isRtl)]}>
                      {dateVal}, {timeVal}
                    </Text>

                    <Text style={[styles.heroCardSubtext, rtlText(isRtl)]}>
                      {translate('common.ui_lesson_value0_with_value1_value2', { value0: String(sessNum), value1: String(coachFirst), value2: String(topicText) })}
                    </Text>

                    <View style={[styles.heroBtnPair, rtlRow(isRtl)]}>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() =>
                          setLessonScenarioTarget({
                            initialStep: 'detail',
                            passSession: nextPassSess,
                          })
                        }
                        style={styles.heroPrimaryBtn}
                      >
                        <Text style={styles.heroPrimaryBtnText} numberOfLines={1}>
                          {translate('common.ui_view_lesson')}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() => setShowChatModal(true)}
                        style={[styles.heroChatBtn, rtlRow(isRtl)]}
                      >
                        <MessageCircle size={20} color={DREVO_COLORS.ink} />
                        <Text style={styles.heroChatBtnText}>
                          {translate('common.ui_chat_2')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }

              // 2. Book next slot
              if (needsNextSlotBooking) {
                return (
                  <View style={styles.heroCardStack}>
                    <View style={[styles.heroCardTopRow, rtlRow(isRtl)]}>
                      <View
                        style={[
                          styles.heroStatusPill,
                          rtlRow(isRtl),
                          { backgroundColor: DREVO_COLORS.cobaltSoft },
                        ]}
                      >
                        <Clock size={14} color={DREVO_COLORS.cobalt} />
                        <Text style={[styles.heroStatusPillText, { color: DREVO_COLORS.cobalt }]}>
                          {translate('common.ui_next_step_2')}
                        </Text>
                      </View>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={() => setActiveTab('lessons')}
                        style={[styles.heroAllLinkRow, rtlRow(isRtl)]}
                      >
                        <Text style={styles.heroAllLinkText}>
                          {translate('common.ui_all_lessons')}
                        </Text>
                        <ChevronRight size={14} color={DREVO_COLORS.cobalt} style={rtlFlip(isRtl)} />
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.heroCardHeading, rtlText(isRtl)]}>
                      {translate('common.ui_book_your_next_slot')}
                    </Text>
                    <Text style={[styles.heroCardSubtext, rtlText(isRtl)]}>
                      {translate('common.ui_value0_lessons_left_in_your_pass_pick_a_time_and', { value0: String(remainingSessionsCount) })}
                    </Text>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setShowBookingSlotDrawer(true)}
                      style={styles.heroFullPrimaryBtn}
                    >
                      <Text style={styles.heroPrimaryBtnText}>
                        {translate('common.ui_choose_a_time')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              }

              // 3. Course Completed
              if (isCourseCompleted) {
                return (
                  <View style={styles.heroCardStack}>
                    <View
                      style={[
                        styles.heroStatusPill,
                        rtlRow(isRtl),
                        { backgroundColor: DREVO_COLORS.emeraldSoft, alignSelf: 'flex-start' },
                      ]}
                    >
                      <Award size={14} color={DREVO_COLORS.emerald} />
                      <Text style={[styles.heroStatusPillText, { color: DREVO_COLORS.emerald }]}>
                        {translate('common.ui_all_done')}
                      </Text>
                    </View>

                    <Text style={[styles.heroCardHeading, rtlText(isRtl)]}>
                      {translate('common.ui_course_completed')}
                    </Text>
                    <Text style={[styles.heroCardSubtext, rtlText(isRtl)]}>
                      {translate('common.ui_review_your_skill_passport_and_moroor_readiness')}
                    </Text>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setShowProgressModal(true)}
                      style={styles.heroFullPrimaryBtn}
                    >
                      <Text style={styles.heroPrimaryBtnText}>
                        {translate('common.ui_view_progress')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              }

              // 4. Broadcast/center request sent
              if (activeCustomTimeRequests.length > 0) {
                const req = activeCustomTimeRequests[0];
                const firstDrv = req.proposedDrivers?.[0];
                return (
                  <View style={styles.heroCardStack}>
                    <View
                      style={[
                        styles.heroStatusPill,
                        rtlRow(isRtl),
                        {
                          backgroundColor: hasProposedDriversActive
                            ? DREVO_COLORS.emeraldSoft
                            : DREVO_COLORS.amberSoft,
                          alignSelf: 'flex-start',
                        },
                      ]}
                    >
                      <Clock
                        size={14}
                        color={
                          hasProposedDriversActive
                            ? DREVO_COLORS.emerald
                            : DREVO_COLORS.amberTextDeep
                        }
                      />
                      <Text
                        style={[
                          styles.heroStatusPillText,
                          {
                            color: hasProposedDriversActive
                              ? DREVO_COLORS.emerald
                              : DREVO_COLORS.amberTextDeep,
                          },
                        ]}
                      >
                        {hasProposedDriversActive
                          ? translate('common.ui_coach_accepted')
                          : translate('common.ui_request_sent')}
                      </Text>
                    </View>

                    <Text style={[styles.heroCardHeading, rtlText(isRtl)]}>
                      {hasProposedDriversActive && firstDrv
                        ? translate('common.ui_matched_value0', { value0: (isRtl) ? String(firstDrv.driverNameAr || firstDrv.driverName) : String(firstDrv.driverName) })
                        : translate('common.ui_waiting_for_first_coach')}
                    </Text>

                    <Text style={[styles.heroCardSubtext, rtlText(isRtl)]}>
                      {hasProposedDriversActive
                        ? translate('common.ui_a_coach_accepted_your_request_tap_view_request_t')
                        : translate('common.ui_coaches_in_value0_were_notified_first_to_accept', { value0: String(areaDisplay) })}
                    </Text>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setCenterRequestModalMode('status')}
                      style={styles.heroFullPrimaryBtn}
                    >
                      <Text style={styles.heroPrimaryBtnText}>
                        {translate('common.ui_view_request_2')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              }

              // 5. Default Get Started card
              return (
                <View style={styles.heroCardStack}>
                  <View
                    style={[
                      styles.heroStatusPill,
                      rtlRow(isRtl),
                      { backgroundColor: DREVO_COLORS.cobaltSoft, alignSelf: 'flex-start' },
                    ]}
                  >
                    <Search size={14} color={DREVO_COLORS.cobalt} />
                    <Text style={[styles.heroStatusPillText, { color: DREVO_COLORS.cobalt }]}>
                      {translate('common.ui_get_started')}
                    </Text>
                  </View>

                  <Text style={[styles.heroCardHeading, rtlText(isRtl)]}>
                    {translate('common.ui_find_your_coach')}
                  </Text>
                  <Text style={[styles.heroCardSubtext, rtlText(isRtl)]} numberOfLines={2}>
                    {hasNoDriversInArea
                      ? translate('common.ui_no_coaches_online_in_value0_explore_or_send_a_re', { value0: String(areaDisplay) })
                      : translate('common.ui_verified_coaches_in_value0_matched_to_your_sched', { value0: String(areaDisplay) })}
                  </Text>

                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => setActiveTab('coaches')}
                    style={styles.heroFullPrimaryBtn}
                  >
                    <Text style={styles.heroPrimaryBtnText}>
                      {translate('common.ui_explore_coaches')}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })()}
          </View>
        </View>

        <View style={styles.homeBodySections}>
          {liveBannersBlock}

          {/* 4x2 Quick Action Tiles */}
          <View style={styles.quickGrid}>
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={item.id}
                  activeOpacity={0.82}
                  onPress={() => {
                    triggerHaptic('light');
                    item.onPress();
                  }}
                  style={styles.quickTile}
                >
                  <View style={styles.quickTileBox}>
                    <Icon size={21} color={DREVO_COLORS.cobalt} />
                  </View>
                  <Text style={styles.quickTileLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Coaches Horizontal Strip (area-filtered by backend) */}
          {!hasSelectedInstructor && visibleRankedMatches.length > 0 ? (
            <View style={styles.stripSection}>
              <View style={[styles.stripHeaderRow, rtlRow(isRtl)]}>
                <Text style={[styles.stripTitle, { flex: 1 }, rtlText(isRtl)]} numberOfLines={1}>
                  {translate('common.ui_coaches')}
                </Text>
                <TouchableOpacity accessibilityRole="button" onPress={() => setActiveTab('coaches')}>
                  <Text style={styles.stripSeeAll}>{translate('common.ui_all')}</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalStripContent}
              >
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
                  const dKm = distanceFromStudent(
                    coach.coordinates ||
                      (typeof coach.lat === 'number' && typeof coach.lng === 'number'
                        ? { lat: coach.lat, lng: coach.lng }
                        : null)
                  );
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={`home-teaser-${coach.id}`}
                      activeOpacity={0.86}
                      onPress={() => setJourneyTarget({ instructor: coach, step: 'coach' })}
                      style={[styles.coachTeaserCard, DREVO_SHADOWS.cardSubtle]}
                    >
                      <View style={styles.coachTeaserAvatarWrap}>
                        <Avatar src={coach.avatar} name={coach.name} size="lg" />
                        {coach.verified !== false && (
                          <View style={styles.coachTeaserShield}>
                            <ShieldCheck size={13} color={DREVO_COLORS.cobalt} />
                          </View>
                        )}
                      </View>

                      <View style={styles.coachTeaserNameCol}>
                        <Text style={styles.coachTeaserName} numberOfLines={1}>
                          {isRtl ? coach.nameAr || coach.name : coach.name}
                        </Text>
                        <Text style={styles.coachTeaserVehicle} numberOfLines={1}>
                          {coach.vehicleModel}
                        </Text>
                      </View>

                      <View style={[styles.coachTeaserRatingRow, rtlRow(isRtl)]}>
                        <Star size={13} color={DREVO_COLORS.amberText} fill={DREVO_COLORS.amber} />
                        <Text
                          style={[
                            styles.coachTeaserRatingVal,
                            { fontVariant: ['tabular-nums'] as const },
                          ]}
                        >
                          {coach.rating ? coach.rating.toFixed(1) : translate('common.ui_new')}
                        </Text>
                        <Text style={styles.coachTeaserMeta}>
                          ·{' '}
                          {dKm !== null
                            ? `${dKm} ${translate('common.ui_km')}`
                            : scopedRecommendedIds.has(coach.id)
                            ? translate('common.ui_top_pick')
                            : `${coach.reviewsCount || 0}`}
                        </Text>
                      </View>

                      <View style={[styles.coachTeaserPriceFooter, rtlRow(isRtl)]}>
                        <Text style={styles.coachTeaserFrom}>{translate('common.ui_from_2')}</Text>
                        <Text
                          style={[
                            styles.coachTeaserPrice,
                            { fontVariant: ['tabular-nums'] as const },
                          ]}
                        >
                          {startingPrice.toLocaleString()} {translate('common.ui_egp')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : !hasSelectedInstructor && selectedAreaDisplay && backendAreaCoaches !== null ? (
            <View style={styles.stripSection}>
              <View style={[styles.stripHeaderRow, rtlRow(isRtl)]}>
                <Text style={[styles.stripTitle, { flex: 1 }, rtlText(isRtl)]} numberOfLines={1}>
                  {translate('common.ui_coaches')}
                </Text>
                <TouchableOpacity accessibilityRole="button" onPress={() => setActiveTab('coaches')}>
                  <Text style={styles.stripSeeAll}>{translate('common.ui_all')}</Text>
                </TouchableOpacity>
              </View>
              <View style={[styles.noCoachesCard, { padding: 16 }]}>
                <Text style={[styles.noCoachesSub, rtlText(isRtl), { textAlign: isRtl ? 'right' : 'left' }]}>
                  {translate('common.ui_no_coaches_are_assigned_to_value0_yet_send_a_req', { value0: String(selectedAreaDisplay) })}
                </Text>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.86}
                  onPress={() =>
                    setCenterRequestModalMode(
                      activeCustomTimeRequests.length > 0 ? 'status' : 'form'
                    )
                  }
                  style={[styles.requestCoachBtn, { marginTop: 12 }, rtlRow(isRtl)]}
                >
                  <Send size={16} color="#FFFFFF" />
                  <Text style={styles.requestCoachBtnText}>
                    {translate('common.ui_request_a_coach_2')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Start with these videos */}
          <View style={styles.stripSection}>
            <View style={[styles.stripHeaderRow, rtlRow(isRtl)]}>
              <Text style={styles.stripTitle}>
                {translate('common.ui_start_with_these_videos')}
              </Text>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => {
                  setLearnSegment('videos');
                  setSelectedLearnLessonId(null);
                  setActiveTab('learn');
                }}
              >
                <Text style={styles.stripSeeAll}>{translate('common.ui_see_all')}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalStripContent}
            >
              {homeVideoModules.map((vid) => {
                const useFallback = failedHomeThumbIds[vid.id] || !vid.poster;
                const thumbSrc = useFallback
                  ? vid.fallbackPoster
                  : { uri: vid.poster! };

                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={vid.id}
                    activeOpacity={0.86}
                    onPress={() => {
                      setLearnSegment('videos');
                      setSelectedLearnLessonId(vid.lessonId);
                      setActiveTab('learn');
                    }}
                    style={styles.videoTeaserCard}
                  >
                    <View style={styles.videoPosterBox}>
                      <Image
                        source={thumbSrc}
                        style={styles.videoPosterImg}
                        resizeMode="cover"
                        onError={() => {
                          if (!failedHomeThumbIds[vid.id] && vid.poster) {
                            setFailedHomeThumbIds((prev) => ({ ...prev, [vid.id]: true }));
                          }
                        }}
                      />
                      <View style={styles.videoPosterOverlay}>
                        <View style={styles.videoPlayCircle}>
                          <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
                        </View>
                      </View>

                      <View style={styles.ytPillOverlay}>
                        <Play size={12} color="#FF4E45" />
                        <Text style={styles.ytPillOverlayText}>YouTube</Text>
                      </View>

                      <View style={styles.durPillOverlay}>
                        <Text
                          style={[
                            styles.durPillOverlayText,
                            { fontVariant: ['tabular-nums'] as const },
                          ]}
                        >
                          {vid.dur}
                        </Text>
                      </View>

                      {vid.progressPct > 0 && (
                        <View style={styles.videoProgressTrack}>
                          <View
                            style={[styles.videoProgressFill, { width: `${vid.progressPct}%` }]}
                          />
                        </View>
                      )}
                    </View>

                    <Text style={[styles.videoTeaserTitle, rtlText(isRtl)]} numberOfLines={2}>
                      {isRtl ? vid.titleAr : vid.titleEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {supportBannerBlock}
        </View>
      </ScrollView>
    );
  };

  // TAB 2: COACHES
  const renderCoachesTab = () => {
    const safeTop = getTopSafeOffset() + 10;
    return (
      <View style={styles.coachesTabRoot}>
        <View style={[styles.coachesHeader, { paddingTop: safeTop }, rtlRow(isRtl)]}>
          <View style={styles.coachesHeaderLeft}>
            <Text style={[styles.coachesHeaderTitle, rtlText(isRtl)]}>
              {translate('common.ui_coaches')}
            </Text>
            <View style={[styles.coachesAreaRow, rtlRow(isRtl)]}>
              <MapPin size={14} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.coachesAreaText, rtlText(isRtl)]} numberOfLines={1}>
                {browseAreaDisplay}
              </Text>
              {!isBrowseMatchingSavedArea && savedAreaList.length > 0 && (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.75}
                  onPress={() => setBrowseAreas(savedAreaList)}
                >
                  <Text style={styles.coachesResetAreaText}>
                    · {translate('common.ui_my_area')}
                  </Text>
                </TouchableOpacity>
              )}
              {scopedRecommendedIds.size > 0 && (
                <Text
                  style={[
                    styles.coachesSmartCount,
                    { fontVariant: ['tabular-nums'] as const },
                  ]}
                >
                  · {scopedRecommendedIds.size} {translate('common.ui_smart_picks')}
                </Text>
              )}
            </View>
          </View>

          <View style={[styles.coachesHeaderRight, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setShowNearbyMapModal(true)}
              style={styles.headerSquareBtn}
            >
              <Navigation size={20} color={DREVO_COLORS.ink} />
            </TouchableOpacity>

            {coachListView === 'map' && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setShowFiltersSheet(true)}
                style={[
                  styles.headerSquareBtn,
                  hasActiveFilter || filterGender !== 'all' || !isBrowseMatchingSavedArea
                    ? styles.headerSquareBtnActive
                    : undefined,
                ]}
              >
                <SlidersHorizontal
                  size={20}
                  color={
                    hasActiveFilter || filterGender !== 'all' || !isBrowseMatchingSavedArea
                      ? DREVO_COLORS.cobalt
                      : DREVO_COLORS.ink
                  }
                />
                {(hasActiveFilter || filterGender !== 'all' || !isBrowseMatchingSavedArea) && (
                  <View style={styles.filterDot} />
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.coachesControlsWrap}>
          {coachListView === 'list' && (
            <View style={[styles.searchFilterRow, rtlRow(isRtl)]}>
              <View style={[styles.coachesSearchInputWrap, rtlRow(isRtl)]}>
                <Search size={20} color={DREVO_COLORS.inkMuted} />
                <TextInput
                  value={coachesSearchQuery}
                  onChangeText={setCoachesSearchQuery}
                  placeholder={translate('common.ui_name_car_or_area')}
                  placeholderTextColor={DREVO_COLORS.inkMuted}
                  style={[styles.coachesSearchInput, rtlText(isRtl)]}
                />
                {coachesSearchQuery.length > 0 && (
                  <TouchableOpacity accessibilityRole="button" onPress={() => setCoachesSearchQuery('')}>
                    <X size={16} color={DREVO_COLORS.inkMuted} />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setShowFiltersSheet(true)}
                style={[
                  styles.filterSquareBtn,
                  hasActiveFilter || filterGender !== 'all' || !isBrowseMatchingSavedArea
                    ? styles.headerSquareBtnActive
                    : undefined,
                ]}
              >
                <SlidersHorizontal
                  size={20}
                  color={
                    hasActiveFilter || filterGender !== 'all' || !isBrowseMatchingSavedArea
                      ? DREVO_COLORS.cobalt
                      : DREVO_COLORS.ink
                  }
                />
                {(hasActiveFilter || filterGender !== 'all' || !isBrowseMatchingSavedArea) && (
                  <View style={styles.filterDot} />
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Segmented Toggle: List | Map */}
          <View style={[styles.segmentedTrack, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setCoachListView('list')}
              style={[
                styles.segmentedBtn,
                coachListView === 'list' ? styles.segmentedBtnActive : undefined,
              ]}
            >
              <Text
                style={[
                  styles.segmentedBtnText,
                  coachListView === 'list' ? styles.segmentedBtnTextActive : undefined,
                ]}
              >
                {translate('common.ui_list_2')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setCoachListView('map')}
              style={[
                styles.segmentedBtn,
                rtlRow(isRtl),
                coachListView === 'map' ? styles.segmentedBtnActive : undefined,
              ]}
            >
              <MapIcon
                size={16}
                color={coachListView === 'map' ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
              />
              <Text
                style={[
                  styles.segmentedBtnText,
                  coachListView === 'map' ? styles.segmentedBtnTextActive : undefined,
                ]}
              >
                {translate('common.ui_map')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {coachListView === 'map' ? (
          <View style={styles.coachesMapBody}>
            <NearbyInstructorsMapView
              instructors={browseVerifiedInstructors}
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
          </View>
        ) : (
          <ScrollView
            style={styles.tabScroll}
            contentContainerStyle={styles.coachesListContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {liveBannersBlock}
            {renderCoachesDiscoveryContent()}
          </ScrollView>
        )}
      </View>
    );
  };

  // TAB 3: LESSONS
  const renderLessonsTab = () => {
    return (
      <ScrollView
        style={styles.tabScroll}
        contentContainerStyle={styles.lessonsScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <CobaltWaveHeader variant="compact" paddingBottom={22} isRtl={isRtl}>
          <View style={styles.lessonsHeaderInner}>
            <View style={[styles.lessonsTopBar, rtlRow(isRtl)]}>
              <DrevoLogo variant="light" size="xs" />
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => {
                  setSelectedCalendarSessionNum(undefined);
                  setShowCalendarModal(true);
                }}
                style={[styles.calendarChipBtn, rtlRow(isRtl)]}
              >
                <Calendar size={14} color={DREVO_COLORS.cobalt} />
                <Text style={styles.calendarChipBtnText}>{translate('common.ui_calendar')}</Text>
              </TouchableOpacity>
            </View>

            <View>
              <Text style={[styles.waveTitleH1, rtlText(isRtl)]}>
                {translate('common.ui_lessons_4')}
              </Text>
              <Text style={[styles.waveSubtitle, rtlText(isRtl)]}>
                {packagePass
                  ? translate('common.ui_value0_of_value1_sessions_completed', { value0: String(completedSessionsCount), value1: String(totalSessionsCount) })
                  : translate('common.ui_track_your_bookings_and_schedule')}
              </Text>
            </View>
          </View>
        </CobaltWaveHeader>

        <View style={styles.lessonsBodyWrap}>
          {liveBannersBlock}

          {renderActivePassOrSessionHud() || (
            <View style={[styles.noLessonsEmptyCard, DREVO_SHADOWS.card]}>
              <View style={styles.noLessonsIconBox}>
                <Calendar size={28} color={DREVO_COLORS.cobalt} />
              </View>
              <Text style={styles.noLessonsTitle}>
                {translate('common.ui_no_active_lessons_yet')}
              </Text>
              <Text style={styles.noLessonsSub}>
                {translate('common.ui_choose_a_verified_coach_and_training_package_in')}
              </Text>

              <View style={[styles.noLessonsBtns, rtlRow(isRtl)]}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => setActiveTab('coaches')}
                  style={[styles.noLessonsPrimaryBtn, DREVO_SHADOWS.button]}
                >
                  <Text style={styles.noLessonsPrimaryBtnText}>
                    {translate('common.ui_find_a_coach_2')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => setShowCalendarModal(true)}
                  style={styles.noLessonsOutlineBtn}
                >
                  <Text style={styles.noLessonsOutlineBtnText}>
                    {translate('common.ui_view_calendar')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {supportBannerBlock}
        </View>
      </ScrollView>
    );
  };

  // TAB 4: LEARN
  const renderLearnTab = () => {
    return (
      <ScrollView
        style={styles.tabScroll}
        contentContainerStyle={styles.learnScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <CobaltWaveHeader variant="compact" paddingBottom={22} isRtl={isRtl}>
          <View style={styles.lessonsHeaderInner}>
            <View style={[styles.lessonsTopBar, rtlRow(isRtl)]}>
              <DrevoLogo variant="light" size="xs" />
            </View>
            <Text style={[styles.waveTitleH1, rtlText(isRtl)]}>{translate('common.learn')}</Text>
          </View>
        </CobaltWaveHeader>

        <PrototypeLearnScreen
          isRtl={isRtl}
          activeSegment={learnSegment}
          onSegmentChange={setLearnSegment}
          initialLessonId={selectedLearnLessonId}
          onConsumeInitialLesson={() => setSelectedLearnLessonId(null)}
        />
      </ScrollView>
    );
  };

  // Resolve chat target safely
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
  const resolvedChatTarget = chatTarget || {
    bookingId: defaultBookingId,
    partnerName:
      activeSession?.instructorName ||
      packagePass?.instructorName ||
      activeVerifiedInstructors[0]?.name ||
      (translate('common.ui_instructor')),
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

  // Spotlight guide steps
  const spotlightSteps = [
    {
      titleKey: 'learning.guideStep1Title',
      bodyKey: 'learning.guideStep1Body',
      ctaKey: 'learning.guideNext',
    },
    {
      titleKey: 'learning.guideStep2Title',
      bodyKey: 'learning.guideStep2Body',
      ctaKey: 'learning.guideNext',
    },
    {
      titleKey: 'learning.guideStep3Title',
      bodyKey: 'learning.guideStep3Body',
      ctaKey: 'learning.guideFinish',
    },
  ] as const;
  const currentGuide = spotlightSteps[guideStep] || spotlightSteps[0];
  const isLastGuide = guideStep >= spotlightSteps.length - 1;

  return (
    <View style={styles.root}>
      {sectionTab === 'home' && renderHomeTab()}
      {sectionTab === 'coaches' && renderCoachesTab()}
      {sectionTab === 'lessons' && renderLessonsTab()}
      {sectionTab === 'learn' && renderLearnTab()}

      {/* Prototype Book Next Slot & Reschedule */}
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
              translate('common.ui_coach_matched_for_your_request')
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

      {/* Lesson Detail -> Live -> Rate -> Rated Modal */}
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
            lessonScenarioTarget?.passSession?.sessionNumber || activeSession?.sessionNumber || 1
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
            lessonScenarioTarget?.passSession?.sessionNumber || activeSession?.sessionNumber || 1;
          const alreadyDone =
            lessonScenarioTarget?.passSession?.status === 'completed' ||
            activeSession?.status === 'completed';
          if (!alreadyDone) {
            setShowBookingSuccessToast(translate('common.ui_you_can_rate_this_lesson_after_your_coach_comple'));
            return false;
          }
          const res = await ApiService.submitInstructorRating(coachId, {
            sessionId: sessId,
            sessionNumber: sessNum,
            packagePassId: packagePass?.id,
            studentId: studentProfile.id || '',
            studentName: studentProfile.name || (translate('common.ui_drevo_learner')),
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

      {showEscrowLedger && <PaymentHistoryWindow onClose={() => setShowEscrowLedger(false)} />}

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

      <BookingMeetingPointChatModal
        isOpen={showChatModal}
        onClose={() => {
          setShowChatModal(false);
          setChatTarget(null);
        }}
        bookingId={resolvedChatTarget.bookingId}
        currentRole="student"
        currentUserName={studentProfile.name || (translate('common.ui_student'))}
        partnerName={resolvedChatTarget.partnerName}
        partnerAvatar={resolvedChatTarget.partnerAvatar}
        pickupLocation={resolvedChatTarget.pickupLocation}
        recipientRole={resolvedChatTarget.recipientRole}
        recipientId={resolvedChatTarget.recipientId}
        requestId={resolvedChatTarget.requestId}
        driverId={resolvedChatTarget.driverId}
        centerId={resolvedChatTarget.centerId}
        studentId={studentProfile.id || ''}
      />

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
              (translate('common.ui_instructor'))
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
        studentName={studentProfile.name || (translate('common.ui_student'))}
        isRtl={isRtl}
        onRatingSubmitted={(newRating, count) => {
          const coachId =
            selectedRatingCoach?.id ||
            activeSession?.instructorId ||
            packagePass?.instructorId ||
            '';
          setInstructors((prev) =>
            prev.map((inst) =>
              inst.id === coachId ? { ...inst, rating: newRating, reviewsCount: count } : inst
            )
          );
          void refreshAllDataFromDb();
          setShowBookingSuccessToast(
            translate('common.ui_rating_submitted_successfully_value0', { value0: String(newRating) })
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
            const matchingDrv = matchingReq?.proposedDrivers?.find(
              (d) => d.driverId === coach.id
            );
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
        <DrevoModal
          visible={true}
          onClose={() => setPackagePickerCoach(null)}
          isRtl={isRtl}
          title={translate('common.ui_choose_your_package_with_coach')}
          subtitle={`${isRtl ? packagePickerCoach.nameAr : packagePickerCoach.name} · ${
            packagePickerCoach.vehicleModel
          }`}
          footer={
            <View style={[styles.pickerFooterRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setPackagePickerCoach(null)}
                style={styles.pickerCancelBtn}
              >
                <Text style={styles.pickerCancelText}>{translate('common.ui_cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => {
                  const baseChosen =
                    activePackagesList.find(
                      (p) => p.id === (pickerSelectedPackageId || lowestPackage.id)
                    ) || lowestPackage;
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
                style={styles.pickerCheckoutBtn}
              >
                <Text style={styles.pickerCheckoutText}>
                  {(() => {
                    const chosen =
                      activePackagesList.find(
                        (p) => p.id === (pickerSelectedPackageId || lowestPackage.id)
                      ) || lowestPackage;
                    const displayEgp = resolveCustomerDisplayPrice({
                      pkg: chosen,
                      coach: packagePickerCoach,
                      mode: pricingDisplayMode,
                    });
                    return translate('common.ui_continue_to_checkout_value0_egp', { value0: String(displayEgp.toLocaleString()) });
                  })()}
                </Text>
              </TouchableOpacity>
            </View>
          }
        >
          <View style={styles.pickerStack}>
            {activePackagesList.map((pkg) => {
              const picked = (pickerSelectedPackageId || lowestPackage.id) === pkg.id;
              const pickerDur = resolveSessionDurationMinutes(packagePickerCoach);
              const pickerLessons = calculatePackageSessionsCount(pkg.hours, pickerDur);
              const priceEgp = resolveCustomerDisplayPrice({
                pkg,
                coach: packagePickerCoach,
                mode: pricingDisplayMode,
              });
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={pkg.id}
                  activeOpacity={0.85}
                  onPress={() => setPickerSelectedPackageId(pkg.id)}
                  style={[styles.pickerPkgCard, rtlRow(isRtl), picked ? styles.pickerPkgCardActive : undefined]}
                >
                  <View style={styles.pickerPkgLeft}>
                    <View style={[styles.pickerPkgTitleRow, rtlRow(isRtl)]}>
                      <Text style={styles.pickerPkgTitle}>
                        {isRtl ? pkg.titleAr : pkg.title}
                      </Text>
                      {pkg.isRecommended && (
                        <Text style={styles.pickerPopularText}>
                          ★ {translate('common.ui_popular')}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.pickerPkgSub,
                        rtlText(isRtl),
                        { fontVariant: ['tabular-nums'] as const },
                      ]}
                    >
                      {pkg.hours} {translate('common.ui_hrs')} · {pickerLessons}{' '}
                      {translate('common.ui_lessons_5')} ·{' '}
                      {formatSessionDurationLabel(pickerDur, isRtl, true)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.pickerPkgPrice,
                      { fontVariant: ['tabular-nums'] as const },
                    ]}
                  >
                    {priceEgp.toLocaleString()} {translate('common.ui_egp')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </DrevoModal>
      )}

      {/* Drevo Reels Feed */}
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

      {/* Full GPS Map View Modal */}
      <Modal
        visible={showNearbyMapModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowNearbyMapModal(false)}
      >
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
      </Modal>

      {/* Emergency SOS Modal */}
      <EmergencySosModal
        isOpen={showSosModal}
        onClose={() => setShowSosModal(false)}
        instructorName={activeSession?.instructorName || packagePass?.instructorName}
        instructorPhone={packagePass?.instructorPhone}
        isRtl={isRtl}
      />

      {/* Skill Passport Modal */}
      <DrevoModal
        visible={showSkillPassportModal}
        onClose={() => setShowSkillPassportModal(false)}
        isRtl={isRtl}
        title={translate('common.ui_certified_driving_skill_passport')}
        subtitle={
          translate('common.ui_verified_practical_skill_assessment_record')
        }
      >
        <SkillPassportView />
      </DrevoModal>

      {/* Progress & Roadmap Modal */}
      <DrevoModal
        visible={showProgressModal}
        onClose={() => setShowProgressModal(false)}
        isRtl={isRtl}
        fullHeight
        title={translate('common.ui_progress_roadmap')}
        subtitle={
          translate('common.ui_practical_hours_roadmap_moroor_readiness')
        }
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
      </DrevoModal>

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
                void ApiService.updateCenterBookingStatus(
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

      {/* Coach Booking Journey Modal */}
      <CoachBookingJourneyModal
        isOpen={Boolean(journeyTarget)}
        instructor={journeyTarget?.instructor || null}
        isRtl={isRtl}
        isMyCoach={Boolean(
          journeyTarget?.instructor && packagePass?.instructorId === journeyTarget.instructor.id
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
              void ApiService.updateCenterBookingStatus(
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

      {/* Notifications Overlay */}
      <NotificationsSheet
        isOpen={showNotificationsDrawer}
        onClose={() => setShowNotificationsDrawer(false)}
        onOpenItem={() => { setShowNotificationsDrawer(false); setActiveTab(hasSelectedInstructor ? 'lessons' : 'coaches'); }}
      />

      {/* Coaches Filters Bottom Sheet */}
      <DrevoModal
        visible={showFiltersSheet}
        onClose={() => setShowFiltersSheet(false)}
        isRtl={isRtl}
        title={translate('common.ui_filters')}
        footer={
          <View style={styles.filterFooterStack}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setShowFiltersSheet(false)}
              style={[styles.applyFiltersBtn, DREVO_SHADOWS.button]}
            >
              <Text style={styles.applyFiltersBtnText}>
                {translate('common.ui_show_value0_coaches', { value0: String(rankedMatches.length) })}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => {
                setBrowseAreas(savedAreaList.length > 0 ? savedAreaList : 'all');
                resetBookingPreferences();
                setShowFiltersSheet(false);
              }}
              style={styles.resetFiltersBtn}
            >
              <Text style={styles.resetFiltersBtnText}>
                {translate('common.ui_reset_filters_2')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      >
        <View style={styles.filterSheetBody}>
          {/* Training Areas (Browse Filter — does not overwrite saved learning area) */}
          <View style={styles.filterGroup}>
            <Text style={[styles.filterGroupTitle, rtlText(isRtl)]}>
              {translate('common.ui_filter_by_area')}
            </Text>
            <View style={[styles.filterWrapRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setBrowseAreas('all')}
                style={[styles.chipPill, browseAreas === 'all' ? styles.chipPillActive : undefined]}
              >
                <Text
                  style={[
                    styles.chipPillText,
                    browseAreas === 'all' ? styles.chipPillTextActive : undefined,
                  ]}
                >
                  {translate('common.ui_all_areas')}
                </Text>
              </TouchableOpacity>
              {orderedBrowseRegions.map((reg) => {
                const selected = browseAreas !== 'all' && browseAreas.includes(reg.en);
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={reg.key}
                    activeOpacity={0.85}
                    onPress={() => toggleBrowseArea(reg.en)}
                    style={[styles.chipPill, selected ? styles.chipPillActive : undefined]}
                  >
                    <Text
                      style={[
                        styles.chipPillText,
                        selected ? styles.chipPillTextActive : undefined,
                      ]}
                    >
                      {isRtl ? reg.ar : reg.en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Preferred Day */}
          <View style={styles.filterGroup}>
            <Text style={[styles.filterGroupTitle, rtlText(isRtl)]}>
              {translate('common.ui_preferred_day')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.filterDayScroll, rtlRow(isRtl)]}
            >
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => updateBookingPreferences({ selectedDateIso: 'all' })}
                style={[styles.chipPill, selectedDateIso === 'all' ? styles.chipPillActive : undefined]}
              >
                <Text
                  style={[
                    styles.chipPillText,
                    selectedDateIso === 'all' ? styles.chipPillTextActive : undefined,
                  ]}
                >
                  {translate('common.ui_any_day')}
                </Text>
              </TouchableOpacity>
              {upcomingDates.slice(0, 7).map((d) => {
                const active = selectedDateIso === d.isoDate;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={d.isoDate}
                    activeOpacity={0.85}
                    onPress={() => updateBookingPreferences({ selectedDateIso: d.isoDate })}
                    style={[styles.chipPill, active ? styles.chipPillActive : undefined]}
                  >
                    <Text style={[styles.chipPillText, active ? styles.chipPillTextActive : undefined]}>
                      {isRtl ? d.displayLabelAr : d.displayLabelEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Preferred Time */}
          <View style={styles.filterGroup}>
            <Text style={[styles.filterGroupTitle, rtlText(isRtl)]}>
              {translate('common.ui_preferred_time')}
            </Text>
            <View style={[styles.filterWrapRow, rtlRow(isRtl)]}>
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
                  <TouchableOpacity accessibilityRole="button"
                    key={sh.id}
                    activeOpacity={0.85}
                    onPress={() => updateBookingPreferences({ selectedShift: sh.id })}
                    style={[styles.chipPill, active ? styles.chipPillActive : undefined]}
                  >
                    <Text style={[styles.chipPillText, active ? styles.chipPillTextActive : undefined]}>
                      {isRtl ? sh.ar : sh.en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Transmission (Gear) */}
          <View style={styles.filterGroup}>
            <Text style={[styles.filterGroupTitle, rtlText(isRtl)]}>
              {translate('common.ui_gear')}
            </Text>
            <View style={[styles.filterWrapRow, rtlRow(isRtl)]}>
              {(['automatic', 'manual'] as const).map((tr) => {
                const active = studentProfile.transmission === tr;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={tr}
                    activeOpacity={0.85}
                    onPress={() => {
                      const updated = { ...studentProfile, transmission: tr };
                      setStudentProfile(updated);
                      ApiService.saveStudent({
                        id: studentProfile.id,
                        ...updated,
                      }).catch(() => {});
                    }}
                    style={[styles.chipPill, active ? styles.chipPillActive : undefined]}
                  >
                    <Text style={[styles.chipPillText, active ? styles.chipPillTextActive : undefined]}>
                      {tr === 'automatic'
                        ? translate('common.ui_automatic_2')
                        : translate('common.ui_manual_2')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Coach Gender Preference */}
          <View style={styles.filterGroup}>
            <Text style={[styles.filterGroupTitle, rtlText(isRtl)]}>
              {translate('common.ui_coach_gender_2')}
            </Text>
            <View style={[styles.filterWrapRow, rtlRow(isRtl)]}>
              {(['all', 'female', 'male'] as const).map((g) => {
                const active = filterGender === g;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={g}
                    activeOpacity={0.85}
                    onPress={() => updateBookingPreferences({ genderFilter: g })}
                    style={[styles.chipPill, active ? styles.chipPillActive : undefined]}
                  >
                    <Text style={[styles.chipPillText, active ? styles.chipPillTextActive : undefined]}>
                      {g === 'all'
                        ? translate('common.ui_all')
                        : g === 'female'
                        ? translate('common.ui_female_2')
                        : translate('common.ui_male_2')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </DrevoModal>

      {/* Spotlight Walkthrough Guide Overlay */}
      <Modal
        visible={showSpotlightGuide}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSpotlightGuide(false)}
      >
        <View style={styles.guideOverlay}>
          <View style={[styles.guideCard, DREVO_SHADOWS.card]}>
            <View style={[styles.guideTopRow, rtlRow(isRtl)]}>
              <View style={styles.guideStepPill}>
                <Text style={styles.guideStepText}>
                  {translate('common.ui_step_value0_of_value1', { value0: String(guideStep + 1), value1: String(spotlightSteps.length) })}
                </Text>
              </View>
              <TouchableOpacity accessibilityRole="button" onPress={() => setShowSpotlightGuide(false)}>
                <Text style={styles.guideSkipText}>{translate('common.ui_skip')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.guideTextBlock}>
              <Text style={[styles.guideTitle, rtlText(isRtl)]}>
                {translate(currentGuide.titleKey)}
              </Text>
              <Text style={[styles.guideBody, rtlText(isRtl)]}>
                {translate(currentGuide.bodyKey)}
              </Text>
            </View>

            <View style={[styles.guideBottomRow, rtlRow(isRtl)]}>
              <View style={[styles.guideDotsRow, rtlRow(isRtl)]}>
                {spotlightSteps.map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.guideDot,
                      idx === guideStep
                        ? { width: 20, backgroundColor: DREVO_COLORS.cobalt }
                        : undefined,
                    ]}
                  />
                ))}
              </View>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => {
                  if (isLastGuide) {
                    setShowSpotlightGuide(false);
                  } else {
                    setGuideStep((s) => s + 1);
                  }
                }}
                style={styles.guideCtaBtn}
              >
                <Text style={styles.guideCtaBtnText}>
                  {translate(currentGuide.ctaKey)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  tabScroll: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  homeScrollContent: {
    paddingBottom: 32,
  },
  heroHeaderInner: {
    gap: 12,
  },
  heroLogoRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroUserRow: {
    alignItems: 'flex-start',
    gap: 14,
  },
  heroAvatarBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroGreetWrap: {
    flex: 1,
    minWidth: 0,
  },
  heroGreetLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: '#DCE4FF',
  },
  heroGreetTitle: {
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginTop: 1,
  },
  heroAreaRow: {
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 5,
  },
  heroGreetSub: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: '#DCE4FF',
  },
  heroBellBtn: {
    width: 44,
    height: 44,
    borderRadius: DREVO_RADII.button,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroBellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: DREVO_COLORS.amber,
    borderWidth: 2,
    borderColor: DREVO_COLORS.cobalt,
  },
  heroOverlapWrap: {
    marginTop: -32,
    paddingHorizontal: 20,
    zIndex: 10,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.sheetTop,
    padding: 18,
  },
  heroCardStack: {
    gap: 10,
  },
  heroCardTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroStatusPill: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: 'center',
    gap: 6,
  },
  heroStatusPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  heroAllLinkRow: {
    alignItems: 'center',
    gap: 3,
  },
  heroAllLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  heroCardHeading: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    letterSpacing: -0.3,
  },
  heroCardSubtext: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  heroBtnPair: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  heroPrimaryBtn: {
    flex: 1,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFullPrimaryBtn: {
    width: '100%',
    height: 52,
    paddingHorizontal: 20,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPrimaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroChatBtn: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: DREVO_RADII.control,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroChatBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  homeBodySections: {
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 20,
  },
  bannersStack: {
    gap: 10,
  },
  pickupAlertBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
    gap: 10,
  },
  pickupAlertTop: {
    alignItems: 'flex-start',
    gap: 10,
  },
  pickupAlertIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupAlertTextCol: {
    flex: 1,
    minWidth: 0,
  },
  pickupAlertEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: DREVO_COLORS.emerald,
  },
  pickupAlertTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    marginTop: 2,
  },
  pickupAlertMsg: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  pickupAlertBtns: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    flexWrap: 'wrap',
  },
  alertPrimaryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 5,
  },
  alertPrimaryBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  alertOutlineBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  alertOutlineBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  rematchCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amber,
    gap: 12,
  },
  rematchTop: {
    alignItems: 'flex-start',
    gap: 10,
  },
  rematchTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  rematchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  rematchBody: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 18,
    marginTop: 2,
  },
  rematchCoachBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rematchCoachLeft: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  rematchCoachMeta: {
    flex: 1,
    minWidth: 0,
  },
  rematchCoachName: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  rematchCoachSub: {
    fontSize: 11,
    color: DREVO_COLORS.emerald,
    marginTop: 2,
  },
  rematchBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 6,
  },
  rematchBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  quickTile: {
    width: '24%',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  quickTileBox: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTileLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  stripSection: {
    gap: 12,
  },
  stripHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stripTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    letterSpacing: -0.25,
  },
  stripSeeAll: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  horizontalStripContent: {
    gap: 12,
    paddingRight: 4,
  },
  coachTeaserCard: {
    width: 164,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  coachTeaserAvatarWrap: {
    position: 'relative',
  },
  coachTeaserShield: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coachTeaserNameCol: {
    width: '100%',
    alignItems: 'center',
    gap: 2,
  },
  coachTeaserName: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  coachTeaserVehicle: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  coachTeaserRatingRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  coachTeaserRatingVal: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  coachTeaserMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  coachTeaserPriceFooter: {
    width: '100%',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 4,
  },
  coachTeaserFrom: {
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  coachTeaserPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  videoTeaserCard: {
    width: 236,
    gap: 8,
  },
  videoPosterBox: {
    width: '100%',
    height: 132,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: DREVO_COLORS.ink,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    position: 'relative',
  },
  videoPosterImg: {
    width: '100%',
    height: '100%',
  },
  videoPosterOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,18,48,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPlayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,0,0,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ytPillOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: 'rgba(10,18,48,0.82)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ytPillOverlayText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  durPillOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: 'rgba(10,18,48,0.82)',
  },
  durPillOverlayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  videoProgressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  videoProgressFill: {
    height: '100%',
    backgroundColor: DREVO_COLORS.amber,
  },
  videoTeaserTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  supportCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  supportLeft: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  supportIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  supportTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  supportSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  supportCallBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportCallText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  coachesTabRoot: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  coachesHeader: {
    paddingHorizontal: 20,
    paddingBottom: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  coachesHeaderLeft: {
    flex: 1,
    minWidth: 0,
  },
  coachesHeaderTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    letterSpacing: -0.4,
  },
  coachesAreaRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  coachesAreaText: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    flexShrink: 1,
  },
  coachesSmartCount: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  coachesResetAreaText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  matchesCountRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  matchesRefreshBtn: {
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#EBF0FF',
  },
  matchesUpdatingText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  coachesHeaderRight: {
    alignItems: 'center',
    gap: 8,
  },
  headerSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: DREVO_RADII.control,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerSquareBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  filterDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: DREVO_COLORS.cobalt,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  coachesControlsWrap: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 10,
  },
  searchFilterRow: {
    alignItems: 'center',
    gap: 8,
  },
  coachesSearchInputWrap: {
    flex: 1,
    height: 52,
    paddingHorizontal: 14,
    borderRadius: DREVO_RADII.control,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    gap: 10,
  },
  coachesSearchInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  filterSquareBtn: {
    width: 52,
    height: 52,
    borderRadius: DREVO_RADII.control,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  segmentedTrack: {
    padding: 4,
    borderRadius: 16,
    backgroundColor: '#E9ECF3',
    gap: 4,
  },
  segmentedBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentedBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  segmentedBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  segmentedBtnTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  coachesMapBody: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  coachesListContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  coachesDiscoveryStack: {
    gap: 14,
  },
  activeBookingBanner: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  activeBookingBannerTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  activeBookingBannerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  activeBookingBannerSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 16,
  },
  goToLessonsBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  goToLessonsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  customReqsStack: {
    gap: 12,
  },
  customReqCard: {
    padding: 16,
    borderRadius: DREVO_RADII.sheet,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 12,
  },
  customReqHeaderRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  customReqMetaCol: {
    flex: 1,
    minWidth: 180,
    gap: 3,
  },
  customReqTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  customReqSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  customReqActionRow: {
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  customReqStatusLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  coordChatChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 4,
  },
  coordChatChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  coordStatusChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  coordStatusChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  coordCancelLink: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    textDecorationLine: 'underline',
    paddingHorizontal: 4,
  },
  pendingInfoNote: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  pendingInfoNoteText: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 16,
  },
  proposedDriversStack: {
    gap: 12,
  },
  proposedDriverCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
  },
  proposedTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  proposedLeftRow: {
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  proposedMetaCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  proposedNameRow: {
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  proposedName: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  proposedVerifiedTag: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  proposedStatsRow: {
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  proposedRatingTap: {
    alignItems: 'center',
    gap: 3,
  },
  proposedRatingVal: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  proposedRatingCount: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  proposedDot: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
  },
  proposedCar: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
    maxWidth: 120,
  },
  proposedGear: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  proposedAreaRow: {
    alignItems: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  proposedAreaText: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    maxWidth: 150,
  },
  proposedDistText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  proposedPriceCol: {
    alignItems: 'flex-end',
  },
  proposedPriceStrike: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    textDecorationLine: 'line-through',
  },
  proposedPriceMain: {
    fontSize: 14,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
  },
  proposedPriceCurr: {
    fontSize: 10,
    fontWeight: '400',
    color: DREVO_COLORS.inkMuted,
  },
  proposedDeltaLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  proposedAvailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
    marginTop: 2,
  },
  proposedSlotsRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  proposedSlotsTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  proposedSlotChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  proposedSlotChipActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  proposedSlotChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  proposedMediaWrap: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  proposedBtnsRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  proposedBookBtn: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  proposedBookBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  proposedChatBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 5,
  },
  proposedChatBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  proposedReelsBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    gap: 5,
  },
  proposedReelsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  exclusiveBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  exclusiveBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    flex: 1,
  },
  expandBeyondBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  expandBeyondBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  noCoachesCard: {
    padding: 20,
    borderRadius: DREVO_RADII.sheet,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 16,
  },
  noCoachesCentered: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  noCoachesIconBox: {
    width: 72,
    height: 72,
    borderRadius: DREVO_RADII.sheet,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noCoachesTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  noCoachesSub: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
  },
  noCoachesCtaCol: {
    width: '100%',
    gap: 8,
    paddingTop: 4,
  },
  requestCoachBtn: {
    width: '100%',
    height: 52,
    paddingHorizontal: 20,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  requestCoachBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  clearFiltersBtn: {
    width: '100%',
    height: 48,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearFiltersBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  noCentersBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  noCentersText: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  changeAreaLink: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  matchesWrap: {
    gap: 12,
  },
  matchesCountLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    paddingHorizontal: 4,
  },
  matchesList: {
    gap: 12,
  },
  coachListCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    alignItems: 'flex-start',
    gap: 14,
  },
  coachListInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  coachListNameRow: {
    alignItems: 'center',
    gap: 6,
  },
  coachListName: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
  },
  coachListAreaCar: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  coachListMetaRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  coachListRatingPill: {
    alignItems: 'center',
    gap: 3,
  },
  coachListRatingVal: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  coachListMetaMuted: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    flexShrink: 1,
  },
  coachListPointsText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  myCoachPill: {
    alignSelf: 'flex-start',
    marginTop: 2,
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    justifyContent: 'center',
  },
  myCoachPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  coachListPriceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  coachListFromLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  coachListPriceVal: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  lessonsScrollContent: {
    paddingBottom: 32,
    gap: 16,
  },
  learnScrollContent: {
    paddingBottom: 32,
    gap: 14,
  },
  lessonsHeaderInner: {
    gap: 12,
  },
  lessonsTopBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  calendarChipBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 6,
  },
  calendarChipBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  waveTitleH1: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  waveSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: '#DCE4FF',
    marginTop: 2,
  },
  lessonsBodyWrap: {
    paddingHorizontal: 16,
    gap: 16,
  },
  hudRoot: {
    gap: 14,
  },
  passCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    gap: 14,
  },
  passTopRow: {
    alignItems: 'center',
    gap: 12,
  },
  passCoachMeta: {
    flex: 1,
    minWidth: 0,
  },
  passCoachName: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  passPkgName: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  passChatIconBtn: {
    width: 44,
    height: 44,
    borderRadius: DREVO_RADII.control,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  passProgressSection: {
    gap: 8,
  },
  passProgressTextRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  passHrsDone: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  passLessonsLeft: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  passProgressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    overflow: 'hidden',
  },
  passProgressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  passScheduleLinkRow: {
    justifyContent: 'flex-end',
  },
  fullScheduleBtn: {
    alignItems: 'center',
    gap: 4,
  },
  fullScheduleText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  bookNextSlotBtn: {
    width: '100%',
    height: 52,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bookNextSlotBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  lessonRowsStack: {
    gap: 10,
  },
  lessonRowCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    gap: 12,
  },
  lessonRowHeader: {
    alignItems: 'center',
    gap: 12,
  },
  dateBadgeBox: {
    width: 56,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBadgeDow: {
    fontSize: 11,
    fontWeight: '700',
  },
  dateBadgeNum: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
  },
  lessonRowInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  lessonRowTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  lessonRowSub: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  lessonStatusChip: {
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonStatusChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  lessonActionBtnsRow: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  lessonViewBtn: {
    flex: 1,
    height: 46,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonViewBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  lessonChatBtn: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: DREVO_RADII.control,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lessonChatBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  emptyLessonsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  emptyLessonsText: {
    fontSize: 15,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
  },
  emptyLessonsCta: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyLessonsCtaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  utilityRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  utilityLeft: {
    alignItems: 'center',
    gap: 10,
  },
  utilityCobaltLink: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  utilityDot: {
    color: DREVO_COLORS.borderStrong,
  },
  utilityInkLink: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  utilityResetLink: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
    textDecorationLine: 'underline',
  },
  noLessonsEmptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.sheet,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  noLessonsIconBox: {
    width: 64,
    height: 64,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noLessonsTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  noLessonsSub: {
    fontSize: 15,
    lineHeight: 22,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  noLessonsBtns: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 6,
  },
  noLessonsPrimaryBtn: {
    height: 52,
    paddingHorizontal: 20,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noLessonsPrimaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  noLessonsOutlineBtn: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: DREVO_RADII.control,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noLessonsOutlineBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  pickerFooterRow: {
    alignItems: 'center',
    gap: 8,
  },
  pickerCancelBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  pickerCheckoutBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCheckoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pickerStack: {
    gap: 10,
  },
  pickerPkgCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pickerPkgCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  pickerPkgLeft: {
    flex: 1,
    minWidth: 0,
  },
  pickerPkgTitleRow: {
    alignItems: 'center',
    gap: 8,
  },
  pickerPkgTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pickerPopularText: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  pickerPkgSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  pickerPkgPrice: {
    fontSize: 14,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
  },
  filterFooterStack: {
    gap: 8,
  },
  applyFiltersBtn: {
    width: '100%',
    height: 52,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyFiltersBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  resetFiltersBtn: {
    width: '100%',
    height: 44,
    borderRadius: DREVO_RADII.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetFiltersBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  filterSheetBody: {
    gap: 18,
  },
  filterGroup: {
    gap: 8,
  },
  filterGroupTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  filterWrapRow: {
    flexWrap: 'wrap',
    gap: 8,
  },
  filterDayScroll: {
    gap: 8,
  },
  chipPill: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipPillActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  chipPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  chipPillTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  guideOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10,18,48,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  guideCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: DREVO_RADII.sheet,
    padding: 20,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 16,
  },
  guideTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guideStepPill: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    justifyContent: 'center',
  },
  guideStepText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  guideSkipText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  guideTextBlock: {
    gap: 6,
  },
  guideTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  guideBody: {
    fontSize: 14,
    lineHeight: 21,
    color: DREVO_COLORS.inkSecondary,
  },
  guideBottomRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  guideDotsRow: {
    alignItems: 'center',
    gap: 6,
  },
  guideDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D6E0FF',
  },
  guideCtaBtn: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: DREVO_RADII.control,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideCtaBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
