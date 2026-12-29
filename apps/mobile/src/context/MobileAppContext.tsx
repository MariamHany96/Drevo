import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveRescueDispatch,
  AppRole,
  CenterBookingRequest,
  CenterPoint,
  Coordinates,
  CoursePackage,
  DeviceType,
  DisputeRecord,
  EscrowLedgerEntry,
  Gender,
  Instructor,
  Language,
  LessonSession,
  MarketplaceCar,
  PackageBookingStrategy,
  PartnerNotification,
  PaymentTransaction,
  PlatformSettings,
  PricingDisplayMode,
  RejectionLogRecord,
  ReschedulePromptNotification,
  ServiceCenter,
  ShiftId,
  SkillItem,
  StudentPackagePass,
  StudentProfile,
  TrainingCenter,
  TransmissionType,
  WarningLight,
  WhatsappOutboundLog,
  GarageVehicle,
} from '../core/types';
import {
  doesInstructorMatchGenderPolicy,
  type InstructorGenderFilter,
} from '../core/booking/genderFilter';
import {
  COURSE_PACKAGES,
  INITIAL_SKILLS,
  MARKETPLACE_CARS,
  MOCK_GARAGE_VEHICLE,
} from '../core/data/seedCatalog';
import { AppState } from 'react-native';
import { ApiService, type FinanceTotals } from '../core/api/apiService';
import { getSessionToken, loadSession, onSessionEnded } from '../core/api/apiBase';
import { createStoreActions, loadIdentity, pickActiveSession, reschedulePrompts, skillsFromLessons, toLessonSession } from '../core/client/storeActions';
import {
  AlternateScheduleSuggestion,
  SHIFT_MAP,
  UpcomingDateOption,
  buildDateOptionFromIso,
  doesInstructorMatchDateAndShift,
  getAlternateAvailability,
  getShiftCountsForDate,
  getUpcomingDates,
  normalizeShiftId,
} from '../core/booking/shiftSchedule';
import { doesInstructorCoverArea } from '../core/booking/matchingAlgorithm';
import {
  getNativeNotificationPermission,
  requestNativeNotificationPermission,
  sendNativeLocalNotification,
  storageGet,
  storageSet,
} from '../services/nativeBridge';
import { authenticateWithBiometrics } from '../services/biometrics';
import { getDeviceToken, onPushActivity, registerForPush } from '../services/notifications';
import { setTextLanguage, translate } from '@helpers/translate';
import { isRtlLanguage, normalizeLanguage, LANGUAGE_STORAGE_KEY } from '../i18n';

export interface BookingPreferences {
  selectedDateIso: string | 'all';
  selectedShift: ShiftId | 'all';
  area: string;
  transmission: TransmissionType | 'all';
  genderFilter: InstructorGenderFilter;
}

export interface FilteredAvailabilityResult {
  matchingDrivers: Instructor[];
  scopedDriversCount: number;
  shiftCounts: Record<ShiftId, number>;
  selectedDateOption: UpcomingDateOption | null;
  alternatives: {
    sameDateOtherShifts: AlternateScheduleSuggestion[];
    otherDatesSameShift: AlternateScheduleSuggestion[];
    nearestOpenOptions: AlternateScheduleSuggestion[];
  };
  fallbackMessageEn: string;
  fallbackMessageAr: string;
}

export type { StudentProfile };

export type AuthScreenType = 'splash' | 'welcome' | 'login' | null;

export function normalizeEgPhone(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('20') && digits.length >= 11) {
    return digits.slice(2).replace(/^0+/, '');
  }
  if (digits.startsWith('0') && digits.length >= 10) {
    return digits.slice(1);
  }
  return digits.slice(-10);
}

// Real instructors and training centers are loaded dynamically from the backend API
// (matching src/core/store/AppContext.tsx — no hardcoded fallback coaches or centers).

interface AppContextType {
  role: AppRole;
  setRole: (role: AppRole) => void;
  device: DeviceType;
  setDevice: (device: DeviceType) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  isRtl: boolean;

  authScreen: AuthScreenType;
  setAuthScreen: (screen: AuthScreenType) => void;
  isAppLockOn: boolean;
  turnOnAppLock: () => Promise<boolean>;
  /** False when the owner could not be verified. The lock then stays on. */
  turnOffAppLock: () => Promise<boolean>;
  saveAccountSession: (profile: StudentProfile) => Promise<void>;
  loginStudentByPhone: (
    phone: string
  ) => Promise<{ success: boolean; student?: StudentProfile; errorEn?: string; errorAr?: string }>;
  loginInstructorByPhone: (
    phone: string
  ) => Promise<{ success: boolean; instructor?: Instructor; errorEn?: string; errorAr?: string }>;
  continueAsGuest: () => void;
  signOutUser: () => Promise<void>;

  studentProfile: StudentProfile;
  setStudentProfile: React.Dispatch<React.SetStateAction<StudentProfile>>;
  selectedPackage: CoursePackage | null;
  setSelectedPackage: (pkg: CoursePackage | null) => void;
  skills: SkillItem[];
  activeSession: LessonSession | null;
  setActiveSession: React.Dispatch<React.SetStateAction<LessonSession | null>>;
  completeCurrentSession: (notes?: string, skillScores?: Record<string, number>) => Promise<{ success: boolean; error?: string; errorAr?: string }>;
  hasGraduated: boolean;
  setHasGraduated: (val: boolean) => void;

  instructorProfile: Instructor;
  setInstructorProfile: React.Dispatch<React.SetStateAction<Instructor>>;
  instructorEarnings: {
    totalEgp: number;
    pendingPayoutEgp: number;
    completedCount: number;
  };
  instructorVerificationStatus: 'approved' | 'in_review' | 'action_needed';

  activeRescue: ActiveRescueDispatch | null;
  setActiveRescue: React.Dispatch<React.SetStateAction<ActiveRescueDispatch | null>>;
  requestRescueService: (
    serviceType: 'flat_tire' | 'battery_jump' | 'towing_wensh' | 'mobile_mechanic' | 'emergency_fuel',
    customLocation?: string,
    gpsInfo?: { lat?: number; lng?: number; accuracyMeters?: number }
  ) => void;
  cancelRescue: () => void;
  completeRescue: () => void;

  garageVehicle: GarageVehicle;
  addGarageServiceRecord: (record: {
    title: string;
    titleAr: string;
    costEgp: number;
    serviceCenter: string;
    serviceCenterAr?: string;
    notes?: string;
    notesAr?: string;
  }) => void;
  updateMileage: (newMileage: number) => void;

  cars: MarketplaceCar[];
  selectedCarForInspection: MarketplaceCar | null;
  setSelectedCarForInspection: (car: MarketplaceCar | null) => void;
  comparedCarIds: string[];
  toggleCompareCar: (carId: string) => void;

  disputes: DisputeRecord[];
  resolveDispute: (disputeId: string, action: 'refund' | 'dismiss') => Promise<boolean>;
  pendingInstructors: Instructor[];
  setPendingInstructors: React.Dispatch<React.SetStateAction<Instructor[]>>;
  approveInstructor: (instructorId: string) => Promise<boolean>;
  rejectInstructor: (instructorId: string) => Promise<boolean>;
  requestDocsInstructor: (instructorId: string, note?: string) => Promise<boolean>;

  selectedWarningLight: WarningLight | null;
  setSelectedWarningLight: (wl: WarningLight | null) => void;
  selectedServiceCenter: ServiceCenter | null;
  setSelectedServiceCenter: (sc: ServiceCenter | null) => void;
  showOnboardingModal: boolean;
  setShowOnboardingModal: (show: boolean) => void;
  showInstructorDiscoveryModal: boolean;
  setShowInstructorDiscoveryModal: (show: boolean) => void;
  showBookingSuccessToast: string | null;
  setShowBookingSuccessToast: (msg: string | null) => void;

  instructors: Instructor[];
  setInstructors: React.Dispatch<React.SetStateAction<Instructor[]>>;

  packages: CoursePackage[];
  setPackages: React.Dispatch<React.SetStateAction<CoursePackage[]>>;
  createOrUpdatePackage: (pkg: Partial<CoursePackage>) => Promise<boolean>;
  deletePackage: (id: string) => Promise<boolean>;

  packagePass: StudentPackagePass | null;
  setPackagePass: React.Dispatch<React.SetStateAction<StudentPackagePass | null>>;
  purchasePackagePass: (
    instructor: Instructor,
    pkg: CoursePackage,
    strategy: PackageBookingStrategy,
    kickoffSlot?: { date: string; time: string },
    centerRequestMatch?: {
      requestId: string;
      driverId: string;
      slotId?: string;
      date: string;
      timeSlot: string;
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    },
    pickupSelection?: {
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    }
  ) => void;
  bookNextSessionSlot: ReturnType<typeof createStoreActions>['bookNextSessionSlot'];

  ledgerEntries: EscrowLedgerEntry[];
  setLedgerEntries: React.Dispatch<React.SetStateAction<EscrowLedgerEntry[]>>;
  showEscrowLedgerDrawer: boolean;
  setShowEscrowLedgerDrawer: (show: boolean) => void;
  showMultiSessionModal: boolean;
  setShowMultiSessionModal: (show: boolean) => void;
  executeAtomicMultiBooking: ReturnType<typeof createStoreActions>['executeAtomicMultiBooking'];
  confirmSessionByCoach: ReturnType<typeof createStoreActions>['confirmSessionByCoach'];
  requestRescheduleSession: ReturnType<typeof createStoreActions>['requestRescheduleSession'];
  acceptReschedule: ReturnType<typeof createStoreActions>['confirmSessionByCoach'];
  declineReschedule: ReturnType<typeof createStoreActions>['declineReschedule'];
  cancelStudentSession: ReturnType<typeof createStoreActions>['cancelStudentSession'];

  rescheduleNotifications: ReschedulePromptNotification[];
  setRescheduleNotifications: React.Dispatch<React.SetStateAction<ReschedulePromptNotification[]>>;
  activeReschedulePrompt: ReschedulePromptNotification | null;
  dismissReschedulePrompt: () => void;

  rejectionRecords: RejectionLogRecord[];
  rejectOrCancelSession: ReturnType<typeof createStoreActions>['rejectOrCancelSession'];
  adminReviewRejection: ReturnType<typeof createStoreActions>['adminReviewRejection'];

  onboardingType: 'role_select' | 'student' | 'instructor' | 'center' | null;
  setOnboardingType: (type: 'role_select' | 'student' | 'instructor' | 'center' | null) => void;
  startRoleSelection: () => void;
  startStudentOnboarding: () => void;
  startInstructorOnboarding: () => void;
  startCenterOnboarding: () => void;
  finishOnboarding: () => void;

  trainingCenters: TrainingCenter[];
  setTrainingCenters: React.Dispatch<React.SetStateAction<TrainingCenter[]>>;
  activeCenterId: string | null;
  setActiveCenterId: React.Dispatch<React.SetStateAction<string | null>>;
  centerRequests: CenterBookingRequest[];
  setCenterRequests: React.Dispatch<React.SetStateAction<CenterBookingRequest[]>>;
  partnerNotifications: PartnerNotification[];
  refreshCenterEcosystem: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllStudentNotificationsRead: () => Promise<void>;
  markAllCoachNotificationsRead: () => Promise<void>;
  notificationPermission: 'default' | 'granted' | 'denied' | 'unsupported';
  requestNotificationPermission: () => Promise<'granted' | 'denied' | 'default'>;

  platformSettings: PlatformSettings;
  pricingDisplayMode: PricingDisplayMode;
  updatePlatformSettings: (partial: Partial<PlatformSettings>) => Promise<boolean>;
  whatsappLogs: WhatsappOutboundLog[];
  refreshWhatsappLogs: () => Promise<void>;

  payments: PaymentTransaction[];
  setPayments: React.Dispatch<React.SetStateAction<PaymentTransaction[]>>;
  showPaymentModal: boolean;
  setShowPaymentModal: (show: boolean) => void;
  pendingPaymentPackage: {
    instructor: Instructor;
    pkg: CoursePackage;
    strategy: PackageBookingStrategy;
    kickoffSlot?: { date: string; time: string };
    centerRequestMatch?: {
      requestId: string;
      driverId: string;
      slotId?: string;
      date: string;
      timeSlot: string;
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    };
    selectedPoint?: CenterPoint;
    pickupCoordinates?: Coordinates;
  } | null;
  setPendingPaymentPackage: (p: {
    instructor: Instructor;
    pkg: CoursePackage;
    strategy: PackageBookingStrategy;
    kickoffSlot?: { date: string; time: string };
    centerRequestMatch?: {
      requestId: string;
      driverId: string;
      slotId?: string;
      date: string;
      timeSlot: string;
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    };
  } | null) => void;
  executePaymentCheckout: ReturnType<typeof createStoreActions>['executePaymentCheckout'];
  refreshAllDataFromDb: () => Promise<void>;

  bookingPreferences: BookingPreferences;
  setBookingPreferences: React.Dispatch<React.SetStateAction<BookingPreferences>>;
  updateBookingPreferences: (partial: Partial<BookingPreferences>) => void;
  resetBookingPreferences: () => void;
  updateStudentGender: (gender: Gender) => void;
  filterInstructorsByAvailability: (
    overridePrefs?: Partial<BookingPreferences>,
    sourceList?: Instructor[]
  ) => FilteredAvailabilityResult;
  matchingInstructorsResult: FilteredAvailabilityResult;
  /** Who the server says is signed in. */
  /** Money totals for administrators, worked out by the server. */
  financeTotals: FinanceTotals;
  accountKind: 'guest' | 'student' | 'instructor' | 'admin' | 'center_user';
  lessons: LessonSession[];
  refreshAccount: () => Promise<unknown>;
  refreshPayment: ReturnType<typeof createStoreActions>['refreshPayment'];
  setLessonStatus: ReturnType<typeof createStoreActions>['setLessonStatus'];
  deleteAccount: () => Promise<{ success: boolean; error?: string; errorAr?: string }>;
}

/** A coach profile before anyone signs in, and again after sign-out. */
const EMPTY_COACH: Instructor = {
  id: '',
  name: '',
  nameAr: '',
  avatar: '',
  rating: 5.0,
  reviewsCount: 0,
  phone: '',
  vehicleModel: '',
  vehicleYear: 2024,
  transmission: 'automatic',
  locationArea: '',
  locationAreaAr: '',
  hourlyRateEgp: 350,
  bio: '',
  bioAr: '',
  verified: false,
  status: 'pending',
  badges: [],
  nationalIdNumber: '',
  licenseNumber: '',
  rokhsaExpiry: '',
  criminalRecordChecked: false,
  completedLessons: 0,
  passRate: 100,
  cancellationRate: 0,
  penaltyFinesTotalEgp: 0,
  rejectionCount30Days: 0,
};
const NO_TOTALS: FinanceTotals = { collectedEgp: 0, keptForLessonsEgp: 0, settledEgp: 0, refundedEgp: 0 };
const AppContext = createContext<AppContextType | undefined>(undefined);

/** Holds "1" while the app lock is on. */
const APP_LOCK_KEY = 'drivemate_face_id_phone';

export const MobileAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRoleState] = useState<AppRole>('student');
  const setRole = (nextRole: AppRole) => {
    setRoleState(nextRole);
  };
  const [device, setDevice] = useState<DeviceType>('iphone');
  const [language, setLanguageState] = useState<Language>('en');
  const isRtl = isRtlLanguage(language);
  setTextLanguage(language); // before the screens below draw, so translate() always matches them

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    void storageSet(LANGUAGE_STORAGE_KEY, lang);
  };

  const [authScreen, setAuthScreen] = useState<AuthScreenType>('splash');
  const [isAppLockOn, setIsAppLockOn] = useState(false);
  const authResolvedRef = useRef(false);

  const [studentProfile, setStudentProfile] = useState<StudentProfile>({
    name: '',
    phone: '',
    gender: '',
    area: 'New Cairo & 5th Settlement',
    areaAr: 'التجمع الخامس والقاهرة الجديدة',
    transmission: 'automatic',
    goals: [],
    goalsAr: [],
    idVerified: false,
    onboarded: false,
    completedHours: 0,
    totalRequiredHours: 20,
  });

  const [selectedPackage, setSelectedPackage] = useState<CoursePackage | null>(null);
  const [skills, setSkills] = useState<SkillItem[]>(INITIAL_SKILLS);
  const [activeSession, setActiveSession] = useState<LessonSession | null>(null);
  const [hasGraduated, setHasGraduated] = useState<boolean>(false);

  const [instructorProfile, setInstructorProfile] = useState<Instructor>(EMPTY_COACH);

  const [instructorEarnings, setInstructorEarnings] = useState({
    totalEgp: 0,
    pendingPayoutEgp: 0,
    completedCount: 0,
  });
  const [instructorVerificationStatus] = useState<'approved' | 'in_review' | 'action_needed'>('approved');

  const [activeRescue, setActiveRescue] = useState<ActiveRescueDispatch | null>(null);
  const [garageVehicle, setGarageVehicle] = useState<GarageVehicle>(MOCK_GARAGE_VEHICLE);
  const [cars] = useState<MarketplaceCar[]>(MARKETPLACE_CARS);
  const [selectedCarForInspection, setSelectedCarForInspection] = useState<MarketplaceCar | null>(null);
  const [comparedCarIds, setComparedCarIds] = useState<string[]>([]);

  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [pendingInstructors, setPendingInstructors] = useState<Instructor[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);

  const [packagePass, setPackagePass] = useState<StudentPackagePass | null>(null);

  const [rejectionRecords, setRejectionRecords] = useState<RejectionLogRecord[]>([]);

  const [selectedWarningLight, setSelectedWarningLight] = useState<WarningLight | null>(null);
  const [selectedServiceCenter, setSelectedServiceCenter] = useState<ServiceCenter | null>(null);
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);
  const [showInstructorDiscoveryModal, setShowInstructorDiscoveryModal] = useState<boolean>(false);
  const [showBookingSuccessToast, setShowBookingSuccessToast] = useState<string | null>(null);

  const [ledgerEntries, setLedgerEntries] = useState<EscrowLedgerEntry[]>([]);
  const [showEscrowLedgerDrawer, setShowEscrowLedgerDrawer] = useState<boolean>(false);
  const [showMultiSessionModal, setShowMultiSessionModal] = useState<boolean>(false);

  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [pendingPaymentPackage, setPendingPaymentPackage] = useState<{
    instructor: Instructor;
    pkg: CoursePackage;
    strategy: PackageBookingStrategy;
    kickoffSlot?: { date: string; time: string };
    centerRequestMatch?: {
      requestId: string;
      driverId: string;
      slotId?: string;
      date: string;
      timeSlot: string;
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    };
    selectedPoint?: CenterPoint;
    pickupCoordinates?: Coordinates;
  } | null>(null);

  const [rescheduleNotifications, setRescheduleNotifications] = useState<ReschedulePromptNotification[]>([]);
  const [activeReschedulePrompt, setActiveReschedulePrompt] = useState<ReschedulePromptNotification | null>(null);


  const dismissReschedulePrompt = () => setActiveReschedulePrompt(null);

  const [packages, setPackages] = useState<CoursePackage[]>(COURSE_PACKAGES);

  const createOrUpdatePackage = async (pkg: Partial<CoursePackage>): Promise<boolean> => {
    if (pkg.id && packages.some((p) => p.id === pkg.id)) {
      const ok = await ApiService.updatePackage(pkg.id, pkg);
      if (!ok) {
        setShowBookingSuccessToast(
          translate('common.ui_failed_to_update_package_on_the_server')
        );
        return false;
      }
      setPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? ({ ...p, ...pkg } as CoursePackage) : p))
      );
      setShowBookingSuccessToast(
        translate('common.packageUpdated')
      );
      return true;
    }
    const res = await ApiService.savePackage(pkg);
    if (!res.success) {
      setShowBookingSuccessToast(
        translate('common.ui_failed_to_save_package_to_the_database')
      );
      return false;
    }
    const newPkg: CoursePackage = {
      id: res.id || pkg.id || `pkg-${Date.now()}`,
      title: pkg.title || 'Driving Package',
      titleAr: pkg.titleAr || pkg.title || 'باقة تدريب قيادة',
      hours: pkg.hours || 10,
      priceEgp: pkg.priceEgp || 3000,
      region: pkg.region || 'all',
      regionAr: pkg.regionAr || 'كل المناطق',
      description: pkg.description || '',
      descriptionAr: pkg.descriptionAr || '',
      features: pkg.features || [],
      featuresAr: pkg.featuresAr || [],
      targetLessons: pkg.targetLessons || Math.max(1, Math.round((pkg.hours || 10) / 2)),
      isRecommended: Boolean(pkg.isRecommended),
      isPopular: Boolean(pkg.isRecommended),
      active: pkg.active !== false,
    };
    setPackages((prev) => [...prev, newPkg]);
    setShowBookingSuccessToast(
      translate('common.packageCreated')
    );
    return true;
  };

  const deletePackage = async (id: string): Promise<boolean> => {
    const ok = await ApiService.deletePackage(id);
    if (!ok) {
      setShowBookingSuccessToast(
        translate('common.ui_failed_to_delete_package_from_the_database')
      );
      return false;
    }
    setPackages((prev) => prev.filter((p) => p.id !== id));
    setShowBookingSuccessToast(
      translate('common.packageDeleted')
    );
    return true;
  };

  const [trainingCenters, setTrainingCenters] = useState<TrainingCenter[]>([]);
  const [activeCenterId, setActiveCenterId] = useState<string | null>(null);
  const [centerRequests, setCenterRequests] = useState<CenterBookingRequest[]>([]);
  const [partnerNotifications, setPartnerNotifications] = useState<PartnerNotification[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    pricingDisplayMode: 'center_value',
    centerSlaSeconds: 120,
  });
  const [whatsappLogs, setWhatsappLogs] = useState<WhatsappOutboundLog[]>([]);
  const [notificationPermission, setNotificationPermission] = useState<
    'default' | 'granted' | 'denied' | 'unsupported'
  >('default');

  const languageRef = useRef<Language>(language);
  const roleRef = useRef<AppRole>(role);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);
  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  const requestNotificationPermission = async () => {
    const result = await requestNativeNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted' && getSessionToken()) await registerForPush(languageRef.current);
    return result;
  };

  const markNotificationRead = async (id: string) => {
    setPartnerNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await ApiService.markNotificationRead(id);
  };

  const markAllStudentNotificationsRead = async () => {
    setPartnerNotifications((prev) =>
      prev.map((n) => (n.recipientRole === 'student' ? { ...n, isRead: true } : n))
    );
    await ApiService.markAllNotificationsRead('student');
  };

  /** The server marks the list of whoever is signed in, so it needs no role. */
  const markAllCoachNotificationsRead = async () => {
    setPartnerNotifications((prev) =>
      prev.map((n) => (n.recipientRole === 'independent_driver' || n.recipientRole === 'center_driver' ? { ...n, isRead: true } : n))
    );
    await ApiService.markAllNotificationsRead();
  };

  const [onboardingType, setOnboardingType] = useState<'role_select' | 'student' | 'instructor' | 'center' | null>(null);
  const startRoleSelection = () => setOnboardingType('role_select');
  const startStudentOnboarding = () => setOnboardingType('student');
  const startInstructorOnboarding = () => setOnboardingType('instructor');
  const startCenterOnboarding = () => setOnboardingType('center');
  const finishOnboarding = () => setOnboardingType(null);

  const [bookingPreferences, setBookingPreferences] = useState<BookingPreferences>({
    selectedDateIso: 'all',
    selectedShift: 'all',
    area: 'all',
    transmission: 'all',
    genderFilter: 'all',
  });
  const prefsHydratedRef = useRef(false);

  const updateBookingPreferences = (partial: Partial<BookingPreferences>) => {
    setBookingPreferences((prev) => {
      const requestedGenderFilter =
        partial.genderFilter !== undefined ? partial.genderFilter : prev.genderFilter;
      return {
        ...prev,
        ...partial,
        selectedShift:
          partial.selectedShift !== undefined
            ? normalizeShiftId(partial.selectedShift)
            : prev.selectedShift,
        genderFilter: requestedGenderFilter,
      };
    });
  };

  const resetBookingPreferences = () => {
    setBookingPreferences({
      selectedDateIso: 'all',
      selectedShift: 'all',
      area: 'all',
      transmission: 'all',
      genderFilter: 'all',
    });
  };

  const updateStudentGender = (gender: Gender) => {
    void storageSet('drivemate_student_gender', gender);
    setStudentProfile((prev) => {
      const next = { ...prev, gender };
      if (prev.name || prev.phone) {
        void ApiService.saveStudent(next);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!prefsHydratedRef.current) return;
    void storageSet(
      'drivemate_booking_preferences',
      JSON.stringify({ ...bookingPreferences, genderPolicyVersion: 2 })
    );
  }, [bookingPreferences]);

  const filterInstructorsByAvailability = (
    overridePrefs?: Partial<BookingPreferences>,
    sourceList?: Instructor[]
  ): FilteredAvailabilityResult => {
    const rawGenderFilter: InstructorGenderFilter =
      overridePrefs?.genderFilter ?? bookingPreferences.genderFilter;
    const effectivePrefs: BookingPreferences = {
      selectedDateIso: overridePrefs?.selectedDateIso ?? bookingPreferences.selectedDateIso,
      selectedShift: normalizeShiftId(overridePrefs?.selectedShift ?? bookingPreferences.selectedShift),
      area: overridePrefs?.area ?? 'all',
      transmission: overridePrefs?.transmission ?? 'all',
      genderFilter: rawGenderFilter,
    };

    const upcoming = getUpcomingDates(14);
    const selectedDateOption =
      effectivePrefs.selectedDateIso === 'all'
        ? null
        : upcoming.find((d) => d.isoDate === effectivePrefs.selectedDateIso) ||
          buildDateOptionFromIso(effectivePrefs.selectedDateIso);

    const profileAreaEn =
      studentProfile.areas && studentProfile.areas.length > 0
        ? studentProfile.areas.join(', ')
        : studentProfile.area;
    const effectiveAreaEn =
      effectivePrefs.area !== 'all' ? effectivePrefs.area : profileAreaEn;
    const effectiveAreaAr =
      effectivePrefs.area !== 'all'
        ? undefined
        : profileAreaEn
        ? undefined
        : studentProfile.areaAr;

    const basePool = (sourceList || instructors).filter((inst) => {
      if (!inst.id || (!inst.name && !inst.nameAr)) return false;
      if (inst.verified === false || inst.status !== 'active') return false;
      if (inst.providerType === 'center_driver' && inst.centerId && trainingCenters.length > 0) {
        const parentCenter = trainingCenters.find((c) => c.id === inst.centerId);
        if (parentCenter && parentCenter.status === 'suspended') return false;
      }
      if (!doesInstructorMatchGenderPolicy(inst, studentProfile.gender, effectivePrefs.genderFilter)) {
        return false;
      }
      if ((effectiveAreaEn || effectiveAreaAr) && !doesInstructorCoverArea(inst, effectiveAreaEn, effectiveAreaAr)) {
        return false;
      }
      return true;
    });

    const scopedDrivers = basePool.filter((inst) => {
      if (
        effectivePrefs.transmission !== 'all' &&
        inst.transmission !== 'both' &&
        inst.transmission !== effectivePrefs.transmission
      ) {
        return false;
      }
      return true;
    });

    const shiftCounts = getShiftCountsForDate(scopedDrivers, selectedDateOption);
    const matchingDrivers = scopedDrivers.filter((inst) =>
      doesInstructorMatchDateAndShift(inst, selectedDateOption, effectivePrefs.selectedShift)
    );

    const fallbackPool = scopedDrivers.length > 0 ? scopedDrivers : basePool;
    const alternatives = getAlternateAvailability(
      fallbackPool,
      selectedDateOption,
      effectivePrefs.selectedShift,
      upcoming
    );

    const dateEn = selectedDateOption ? selectedDateOption.displayLabelEn : 'any date';
    const dateAr = selectedDateOption ? selectedDateOption.displayLabelAr : 'أي تاريخ';
    const shiftEn =
      effectivePrefs.selectedShift !== 'all'
        ? SHIFT_MAP[effectivePrefs.selectedShift].labelEn
        : 'any time block';
    const shiftAr =
      effectivePrefs.selectedShift !== 'all'
        ? SHIFT_MAP[effectivePrefs.selectedShift].labelAr
        : 'أي فترة';

    let fallbackMessageEn = '';
    let fallbackMessageAr = '';
    if (matchingDrivers.length === 0) {
      if (alternatives.sameDateOtherShifts.length > 0) {
        const altNamesEn = alternatives.sameDateOtherShifts
          .map((a) => `${SHIFT_MAP[a.shiftId].labelEn} (${a.count} open)`)
          .join(', ');
        const altNamesAr = alternatives.sameDateOtherShifts
          .map((a) => `${SHIFT_MAP[a.shiftId].labelAr} (${a.count} متاح)`)
          .join('، ');
        fallbackMessageEn = `No drivers match ${dateEn} during ${shiftEn}. Available on ${dateEn}: ${altNamesEn}.`;
        fallbackMessageAr = `لا يوجد سائقون متاحون يوم ${dateAr} في ${shiftAr}. متاح في نفس اليوم: ${altNamesAr}.`;
      } else if (alternatives.otherDatesSameShift.length > 0) {
        const altDaysEn = alternatives.otherDatesSameShift
          .map((a) => `${a.dateOption.compactDateEn} (${a.count})`)
          .join(', ');
        const altDaysAr = alternatives.otherDatesSameShift
          .map((a) => `${a.dateOption.compactDateAr} (${a.count})`)
          .join('، ');
        fallbackMessageEn = `No drivers match ${dateEn} during ${shiftEn}. Try ${shiftEn} on: ${altDaysEn}.`;
        fallbackMessageAr = `لا يوجد سائقون متاحون يوم ${dateAr} في ${shiftAr}. جرب نفس الفترة في: ${altDaysAr}.`;
      } else if (alternatives.nearestOpenOptions.length > 0) {
        const nearestEn = alternatives.nearestOpenOptions
          .slice(0, 2)
          .map((a) => `${a.dateOption.compactDateEn} · ${SHIFT_MAP[a.shiftId].labelEn}`)
          .join(' or ');
        const nearestAr = alternatives.nearestOpenOptions
          .slice(0, 2)
          .map((a) => `${a.dateOption.compactDateAr} · ${SHIFT_MAP[a.shiftId].labelAr}`)
          .join(' أو ');
        fallbackMessageEn = `No drivers available for ${dateEn} (${shiftEn}). Suggested open time blocks: ${nearestEn}.`;
        fallbackMessageAr = `لا يوجد سائقون متاحون في ${dateAr} (${shiftAr}). أقرب فترات متاحة: ${nearestAr}.`;
      } else {
        fallbackMessageEn = `No registered drivers match ${dateEn} (${shiftEn}) right now. Try resetting filters or choosing another time block.`;
        fallbackMessageAr = `لا يوجد سائقون مسجلون متاحون في ${dateAr} (${shiftAr}) حالياً. جرب إعادة ضبط الفلاتر أو اختيار فترة أخرى.`;
      }
    }

    return {
      matchingDrivers,
      scopedDriversCount: scopedDrivers.length,
      shiftCounts,
      selectedDateOption,
      alternatives,
      fallbackMessageEn,
      fallbackMessageAr,
    };
  };

  const matchingInstructorsResult = useMemo(
    () => filterInstructorsByAvailability(),
    [
      bookingPreferences,
      instructors,
      trainingCenters,
      studentProfile.gender,
      studentProfile.area,
      studentProfile.areaAr,
      studentProfile.areas,
      studentProfile.transmission,
    ]
  );

  const purchasePackagePass = (
    instructor: Instructor,
    pkg: CoursePackage,
    strategy: PackageBookingStrategy,
    kickoffSlot?: { date: string; time: string },
    centerRequestMatch?: {
      requestId: string;
      driverId: string;
      slotId?: string;
      date: string;
      timeSlot: string;
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    },
    pickupSelection?: {
      selectedPoint?: CenterPoint;
      pickupCoordinates?: Coordinates;
    }
  ) => {
    setPendingPaymentPackage({
      instructor,
      pkg,
      strategy,
      kickoffSlot,
      centerRequestMatch,
      selectedPoint: pickupSelection?.selectedPoint || centerRequestMatch?.selectedPoint,
      pickupCoordinates:
        pickupSelection?.pickupCoordinates ||
        pickupSelection?.selectedPoint?.coordinates ||
        centerRequestMatch?.pickupCoordinates ||
        centerRequestMatch?.selectedPoint?.coordinates,
    });
    setShowPaymentModal(true);
  };


  const [lessons, setLessons] = useState<LessonSession[]>([]);
  /** Who the server says is signed in. Screens for staff open only when this matches. */
  const [financeTotals, setFinanceTotals] = useState<FinanceTotals>(NO_TOTALS);
  const [accountKind, setAccountKind] = useState<'guest' | 'student' | 'instructor' | 'admin' | 'center_user'>('guest');
  const stateRef = useRef({ packagePass, activeSession, lessons });
  stateRef.current = { packagePass, activeSession, lessons };

  const splitCoaches = (insts: Instructor[]) => {
    setInstructors(insts.filter((i) => i.status === 'active' && Boolean(i.verified)));
    setPendingInstructors(insts.filter((i) => i.status !== 'active' || !i.verified));
  };

  /** Goes up at every sign-out. An answer that was asked for before it belongs to the old account and is dropped. */
  const accountEpoch = useRef(0);
  /** Clears everything that belongs to one account, so the next person never sees it. */
  const clearAccountData = () => {
    accountEpoch.current++;
    setAccountKind('guest');
    setFinanceTotals(NO_TOTALS);
    setPackagePass(null); setActiveSession(null); setLessons([]); setSkills(INITIAL_SKILLS); setPayments([]); setLedgerEntries([]); setCenterRequests([]); setPartnerNotifications([]);
    setRejectionRecords([]); setDisputes([]); setWhatsappLogs([]); setRescheduleNotifications([]); setActiveReschedulePrompt(null); setPendingInstructors([]);
    setInstructorEarnings({ totalEgp: 0, pendingPayoutEgp: 0, completedCount: 0 });
    setStudentProfile({ name: '', phone: '', gender: '', area: 'New Cairo & 5th Settlement', areaAr: 'التجمع الخامس والقاهرة الجديدة', transmission: 'automatic', goals: [], goalsAr: [], idVerified: false, onboarded: false, completedHours: 0, totalRequiredHours: 20 });
    setInstructorProfile(EMPTY_COACH);
    setInstructors([]); setTrainingCenters([]); // staff lists hold more than visitors may see
    setHasGraduated(false); setSelectedPackage(null); setActiveRescue(null); setGarageVehicle(MOCK_GARAGE_VEHICLE);
    resetBookingPreferences(); void storageSet('drivemate_student_gender', '');
    setShowPaymentModal(false); setPendingPaymentPackage(null); setShowMultiSessionModal(false); setShowEscrowLedgerDrawer(false);
  };

  /** Loads what this account may see, and nothing else. */
  const refreshAccount = async (known?: Awaited<ReturnType<typeof loadIdentity>>) => {
    const epoch = accountEpoch.current;
    const signedOut = () => epoch !== accountEpoch.current;
    const who = known ?? (await loadIdentity());
    if (signedOut()) return null;
    if (!who || who.kind === 'new') return who;
    setAccountKind(who.kind);
    const [notifs, reqs, mine] = await Promise.all([ApiService.getPartnerNotifications(), who.kind === 'instructor' ? null : ApiService.getCenterRequests(), who.kind === 'student' || who.kind === 'instructor' ? ApiService.getMyLessons() : null]);
    if (signedOut()) return null;
    if (Array.isArray(notifs)) setPartnerNotifications(notifs);
    if (Array.isArray(reqs)) setCenterRequests(reqs);
    if (Array.isArray(mine)) {
      const list = mine.map(toLessonSession);
      setLessons(list);
      if (who.kind === 'student') setSkills(skillsFromLessons(mine));
      setActiveSession(pickActiveSession(list));
      if (who.kind === 'instructor') setRescheduleNotifications(reschedulePrompts(list));
    }
    if (who.kind === 'student') {
      const [pass, pays, ledger] = await Promise.all([ApiService.getPackagePass(), ApiService.getPayments(), ApiService.getLedgerEntries()]);
      if (signedOut()) return null;
      setPackagePass(pass);
      if (Array.isArray(pays)) setPayments(pays);
      if (Array.isArray(ledger)) setLedgerEntries(ledger);
      const hours = pass ? (pass.completedSessions * (pass.sessionDurationMinutes ?? 120)) / 60 : 0;
      setStudentProfile((prev) => ({ ...prev, ...who.student, completedHours: hours, totalRequiredHours: pass?.totalHours ?? 20 }));
      setHasGraduated(Boolean(pass && pass.remainingSessions === 0 && pass.completedSessions > 0));
    } else if (who.kind === 'instructor') {
      setInstructorProfile(who.instructor);
      const [e, rejs] = await Promise.all([ApiService.getInstructorEarnings(who.instructor.id), ApiService.getCancellations()]);
      if (signedOut()) return null;
      if (e) setInstructorEarnings({ totalEgp: e.completedNetEarnedEgp ?? 0, pendingPayoutEgp: e.availableBalanceEgp ?? 0, completedCount: e.completedLessonsCount ?? 0 });
      if (Array.isArray(rejs)) setRejectionRecords(rejs);
    } else if (who.kind === 'admin') {
      const [desk, rejs, pays, disps, ledger, wa] = await Promise.all([ApiService.getFinanceDesk(), ApiService.getCancellations(), ApiService.getPayments(), ApiService.getDisputes(), ApiService.getLedgerEntries(), ApiService.getWhatsappLogs()]);
      if (signedOut()) return null;
      if (desk.totals) setFinanceTotals(desk.totals);
      if (Array.isArray(rejs)) setRejectionRecords(rejs);
      if (Array.isArray(pays)) setPayments(pays);
      if (Array.isArray(disps)) setDisputes(disps);
      if (Array.isArray(ledger)) setLedgerEntries(ledger);
      if (Array.isArray(wa)) setWhatsappLogs(wa);
    } else {
      const wa = await ApiService.getWhatsappLogs();
      if (signedOut()) return null;
      if (Array.isArray(wa)) setWhatsappLogs(wa);
    }
    return who;
  };

  const refreshCatalogue = async () => {
    const epoch = accountEpoch.current;
    const [insts, pkgs, centers, settings] = await Promise.all([ApiService.getInstructors(), ApiService.getPackages(), ApiService.getTrainingCenters(), ApiService.getPlatformSettings()]);
    if (epoch !== accountEpoch.current) return;
    if (Array.isArray(insts)) splitCoaches(insts);
    if (Array.isArray(pkgs)) setPackages(pkgs);
    if (settings) setPlatformSettings(settings);
    if (Array.isArray(centers)) {
      setTrainingCenters(centers);
      setActiveCenterId((prev) => (prev && centers.some((c) => c.id === prev) ? prev : centers[0]?.id || null));
    }
  };
  const refreshCenterEcosystem = async () => { await Promise.all([refreshCatalogue(), getSessionToken() ? refreshAccount() : null]); };

  const refreshAllDataFromDb = async () => {
    await loadSession();
    const who = getSessionToken() ? await refreshAccount() : null;
    await refreshCatalogue();
    if (who?.kind === 'student' && who.student.onboarded) { authResolvedRef.current = true; setAuthScreen(null); }
    else if (who?.kind === 'instructor') { authResolvedRef.current = true; setRoleState('instructor'); setAuthScreen(null); }
    else if (!who && (await storageGet('drivemate_guest_browsing')) === '1') { authResolvedRef.current = true; setAuthScreen(null); }
  };

  const {
    executePaymentCheckout, refreshPayment, bookNextSessionSlot, executeAtomicMultiBooking, confirmSessionByCoach, declineReschedule: declineLessonRequest,
    requestRescheduleSession, cancelStudentSession, rejectOrCancelSession, setLessonStatus, adminReviewRejection,
  } = createStoreActions({
    ar: () => language === 'ar', toast: setShowBookingSuccessToast, state: () => stateRef.current, setPackagePass, setPayments, setLedger: setLedgerEntries,
    reload: async () => { await refreshAccount(); },
  });
  const acceptReschedule = async (sessionId: string) => { const r = await confirmSessionByCoach(sessionId); if (r.success) setActiveReschedulePrompt(null); return r; };
  const declineReschedule = async (sessionId: string, reason?: string) => { const r = await declineLessonRequest(sessionId, reason); if (r.success) setActiveReschedulePrompt(null); return r; };
  const completeCurrentSession = async (notes?: string, skillScores?: Record<string, number>) => {
    if (!activeSession) return { success: false };
    return setLessonStatus(activeSession.id, 'completed', notes, skillScores);
  };

  /** The server already saved the profile. This reloads the account from it. */
  const saveAccountSession = async (_profile: StudentProfile) => { await refreshAccount(); };

  /** Runs after the phone code was accepted: the session already belongs to this phone's account. */
  const finishSignIn = async (wanted: 'student' | 'instructor') => {
    const who = await loadIdentity();
    if (who?.kind !== wanted) return null;
    await refreshAccount(who);
    await storageSet('drivemate_guest_browsing', '0');
    authResolvedRef.current = true;
    setRoleState(wanted);
    setOnboardingType(null);
    setAuthScreen(null);
    void refreshCatalogue();
    return who;
  };
  const loginStudentByPhone = async (_phone?: string): Promise<{ success: boolean; student?: StudentProfile; errorEn?: string; errorAr?: string }> => {
    const who = await finishSignIn('student');
    return who?.kind === 'student' ? { success: true, student: who.student } : { success: false, errorEn: 'No Drevo account uses this number yet. Tap Get started to create one.', errorAr: 'لا يوجد حساب دريفو بهذا الرقم بعد. اضغط «ابدأ الآن» لإنشاء حساب.' };
  };
  const loginInstructorByPhone = async (_phone?: string): Promise<{ success: boolean; instructor?: Instructor; errorEn?: string; errorAr?: string }> => {
    const who = await finishSignIn('instructor');
    return who?.kind === 'instructor' ? { success: true, instructor: who.instructor } : { success: false, errorEn: 'No coach account uses this number yet. Tap Create an account to apply.', errorAr: 'لا يوجد حساب كابتن بهذا الرقم بعد. اضغط «أنشئ حساب» للتقديم.' };
  };

  useEffect(() => {
    if (showBookingSuccessToast) {
      const timer = setTimeout(() => setShowBookingSuccessToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [showBookingSuccessToast]);

  const updatePlatformSettings = async (partial: Partial<PlatformSettings>): Promise<boolean> => {
    const res = await ApiService.updatePlatformSettings(partial);
    if (!res.success) return false;
    setPlatformSettings((prev) => ({
      pricingDisplayMode: res.pricingDisplayMode || partial.pricingDisplayMode || prev.pricingDisplayMode,
      centerSlaSeconds: res.centerSlaSeconds || partial.centerSlaSeconds || prev.centerSlaSeconds,
    }));
    setShowBookingSuccessToast(
      translate('common.ui_pricing_display_sla_escalation_settings_updated')
    );
    return true;
  };

  const refreshWhatsappLogs = async () => {
    const logs = await ApiService.getWhatsappLogs();
    if (Array.isArray(logs)) setWhatsappLogs(logs);
  };

  /** Turns on the app lock for this phone. The owner must pass the check first. */
  const turnOnAppLock = async (): Promise<boolean> => {
    const r = await authenticateWithBiometrics(translate('common.biometricEnableAppLock'));
    if (!r.success || !studentProfile.phone) return false;
    await storageSet(APP_LOCK_KEY, '1');
    setIsAppLockOn(true);
    return true;
  };
  /** Without asking. Only when the account leaves this phone: signing out or deleting it. */
  const clearAppLock = async () => {
    await storageSet(APP_LOCK_KEY, '');
    setIsAppLockOn(false);
  };
  const turnOffAppLock = async (): Promise<boolean> => {
    const r = await authenticateWithBiometrics(translate('profile.lockConfirmOff'));
    if (!r.success) return false;
    await clearAppLock();
    return true;
  };

  const continueAsGuest = () => {
    authResolvedRef.current = true;
    void storageSet('drivemate_guest_browsing', '1');
    setAuthScreen(null);
  };


  const showWelcome = () => {
    clearAccountData();
    authResolvedRef.current = true;
    void storageSet('drivemate_guest_browsing', '0');
    setOnboardingType(null);
    setRole('student');
    setAuthScreen('welcome');
    void refreshCatalogue(); // the public lists again, as a visitor
  };
  const signOutUser = async () => {
    await ApiService.signOut(await getDeviceToken());
    showWelcome();
    // After the account is gone from the screen. With the lock left on, someone whose phone no longer has a face or fingerprint stays locked out.
    await clearAppLock();
  };
  const deleteAccount = async (): Promise<{ success: boolean; error?: string; errorAr?: string }> => {
    const r = await ApiService.deleteAccount();
    if (r.success) { showWelcome(); await clearAppLock(); }
    return r;
  };
  useEffect(() => onSessionEnded(() => {
    showWelcome();
    setShowBookingSuccessToast(translate('common.sessionEnded'));
  }), []);


  useEffect(() => {
    storageGet('drivemate_lang').then((savedLang) => {
      setLanguageState(normalizeLanguage(savedLang));
    });
    storageGet(APP_LOCK_KEY).then((saved) => {
      if (!saved?.trim()) return;
      setIsAppLockOn(true);
      if (saved !== '1') void storageSet(APP_LOCK_KEY, '1'); // older versions kept the phone number here
    });
    void getNativeNotificationPermission().then(setNotificationPermission);
    const splashTimer = setTimeout(() => {
      if (!authResolvedRef.current) {
        setAuthScreen((prev) => (prev === 'splash' ? 'welcome' : prev));
      }
    }, 1300);

    Promise.all([
      storageGet('drivemate_booking_preferences'),
      storageGet('drivemate_student_gender'),
    ]).then(([rawPrefs, savedGender]) => {
      if (savedGender === 'male' || savedGender === 'female') {
        setStudentProfile((prev) => (prev.gender ? prev : { ...prev, gender: savedGender }));
      }
      if (rawPrefs) {
        try {
          const parsed = JSON.parse(rawPrefs) as Partial<BookingPreferences> & {
            genderPolicyVersion?: number;
          };
          const todayIso = new Date().toISOString().slice(0, 10);
          const rawDateIso =
            typeof parsed.selectedDateIso === 'string' ? parsed.selectedDateIso : 'all';
          const safeDateIso =
            rawDateIso !== 'all' && /^\d{4}-\d{2}-\d{2}$/.test(rawDateIso) && rawDateIso < todayIso
              ? 'all'
              : rawDateIso;
          // Reset legacy auto-forced genderFilter='male' from before v2 so male students see all area coaches by default
          const isLegacyForcedMale =
            parsed.genderPolicyVersion !== 2 &&
            savedGender === 'male' &&
            parsed.genderFilter === 'male';
          const parsedGenderFilter: InstructorGenderFilter = isLegacyForcedMale
            ? 'all'
            : parsed.genderFilter === 'male' || parsed.genderFilter === 'female'
            ? parsed.genderFilter
            : 'all';
          setBookingPreferences({
            selectedDateIso: safeDateIso,
            selectedShift: normalizeShiftId(parsed.selectedShift),
            area: 'all',
            transmission: 'all',
            genderFilter: parsedGenderFilter,
          });
        } catch {
          // Ignore invalid JSON
        }
      }
      prefsHydratedRef.current = true;
    });

    void refreshAllDataFromDb();
    return () => clearTimeout(splashTimer);
  }, []);

  // News belongs to one signed-in account: a push or a return to the app loads the new state.
  const newsRef = useRef(refreshCenterEcosystem);
  newsRef.current = refreshCenterEcosystem;
  useEffect(() => {
    if (accountKind === 'guest') return;
    const load = () => void newsRef.current();
    if (accountKind === 'student' || accountKind === 'instructor') void registerForPush(languageRef.current);
    const stopPush = onPushActivity(load);
    const app = AppState.addEventListener('change', (state) => { if (state === 'active') load(); });
    const timer = setInterval(() => { if (AppState.currentState === 'active') load(); }, 60_000);
    return () => { stopPush(); app.remove(); clearInterval(timer); };
  }, [accountKind]);

  const requestRescueService = (
    serviceType: 'flat_tire' | 'battery_jump' | 'towing_wensh' | 'mobile_mechanic' | 'emergency_fuel',
    customLocation?: string,
    gpsInfo?: { lat?: number; lng?: number; accuracyMeters?: number }
  ) => {
    const costMap: Record<string, number> = {
      flat_tire: 180,
      battery_jump: 200,
      towing_wensh: 450,
      mobile_mechanic: 320,
      emergency_fuel: 220,
    };

    const newRescue: ActiveRescueDispatch = {
      id: `resc-${Date.now().toString().slice(-4)}`,
      serviceType,
      status: 'en_route',
      requesterName: studentProfile.name || translate('common.learner'),
      requesterPhone: studentProfile.phone,
      locationAddress: customLocation || 'Ring Road Near Cairo Festival City (New Cairo Exit)',
      locationAddressAr: customLocation || 'الطريق الدائري بالقرب من كايرو فستيفال سيتي (مخرج التجمع)',
      driverName: translate('common.rescueDriverName'),
      driverPhone: '+20 102 994 4892',
      driverRating: 4.98,
      truckPlate: 'ط ر ق ٥٨٩٢',
      truckModel: translate('common.rescueTruckModel'),
      etaMinutes: 14,
      costEgp: costMap[serviceType] || 350,
      createdAt: translate('common.justNow'),
      lat: gpsInfo?.lat || 30.0195,
      lng: gpsInfo?.lng || 31.4285,
      accuracyMeters: gpsInfo?.accuracyMeters || 12,
      currentDistanceKm: 7.8,
    };

    setActiveRescue(newRescue);
    void sendNativeLocalNotification({
      title: translate('common.rescueNow'),
      body:
        translate('common.ui_patrol_is_en_route_to_your_gps_pin_eta_14_mins'),
    });
    setShowBookingSuccessToast(
      translate('common.ui_rescue_patrol_dispatched_help_is_en_route_with_l')
    );
  };

  const cancelRescue = () => {
    setActiveRescue(null);
    setShowBookingSuccessToast(
      translate('common.rescueCancelled')
    );
  };

  const completeRescue = () => {
    setActiveRescue(null);
    setShowBookingSuccessToast(
      translate('common.ui_rescue_assistance_completed_safely_drive_safely')
    );
  };

  const addGarageServiceRecord = (record: {
    title: string;
    titleAr: string;
    costEgp: number;
    serviceCenter: string;
    serviceCenterAr?: string;
    notes?: string;
    notesAr?: string;
  }) => {
    const newLog = {
      id: `log-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      mileageKm: garageVehicle.currentMileageKm,
      ...record,
    };

    setGarageVehicle((prev) => ({
      ...prev,
      engineOilLastChangedKm: record.title.toLowerCase().includes('oil')
        ? prev.currentMileageKm
        : prev.engineOilLastChangedKm,
      serviceLogs: [newLog, ...prev.serviceLogs],
    }));

    setShowBookingSuccessToast(
      translate('common.ui_maintenance_record_logged_to_your_digital_garage')
    );
  };

  const updateMileage = (newKm: number) => {
    setGarageVehicle((prev) => ({ ...prev, currentMileageKm: newKm }));
  };

  const toggleCompareCar = (carId: string) => {
    setComparedCarIds((prev) => {
      if (prev.includes(carId)) return prev.filter((id) => id !== carId);
      if (prev.length >= 2) return [prev[1], carId];
      return [...prev, carId];
    });
  };

  const resolveDispute = async (disputeId: string, action: 'refund' | 'dismiss'): Promise<boolean> => {
    const ok = await ApiService.resolveDispute(disputeId, action);
    if (!ok) {
      setShowBookingSuccessToast(
        translate('common.ui_failed_to_update_dispute_in_the_database')
      );
      return false;
    }
    setDisputes((prev) =>
      prev.map((d) =>
        d.id === disputeId
          ? { ...d, status: action === 'refund' ? 'resolved_refunded' : 'resolved_dismissed' }
          : d
      )
    );
    setShowBookingSuccessToast(
      action === 'refund'
        ? translate('common.ui_dispute_resolved_refund_processed_to_student_wal')
        : translate('common.ui_dispute_dismissed_based_on_gps_telemetry_evidenc')
    );
    return true;
  };

  const approveInstructor = async (instructorId: string): Promise<boolean> => {
    const instructor =
      pendingInstructors.find((i) => i.id === instructorId) ||
      instructors.find((i) => i.id === instructorId);
    if (!instructor) return false;
    const ok = await ApiService.updateInstructorStatus(instructorId, 'active', true);
    if (!ok) {
      setShowBookingSuccessToast(
        translate('common.ui_failed_to_approve_instructor_in_the_database')
      );
      return false;
    }
    setPendingInstructors((prev) => prev.filter((i) => i.id !== instructorId));
    const approvedCoach = { ...instructor, status: 'active' as const, verified: true };
    setInstructors((prev) => [approvedCoach, ...prev.filter((i) => i.id !== instructorId)]);
    if (instructorProfile.id === instructorId) {
      setInstructorProfile(approvedCoach);
    }
    setShowBookingSuccessToast(
      translate('common.ui_instructor_value0_approved_activated_profile_is', { value0: (language === 'ar') ? String(instructor.nameAr || instructor.name) : String(instructor.name) })
    );
    return true;
  };

  const requestDocsInstructor = async (instructorId: string, note?: string): Promise<boolean> => {
    const instructor =
      pendingInstructors.find((i) => i.id === instructorId) ||
      instructors.find((i) => i.id === instructorId);
    if (!instructor) return false;
    const adminNote =
      note ||
      (translate('common.ui_documents_requested_please_upload_dual_control_p'));
    const ok = await ApiService.updateInstructorStatus(instructorId, 'docs_requested', false, adminNote);
    if (!ok) {
      setShowBookingSuccessToast(
        translate('common.ui_failed_to_update_instructor_status_in_the_databa')
      );
      return false;
    }
    const updated = { ...instructor, status: 'docs_requested' as const, adminNotes: adminNote };
    setPendingInstructors((prev) => prev.map((i) => (i.id === instructorId ? updated : i)));
    if (instructorProfile.id === instructorId) {
      setInstructorProfile(updated);
    }
    setShowBookingSuccessToast(
      translate('common.ui_returned_application_to_instructor_with_missing', { value0: (language === 'ar') ? String(adminNote) : '' })
    );
    return true;
  };

  const rejectInstructor = async (instructorId: string): Promise<boolean> => {
    const ok = await ApiService.updateInstructorStatus(instructorId, 'suspended', false);
    if (!ok) {
      setShowBookingSuccessToast(
        translate('common.ui_failed_to_reject_instructor_in_the_database')
      );
      return false;
    }
    setPendingInstructors((prev) => prev.filter((i) => i.id !== instructorId));
    setInstructors((prev) => prev.filter((i) => i.id !== instructorId));
    setShowBookingSuccessToast(
      translate('common.applicationRejected')
    );
    return true;
  };

  return (
    <AppContext.Provider
      value={{
        accountKind,
        financeTotals,
        lessons,
        refreshAccount,
        refreshPayment,
        setLessonStatus,
        deleteAccount,
        role,
        setRole,
        device,
        setDevice,
        language,
        setLanguage,
        isRtl,
        authScreen,
        setAuthScreen,
        isAppLockOn,
        turnOnAppLock,
        turnOffAppLock,
        saveAccountSession,
        loginStudentByPhone,
        loginInstructorByPhone,
        continueAsGuest,
        signOutUser,
        studentProfile,
        setStudentProfile,
        selectedPackage,
        setSelectedPackage,
        skills,
        activeSession,
        setActiveSession,
        completeCurrentSession,
        hasGraduated,
        setHasGraduated,
        instructorProfile,
        setInstructorProfile,
        instructorEarnings,
        instructorVerificationStatus,
        activeRescue,
        setActiveRescue,
        requestRescueService,
        cancelRescue,
        completeRescue,
        garageVehicle,
        addGarageServiceRecord,
        updateMileage,
        cars,
        selectedCarForInspection,
        setSelectedCarForInspection,
        comparedCarIds,
        toggleCompareCar,
        disputes,
        resolveDispute,
        pendingInstructors,
        setPendingInstructors,
        approveInstructor,
        rejectInstructor,
        requestDocsInstructor,
        selectedWarningLight,
        setSelectedWarningLight,
        selectedServiceCenter,
        setSelectedServiceCenter,
        showOnboardingModal,
        setShowOnboardingModal,
        showInstructorDiscoveryModal,
        setShowInstructorDiscoveryModal,
        showBookingSuccessToast,
        setShowBookingSuccessToast,
        instructors,
        setInstructors,
        packages,
        setPackages,
        createOrUpdatePackage,
        deletePackage,
        packagePass,
        setPackagePass,
        purchasePackagePass,
        bookNextSessionSlot,
        ledgerEntries,
        setLedgerEntries,
        showEscrowLedgerDrawer,
        setShowEscrowLedgerDrawer,
        showMultiSessionModal,
        setShowMultiSessionModal,
        executeAtomicMultiBooking,
        confirmSessionByCoach,
        requestRescheduleSession,
        acceptReschedule,
        declineReschedule,
        cancelStudentSession,
        rescheduleNotifications,
        setRescheduleNotifications,
        activeReschedulePrompt,
        dismissReschedulePrompt,
        rejectionRecords,
        rejectOrCancelSession,
        adminReviewRejection,
        onboardingType,
        setOnboardingType,
        startRoleSelection,
        startStudentOnboarding,
        startInstructorOnboarding,
        startCenterOnboarding,
        finishOnboarding,
        trainingCenters,
        setTrainingCenters,
        activeCenterId,
        setActiveCenterId,
        centerRequests,
        setCenterRequests,
        partnerNotifications,
        refreshCenterEcosystem,
        markNotificationRead,
        markAllStudentNotificationsRead,
        markAllCoachNotificationsRead,
        notificationPermission,
        requestNotificationPermission,
        platformSettings,
        pricingDisplayMode: platformSettings.pricingDisplayMode,
        updatePlatformSettings,
        whatsappLogs,
        refreshWhatsappLogs,
        payments,
        setPayments,
        showPaymentModal,
        setShowPaymentModal,
        pendingPaymentPackage,
        setPendingPaymentPackage,
        executePaymentCheckout,
        refreshAllDataFromDb,
        bookingPreferences,
        setBookingPreferences,
        updateBookingPreferences,
        resetBookingPreferences,
        updateStudentGender,
        filterInstructorsByAvailability,
        matchingInstructorsResult,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within a MobileAppProvider');
  }
  return context;
};
