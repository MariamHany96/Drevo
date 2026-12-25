export type AppRole = 'student' | 'graduate' | 'instructor' | 'center' | 'admin';
export type DeviceType = 'iphone' | 'android' | 'responsive';
export type Language = 'en' | 'ar';

export type TransmissionType = 'manual' | 'automatic' | 'both';
export type Gender = 'male' | 'female';
export type { Coordinates, CenterPoint, CenterLocation } from '../utils/geoDistance';
import type { Coordinates, CenterPoint } from '../utils/geoDistance';

export interface InstructorPenalty {
  id: string;
  date: string;
  reason: string;
  reasonAr: string;
  amountEgp: number;
  studentName: string;
  status: 'applied' | 'waived_appeal';
  evidenceSubmitted?: string;
}

export interface InstructorAvailableSlot {
  id: string;
  dayEn: string;
  dayAr: string;
  dateString: string;
  timeSlot: string;
  isBooked: boolean;
  isBlocked?: boolean;
  blockedReason?: string;
  blockedForStudentName?: string;
}

export interface ReschedulePromptNotification {
  id: string;
  sessionId: string;
  studentId?: string;
  studentName: string;
  studentPhone: string;
  studentAvatar?: string;
  instructorId: string;
  instructorName?: string;
  originalDate: string;
  originalTime: string;
  proposedDate: string;
  proposedTime: string;
  status: 'pending' | 'accepted' | 'declined';
  slotKey: string;
  createdAt: string;
  isRead?: boolean;
  notes?: string;
  reason: string;
}

export interface BlockedScheduleSlot {
  id?: string;
  slotKey: string;
  instructorId: string;
  date: string;
  dateString?: string;
  timeSlot: string;
  blockedForSessionId?: string;
  blockedForStudentName?: string;
  studentName?: string;
  reason?: string;
  createdAt?: string;
  blockedAt: string;
}

export interface Instructor {
  id: string;
  name: string;
  nameAr: string;
  gender?: Gender;
  avatar: string;
  rating: number;
  reviewsCount: number;
  phone: string;
  vehicleModel: string;
  vehicleYear: number;
  transmission: TransmissionType;
  locationArea: string;
  locationAreaAr: string;
  hourlyRateEgp: number;
  bio: string;
  bioAr: string;
  verified: boolean;
  status: 'active' | 'pending' | 'suspended' | 'docs_requested';
  adminNotes?: string;
  badges: string[];
  nationalIdNumber: string;
  licenseNumber: string;
  rokhsaExpiry: string;
  criminalRecordChecked: boolean;
  completedLessons: number;
  passRate: number; // percentage
  matchScore?: number; // algorithmic recommendation score (e.g. 99%, 97%)
  cancellationRate: number; // e.g. 1.2%
  penaltyFinesTotalEgp: number;
  rejectionCount30Days: number;
  penaltiesHistory?: InstructorPenalty[];
  availableSlots?: InstructorAvailableSlot[];
  lat?: number;
  lng?: number;
  address?: string;
  addressAr?: string;
  coordinates?: Coordinates;
  points?: CenterPoint[];
  videoReels?: InstructorVideoReel[];
  galleryPhotos?: string[];
  imageUrls?: string[];
  videoLinks?: string[];
  introVideoUrl?: string;
  providerType?: 'independent' | 'center_driver';
  isCenterManaged?: boolean;
  centerId?: string;
  centerName?: string;
  centerNameAr?: string;
  centerCustomerPriceEgp?: number;
  centerPackagePricing?: Record<string, CenterPackagePriceConfig>;
  experienceYears?: number;
  qualifications?: string[];
  workingHours?: CenterDriverWorkingHour[];
  serviceAreas?: string[];
  totalBookingsCount?: number;
  sessionDurationMinutes?: number;
  assignedPackages?: InstructorAssignedPackage[];
}

export interface InstructorVideoReel {
  id: string;
  title: string;
  titleAr: string;
  duration: string;
  thumbnail: string;
  videoUrl?: string;
  viewsCount: number;
  topic: string;
  topicAr: string;
  description?: string;
  descriptionAr?: string;
}

export type PackageBookingStrategy = 'rolling_session' | 'lock_all_sessions';

export type SessionStatus =
  | 'requested'
  | 'confirmed'
  | 'upcoming'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'disputed'
  | 'reschedule_requested';

export interface StudentPackageSessionCredit {
  /** The real lesson behind this credit, once a time is chosen. */
  sessionId?: string;
  startsAt?: string;
  sessionNumber: number;
  durationHours: number;
  status:
    | 'pending_booking'
    | 'requested'
    | 'confirmed'
    | 'scheduled'
    | 'in_progress'
    | 'completed'
    | 'cancelled'
    | 'disputed';
  scheduledDate?: string;
  scheduledTime?: string;
  targetFocus?: string;
  targetFocusAr?: string;
  instructorNotes?: string;
  feedbackScore?: number;
  ratingSubmitted?: boolean;
  pickupLocation?: string;
  transitBufferMins?: number;
  conflictWarning?: string;
}

export type EscrowTransactionType =
  | 'ESCROW_HOLD'
  | 'SESSION_CREDIT_MINT'
  | 'SESSION_RESERVED'
  | 'SESSION_CONFIRMED'
  | 'SESSION_SETTLED'
  | 'PENALTY_REFUND';

export interface EscrowLedgerEntry {
  id: string;
  timestamp: string;
  packagePassId: string;
  studentId: string;
  studentName: string;
  instructorId: string;
  instructorName: string;
  type: EscrowTransactionType;
  amountEgp: number;
  sessionNumber?: number;
  status: 'pending' | 'held_in_escrow' | 'settled' | 'refunded';
  hash: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  conflictType?: 'DIRECT_OVERLAP' | 'TRANSIT_BUFFER' | 'DAILY_CAPACITY_EXCEEDED' | 'INSTRUCTOR_UNAVAILABLE' | 'SAME_DAY_LIMIT';
  messageEn?: string;
  messageAr?: string;
  conflictingSessionId?: string;
  requiredBufferMinutes?: number;
  actualBufferMinutes?: number;
  suggestedAlternativeSlots?: {
    date: string;
    time: string;
    dayEn: string;
    dayAr: string;
  }[];
}

export interface AtomicBookingRequest {
  packagePassId: string;
  instructorId: string;
  studentId: string;
  strategy: PackageBookingStrategy;
  slots: {
    sessionNumber: number;
    date: string;
    time: string;
    targetFocus?: string;
    targetFocusAr?: string;
    pickupLocation?: string;
  }[];
}

export interface AtomicBookingResponse {
  success: boolean;
  messageEn: string;
  messageAr: string;
  conflicts?: {
    sessionNumber: number;
    slot: { date: string; time: string };
    conflict: ConflictCheckResult;
  }[];
  bookedSessions?: StudentPackageSessionCredit[];
  ledgerEntries?: EscrowLedgerEntry[];
}

export interface StudentPackagePass {
  id: string;
  packageId: string;
  packageTitle: string;
  packageTitleAr: string;
  instructorId: string;
  instructorName: string;
  instructorNameAr: string;
  instructorAvatar: string;
  instructorPhone: string;
  totalHours: number;
  totalSessions: number;
  completedSessions: number;
  remainingSessions: number;
  totalPaidEgp: number;
  bookingStrategy: PackageBookingStrategy;
  sessions: StudentPackageSessionCredit[];
  activeSessionIndex: number;
  sessionDurationMinutes?: number;
}

export interface RejectionLogRecord {
  id: string;
  instructorId: string;
  instructorName: string;
  studentId: string;
  studentName: string;
  sessionId: string;
  reasonCategory: 'mechanical_emergency' | 'medical_proof' | 'traffic_gridlock' | 'unexcused_conflict';
  reasonDescription: string;
  reasonDescriptionAr: string;
  timestamp: string;
  penaltyAppliedEgp: number;
  studentCompensationEgp: number;
  proofDocumentUrl?: string;
  adminReviewed: boolean;
  reallocatedInstructorName?: string;
}

export interface CoursePackage {
  id: string;
  title: string;
  titleAr: string;
  hours: number;
  priceEgp: number;
  region?: string;
  regionAr?: string;
  description: string;
  descriptionAr: string;
  features: string[];
  featuresAr: string[];
  isPopular?: boolean;
  isRecommended?: boolean;
  targetLessons?: number;
  active?: boolean;
  sessionsCount?: number;
  sessionDurationMinutes?: number;
  learnItems?: PackageLearnItem[];
  isCenterPackage?: boolean;
}

export interface PackageLearnItem {
  id: string;
  labelEn: string;
  labelAr: string;
  isCustom?: boolean;
}

export interface CenterPackage {
  id: string;
  centerId: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  sessionDurationMinutes: number;
  sessionsCount: number;
  totalHours: number;
  priceEgp: number;
  learnItems: PackageLearnItem[];
  transmission: 'both' | 'automatic' | 'manual';
  active: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface InstructorAssignedPackage {
  packageId: string;
  centerId: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  sessionDurationMinutes: number;
  sessionsCount: number;
  totalHours: number;
  priceEgp: number;
  learnItems: PackageLearnItem[];
  transmission: 'both' | 'automatic' | 'manual';
  active: boolean;
  enabled: boolean;
  isOverridden: boolean;
  defaults?: {
    title: string;
    titleAr: string;
    sessionDurationMinutes: number;
    sessionsCount: number;
    priceEgp: number;
    learnItems: PackageLearnItem[];
  };
}

export interface SkillItem {
  id: string;
  name: string;
  nameAr: string;
  category: 'fundamental' | 'traffic' | 'parking' | 'advanced';
  categoryAr: string;
  mastered: boolean;
  score: number; // 1 to 5
  lastPracticed?: string;
  notes?: string;
}

export interface LessonSession {
  id: string;
  packagePassId?: string;
  startsAt?: string;
  endsAt?: string;
  studentId: string;
  studentName: string;
  studentPhone?: string;
  instructorId: string;
  instructorName: string;
  instructorNameAr?: string;
  instructorAvatar: string;
  date: string;
  timeSlot: string;
  time?: string;
  durationMinutes: number;
  status: SessionStatus;
  pickupLocation: string;
  pickupLocationAr: string;
  pickupCoordinates?: Coordinates;
  selectedPoint?: CenterPoint;
  transmission: TransmissionType;
  targetSkills: string[];
  targetSkillsAr: string[];
  earningsEgp: number;
  studentProximityMeters: number;
  instructorProximityMeters: number;
  gpsVerified: boolean;
  gpsDisputeReason?: string;
  feedbackScore?: number;
  instructorNotes?: string;
  rescheduleRequestedDate?: string;
  rescheduleRequestedTime?: string;
  cancellationReason?: string;
  cancelledBy?: 'student' | 'instructor';
  providerType?: 'independent' | 'training_center';
  centerId?: string;
  centerName?: string;
  requestId?: string;
  studentLat?: number;
  studentLng?: number;
  studentLocationUpdatedAt?: string;
  liveLocationSharing?: boolean;
  sessionNumber?: number;
}

export interface WarningLight {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  severity: 'red' | 'yellow' | 'green_blue';
  iconType: string;
  category: string;
  categoryAr: string;
  description: string;
  descriptionAr: string;
  immediateAction: string;
  immediateActionAr: string;
  possibleCauses: string[];
  possibleCausesAr: string[];
  safeToDrive: boolean;
  egyptianRoadTip: string;
  egyptianRoadTipAr: string;
}

export interface MaintenanceScheduleItem {
  id: string;
  intervalKm: number;
  title: string;
  titleAr: string;
  items: string[];
  itemsAr: string[];
  estimatedCostEgp: number;
  recommendedSeasonTip?: string;
  recommendedSeasonTipAr?: string;
}

export interface ServiceCenter {
  id: string;
  name: string;
  nameAr: string;
  category: string;
  categoryAr: string;
  rating: number;
  reviewsCount: number;
  locationArea: string;
  locationAreaAr: string;
  address: string;
  addressAr: string;
  phone: string;
  openHours: string;
  servicesOffered: {
    serviceName: string;
    serviceNameAr: string;
    priceEgp: number;
    durationMins: number;
  }[];
  verifiedPartner: boolean;
}

export interface RescueServiceOption {
  id: 'flat_tire' | 'battery_jump' | 'towing_wensh' | 'mobile_mechanic';
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  basePriceEgp: number;
  estimatedEtaMins: number;
  iconName: string;
}

export interface ActiveRescueDispatch {
  id: string;
  serviceType: 'flat_tire' | 'battery_jump' | 'towing_wensh' | 'mobile_mechanic' | 'emergency_fuel';
  status: 'dispatching' | 'en_route' | 'arrived' | 'in_progress' | 'completed';
  requesterName: string;
  requesterPhone: string;
  locationAddress: string;
  locationAddressAr: string;
  driverName: string;
  driverPhone: string;
  driverRating: number;
  truckPlate: string;
  truckModel: string;
  etaMinutes: number;
  costEgp: number;
  createdAt: string;
  lat?: number;
  lng?: number;
  accuracyMeters?: number;
  currentDistanceKm?: number;
}

export interface EmergencySosDispatch {
  id: string;
  studentId: string;
  studentName: string;
  studentPhone: string;
  instructorId?: string;
  instructorName?: string;
  lat: number;
  lng: number;
  accuracyMeters?: number;
  locationAddress: string;
  locationAddressAr: string;
  emergencyType: 'roadside_breakdown' | 'safety_panic' | 'accident' | 'medical';
  roadsideServiceCalled: string;
  roadsideServicePhone: string;
  status: 'transmitting' | 'safety_desk_notified' | 'assistance_dispatched' | 'resolved';
  createdAt?: string;
}

export interface MarketplaceCar {
  id: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  priceEgp: number;
  mileageKm: number;
  transmission: TransmissionType;
  fuelType: string;
  fuelTypeAr: string;
  engineCc: number;
  showroomName: string;
  showroomNameAr: string;
  locationArea: string;
  locationAreaAr: string;
  imageUrl: string;
  inspectionScore: number; // out of 100
  inspectionPassed: boolean;
  singleOwner: boolean;
  rokhsaValidMonths: number;
  noAccidentChassis: boolean;
  highlights: string[];
  highlightsAr: string[];
  inspectionSummary: {
    engineCompressionPercent: number;
    chassisCondition: string;
    chassisConditionAr: string;
    paintStatus: string;
    paintStatusAr: string;
    obdScanStatus: string;
    obdScanStatusAr: string;
    tiresBrakesStatus: string;
    tiresBrakesStatusAr: string;
    shahadetMokhalafatClean: boolean;
  };
}

export interface GarageVehicle {
  id: string;
  nickname: string;
  make: string;
  makeAr?: string;
  model: string;
  modelAr?: string;
  year: number;
  plateNumber: string;
  vinNumber: string;
  currentMileageKm: number;
  transmission: TransmissionType;
  engineOilLastChangedKm: number;
  engineOilIntervalKm: number;
  brakePadsLastCheckedDate: string;
  rokhsaExpiryDate: string; // YYYY-MM-DD
  insuranceExpiryDate: string;
  insuranceType: string;
  insuranceTypeAr: string;
  trafficUnitMoroor: string;
  trafficUnitMoroorAr: string;
  serviceLogs: {
    id: string;
    date: string;
    mileageKm: number;
    title: string;
    titleAr: string;
    costEgp: number;
    serviceCenter: string;
    serviceCenterAr?: string;
    notes?: string;
    notesAr?: string;
  }[];
}

export interface DisputeRecord {
  id: string;
  sessionId: string;
  studentName: string;
  instructorName: string;
  lessonDate: string;
  disputeReason: string;
  disputeReasonAr: string;
  gpsProximityDistanceMeters: number;
  allowedDistanceMeters: number;
  status: 'pending_review' | 'resolved_refunded' | 'resolved_dismissed';
  evidenceSummary: string;
  evidenceSummaryAr: string;
  createdAt: string;
  amountEgp: number;
}

export type PaymentMethod = 'instapay' | 'paymob_card' | 'vodafone_cash' | 'fawry';

export interface PaymentTransaction {
  id: string;
  referenceCode: string;
  studentId: string;
  studentName: string;
  packageId: string;
  packageTitle: string;
  instructorId: string;
  instructorName: string;
  amountEgp: number;
  paymentMethod: PaymentMethod;
  gatewayStatus: 'pending' | 'pending_gateway' | 'awaiting_fawry_cash' | 'awaiting_review' | 'paid' | 'verified_in_escrow' | 'settled' | 'refunded' | 'expired' | 'failed';
  gatewayMode?: 'live_paymob' | 'live_fawry' | 'live_instapay' | 'sandbox_escrow';
  gatewayOrderId?: string;
  gatewayProvider?: string;
  instapayReference?: string;
  instapayIpa?: string;
  cardLast4?: string;
  fawryCode?: string;
  escrowLedgerHash: string;
  createdAt: string;
  paidAt?: string;
}

export interface PaymentProcessRequest {
  packageId: string;
  packageTitle: string;
  packageTitleAr?: string;
  hours: number;
  priceEgp: number;
  instructorId: string;
  instructorName: string;
  instructorAvatar: string;
  instructorPhone: string;
  strategy: PackageBookingStrategy;
  paymentMethod: PaymentMethod;
  studentId?: string;
  studentName?: string;
  studentPhone?: string;
  instapayReference?: string;
  instapayIpa?: string;
  mobileWalletNumber?: string;
  kickoffSlot?: { date: string; time: string };
  pickupLocation?: string;
  pickupLocationAr?: string;
  pickupCoordinates?: Coordinates;
  selectedPoint?: CenterPoint;
  centerRequestMatch?: {
    requestId: string;
    driverId: string;
    slotId?: string;
    date: string;
    timeSlot: string;
    selectedPoint?: CenterPoint;
  };
  sessionDurationMinutes?: number;
}

export interface PaymentProcessResponse {
  success: boolean;
  messageEn: string;
  messageAr: string;
  gatewayMode?: 'live_paymob' | 'live_fawry' | 'live_instapay' | 'sandbox_escrow';
  gatewayProvider?: string;
  gatewayStatus?: string;
  requiresClientAction?: boolean;
  iframeUrl?: string;
  redirectUrl?: string;
  fawryReferenceCode?: string;
  payment?: PaymentTransaction;
  packagePass?: StudentPackagePass;
  ledgerEntries?: EscrowLedgerEntry[];
}

export interface InstructorLessonFinancial {
  id: string;
  sessionId: string;
  studentName: string;
  studentPhone?: string;
  date: string;
  timeSlot: string;
  durationMinutes: number;
  grossAmountEgp: number;
  platformFeeEgp: number; // 15% Drevo platform commission
  netInstructorEgp: number; // 85% instructor earnings
  status: 'completed' | 'pending_escrow' | 'cancelled';
  disbursedAt?: string;
}

export interface InstructorEarningsReport {
  totalGrossEgp: number;
  completedLessonsCount: number;
  completedGrossEgp: number;
  completedNetEarningsEgp: number;
  pendingLessonsCount: number;
  pendingGrossEgp: number;
  pendingNetEarningsEgp: number;
  platformCommissionRate: number; // 0.15
  platformCommissionCollectedEgp: number;
  platformCommissionPendingEgp: number;
  availableBalanceEgp: number;
  withdrawnTotalEgp: number;
  penaltyFinesTotalEgp: number;
  lessonsBreakdown: InstructorLessonFinancial[];
}

export interface InstructorBankTransfer {
  id: string;
  instructorId: string;
  instructorName: string;
  amountEgp: number;
  bankName: string;
  accountNumberOrIban: string;
  accountHolderName: string;
  transferMethod: 'cib_bank' | 'nbe_bank' | 'banque_misr' | 'qnb_bank' | 'instapay' | 'vodafone_cash';
  referenceNumber: string;
  status: 'requested' | 'approved' | 'completed' | 'rejected';
  feeEgp: number;
  createdAt: string;
  completedAt?: string;
  transferReceiptUrl?: string;
}

export interface RegisteredEgyptianBankAccount {
  id: string;
  instructorId: string;
  bankName: string;
  bankNameAr: string;
  accountHolderName: string;
  accountNumber: string;
  iban: string;
  branchName?: string;
  instapayAddress?: string;
  isPrimary: boolean;
  verified: boolean;
}

export interface InstructorReview {
  id: string;
  sessionId: string;
  sessionNumber?: number;
  packagePassId?: string;
  instructorId: string;
  studentId: string;
  studentName: string;
  rating: number; // 1 to 5
  tags: string[];
  comment: string;
  createdAt: string;
}

export interface BookingMessage {
  id: string;
  bookingId: string;
  senderRole: 'student' | 'instructor' | 'center_driver' | 'center_manager' | 'system';
  senderId: string;
  senderName: string;
  messageText: string;
  messageType: 'text' | 'meeting_point_proposal' | 'gps_pin' | 'quick_template';
  meetingPointName?: string;
  meetingPointLat?: number;
  meetingPointLng?: number;
  status: 'sent' | 'delivered' | 'read';
  createdAt: string;
}

export type TrainingCenterStatus = 'pending' | 'approved' | 'rejected' | 'suspended' | 'docs_requested';

export type ShiftId = 'morning' | 'evening' | 'night';

export interface CenterDriverWorkingHour {
  day: string;
  dayAr: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
  shifts?: ShiftId[];
}

export interface TrainingCenterDocuments {
  commercialRegisterNumber?: string;
  taxCardNumber?: string;
  moroorPermitNumber?: string;
  commercialRegisterUploaded?: boolean;
  taxCardUploaded?: boolean;
  moroorPermitUploaded?: boolean;
  fleetInspectionUploaded?: boolean;
  managerIdUploaded?: boolean;
}

export interface CenterPackagePriceConfig {
  packageId: string;
  hours: number;
  title?: string;
  titleAr?: string;
  basePriceEgp: number;
  customerPriceEgp: number;
}

export interface TrainingCenter {
  id: string;
  orgCode: string;
  name: string;
  nameAr: string;
  logoUrl: string;
  email: string;
  phone: string;
  contactPersonName: string;
  contactPersonPhone: string;
  locationArea: string;
  locationAreaAr: string;
  address: string;
  addressAr: string;
  coordinates?: { lat: number; lng: number };
  points?: {
    id: string;
    nameEn: string;
    nameAr: string;
    addressEn: string;
    addressAr: string;
    coordinates: { lat: number; lng: number };
  }[];
  serviceAreas: string[];
  servicesOffered: string[];
  transmissionsOffered: TransmissionType[];
  declaredInstructorsCount: number;
  basePriceEgp: number;
  commissionRate: number; // e.g., 0.15 = 15%
  customerPriceEgp: number; // basePriceEgp * (1 + commissionRate)
  packagePricing?: Record<string, CenterPackagePriceConfig>;
  agreementTerms?: string;
  documents: TrainingCenterDocuments;
  status: TrainingCenterStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
  // Computed live aggregates
  driversCount?: number;
  activeDriversCount?: number;
  requestsCount?: number;
  acceptedCount?: number;
  rejectedCount?: number;
  confirmedCount?: number;
  completedCount?: number;
  totalRevenueEgp?: number;
  sessionDurationMinutes?: number;
}

export type CenterRequestStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'awaiting_driver_selection'
  | 'driver_proposed'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'claimed_by_other';

export interface CenterProposedSlot {
  slotId: string;
  date: string;
  timeSlot: string;
  dayLabel?: string;
  confirmedAvailable: boolean;
}

export interface CenterProposedDriver {
  driverId: string;
  driverName: string;
  driverNameAr: string;
  gender?: Gender;
  avatar: string;
  phone?: string;
  vehicleModel: string;
  vehicleYear?: number;
  transmission: TransmissionType;
  rating: number;
  reviewsCount: number;
  experienceYears: number;
  hourlyRateEgp: number;
  locationArea: string;
  locationAreaAr: string;
  bio?: string;
  bioAr?: string;
  qualifications?: string[];
  badges?: string[];
  completedLessons?: number;
  passRate?: number;
  videoReels?: InstructorVideoReel[];
  galleryPhotos?: string[];
  centerCustomerPriceEgp?: number;
  centerPackagePricing?: Record<string, CenterPackagePriceConfig>;
  address?: string;
  addressAr?: string;
  lat?: number;
  lng?: number;
  coordinates?: Coordinates;
  points?: CenterPoint[];
  centerAddress?: string;
  centerAddressAr?: string;
  centerCoordinates?: Coordinates;
  centerPoints?: CenterPoint[];
  confirmedSlots: CenterProposedSlot[];
  sessionDurationMinutes?: number;
}

export interface CenterBookingRequest {
  id: string;
  providerType: 'training_center' | 'independent';
  centerId: string;
  centerName: string;
  centerNameAr: string;
  centerLogo?: string;
  centerAddress?: string;
  centerAddressAr?: string;
  centerCoordinates?: Coordinates;
  centerPoints?: CenterPoint[];
  studentId: string;
  studentName: string;
  studentPhone: string;
  packageId?: string;
  packageTitle: string;
  packageTitleAr: string;
  amountEgp: number;
  serviceType: string;
  transmission: TransmissionType;
  locationArea: string;
  locationAreaAr: string;
  preferredDate: string;
  preferredTime: string;
  notes?: string;
  status: CenterRequestStatus;
  proposedDrivers: CenterProposedDriver[];
  selectedDriverId?: string;
  selectedDriverName?: string;
  selectedSlot?: {
    slotId?: string;
    date: string;
    timeSlot: string;
  };
  selectedPoint?: CenterPoint;
  pickupCoordinates?: Coordinates;
  rejectionReason?: string;
  cancelledBy?: string;
  assignedSessionId?: string;
  broadcastGroupId?: string;
  broadcastTotalTargets?: number;
  claimedByRequestId?: string;
  packagePassId?: string;
  totalSessions?: number;
  completedSessions?: number;
  slaDeadlineAt?: string;
  whatsappEscalatedAt?: string;
  whatsappStatus?: 'pending' | 'sent_live' | 'logged_sandbox' | 'not_needed' | 'failed';
  whatsappTargetPhone?: string;
  whatsappMessagePreview?: string;
  whatsappLink?: string;
  createdAt: string;
  updatedAt: string;
  sessionDurationMinutes?: number;
}

export type PricingDisplayMode = 'package_value' | 'center_value';

export interface PlatformSettings {
  pricingDisplayMode: PricingDisplayMode;
  centerSlaSeconds: number;
}

export interface WhatsappOutboundLog {
  id: string;
  requestId?: string;
  centerId?: string;
  centerName?: string;
  contactPersonName?: string;
  phone: string;
  messagePreview: string;
  whatsappLink: string;
  provider: string;
  deliveryMode: 'live_twilio_whatsapp' | 'sandbox_wa_link';
  gatewayMessageId?: string;
  status: 'sent' | 'logged_sandbox' | 'failed';
  errorMessage?: string;
  createdAt: string;
}

export interface PartnerNotification {
  id: string;
  recipientRole: 'center_manager' | 'center_driver' | 'independent_driver' | 'student' | 'admin';
  recipientId: string;
  requestId?: string;
  bookingId?: string;
  eventType:
    | 'new_request'
    | 'request_accepted'
    | 'request_rejected'
    | 'drivers_proposed'
    | 'booking_confirmed'
    | 'booking_completed'
    | 'booking_cancelled'
    | 'partner_status_changed'
    | 'payment_verified'
    | 'whatsapp_escalated'
    | 'chat_message'
    | 'next_session_requested'
    | 'next_session_confirmed'
    | 'next_session_declined'
    | 'live_location_shared'
    | 'driver_assigned';
  titleEn: string;
  titleAr: string;
  messageEn: string;
  messageAr: string;
  isRead: boolean;
  createdAt: string;
}

export type CenterUserRole = 'center_admin' | 'center_staff';

export interface CenterUser {
  id: string;
  centerId: string;
  username: string;
  displayName: string;
  role: CenterUserRole;
  active: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface CenterAuthSession {
  token: string;
  user: CenterUser;
  center: TrainingCenter;
}

export interface StudentProfile {
  id?: string;
  name: string;
  phone: string;
  gender?: Gender | '';
  area: string;
  areaAr: string;
  areas?: string[];
  areasAr?: string[];
  transmission: TransmissionType;
  goals: string[];
  goalsAr: string[];
  idVerified: boolean;
  onboarded: boolean;
  completedHours: number;
  totalRequiredHours: number;
}
