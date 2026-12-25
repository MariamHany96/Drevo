import { formatWhen } from '@core/utils/formatWhen';
import React, { useEffect, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import { getSessionToken } from '@core/api/apiBase';
import { BookingMeetingPointChatModal } from '@features/chat/BookingMeetingPointChatModal';
import { Avatar, EmptyState, SkeletonList, ErrorBanner, LogoUploadField, UrlInputField, DriverMediaManager, LocationPointsEditor } from '@shared/ui';
import {
  CenterBookingRequest,
  CenterProposedSlot,
  Instructor,
  PartnerNotification,
  InstructorAvailableSlot,
  CenterDriverWorkingHour,
  ShiftId,
  Gender,
  TransmissionType,
  InstructorVideoReel,
  CenterAuthSession,
  CenterUser,
  CenterUserRole,
  CenterPoint,
  Coordinates,
  CenterPackage,
} from '@core/types';
import { CenterPackagesTab } from './CenterPackagesTab';
import { DriverPackagesModal } from './DriverPackagesModal';
import {
  SHIFT_DEFINITIONS,
  SHIFT_MAP,
  ORDERED_WEEK_DAYS,
  getUpcomingDates,
  inferShiftsFromWorkingHour,
  buildWorkingHoursFromDayShifts,
  buildAvailableSlotsFromWorkingHours,
  getDriverAvailableShiftsForDay,
} from '@core/booking/shiftSchedule';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import { calculateCustomerPrice } from '@core/booking/pricingPolicy';
import {
  SESSION_DURATION_PRESETS,
  formatSessionDurationLabel,
  generateAllDailyTimeSlots,
  normalizeSessionDurationMinutes,
  resolveSessionDurationMinutes,
} from '@core/booking/sessionDuration';
import {
  Building2,
  Users,
  Inbox,
  Calendar,
  BarChart3,
  Settings,
  Bell,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Star,
  Car,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Globe,
  Send,
  X,
  Check,
  Award,
  Briefcase,
  RefreshCw,
  MessageCircle,
  KeyRound,
  LogOut,
  UserPlus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Smartphone,
  Package,
} from 'lucide-react';

type CenterTab = 'overview' | 'requests' | 'drivers' | 'packages' | 'bookings' | 'team' | 'profile';

const DEFAULT_DAYS = getUpcomingDates(7).map((d) => ({
  dayEn: d.dayEn,
  dayAr: d.dayAr,
  dateString: d.compactDateEn,
}));

const DEFAULT_TIME_WINDOWS = [
  '08:30 AM - 10:30 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:30 PM - 06:30 PM',
  '07:00 PM - 09:00 PM',
  '09:30 PM - 11:30 PM',
  '12:30 AM - 02:30 AM',
];

export const CenterWebPortal: React.FC = () => {
  const {
    setRole,
    language,
    setLanguage,
    refreshCenterEcosystem,
    partnerNotifications,
    setShowBookingSuccessToast,
    showBookingSuccessToast,
    refreshAccount,
  } = useApp();

  const isRtl = language === 'ar';

  // Center Authentication State (Token lives strictly in memory)
  const [centerSession, setCenterSession] = useState<CenterAuthSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<CenterTab>('overview');
  const [drivers, setDrivers] = useState<Instructor[]>([]);
  const [requests, setRequests] = useState<CenterBookingRequest[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [nextSlotRequests, setNextSlotRequests] = useState<any[]>([]);
  const [respondingNextSlotKey, setRespondingNextSlotKey] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<PartnerNotification[]>([]);
  const [centerUsers, setCenterUsers] = useState<CenterUser[]>([]);
  const [centerPackages, setCenterPackages] = useState<CenterPackage[]>([]);
  const [packagesModalDriver, setPackagesModalDriver] = useState<Instructor | null>(null);
  const [loading, setLoading] = useState(false);

  // Add / Edit Center Instructor Modal State
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Instructor | null>(null);
  const [savingDriver, setSavingDriver] = useState(false);
  const [driverModalError, setDriverModalError] = useState<string | null>(null);
  const [driverForm, setDriverForm] = useState({
    name: '',
    nameAr: '',
    gender: 'male' as Gender,
    phone: '',
    avatar: '',
    experienceYears: '5',
    qualificationsText: 'Moroor Test Prep, Defensive Highway Driving',
    vehicleModel: 'Hyundai Elantra CN7 (Dual Controls)',
    vehicleYear: '2024',
    transmission: 'automatic' as TransmissionType,
    locationArea: CANONICAL_EGYPT_REGIONS[0].en,
    hourlyRateEgp: '350',
    licenseNumber: '',
    shifts: ['morning'] as ShiftId[],
    galleryPhotos: [] as string[],
    videoReels: [] as InstructorVideoReel[],
    address: '',
    coordinates: undefined as Coordinates | undefined,
    points: [] as CenterPoint[],
    sessionDurationMinutes: 120,
  });

  // Team Sub-Users Creation Form (Center Admin Only)
  const [newTeamUser, setNewTeamUser] = useState<{
    username: string;
    displayName: string;
    password: string;
    role: CenterUserRole;
  }>({
    username: '',
    displayName: '',
    password: '',
    role: 'center_staff',
  });
  const [showTeamUserPassword, setShowTeamUserPassword] = useState(false);
  const [savingTeamUser, setSavingTeamUser] = useState(false);
  const [teamUserError, setTeamUserError] = useState<string | null>(null);

  // Request filter & Reject inline prompt
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>('all');
  const [rejectingRequestId, setRejectingRequestId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Propose Drivers Modal
  const [proposingRequest, setProposingRequest] = useState<CenterBookingRequest | null>(null);
  const [selectedDriverSlots, setSelectedDriverSlots] = useState<Record<string, CenterProposedSlot[]>>({});
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [submittingProposal, setSubmittingProposal] = useState(false);

  // Manage Driver Availability & Working Hours Modal
  const [scheduleDriver, setScheduleDriver] = useState<Instructor | null>(null);
  const [newSlotDay, setNewSlotDay] = useState(DEFAULT_DAYS[0].dateString);
  const [newSlotTime, setNewSlotTime] = useState(DEFAULT_TIME_WINDOWS[0]);
  const [editingHours, setEditingHours] = useState<CenterDriverWorkingHour[]>([]);
  const [confirmDeleteDriverId, setConfirmDeleteDriverId] = useState<string | null>(null);
  const [deletingDriverId, setDeletingDriverId] = useState<string | null>(null);

  // Center <-> Student Chat Modal
  const [chatTarget, setChatTarget] = useState<{
    bookingId: string;
    studentId?: string;
    studentName: string;
    pickupLocation: string;
    requestId?: string;
  } | null>(null);

  const activeCenter = centerSession?.center || null;
  const currentUser = centerSession?.user || null;
  const isCenterAdmin = currentUser?.role === 'center_admin';

  const [profileForm, setProfileForm] = useState({
    name: '',
    nameAr: '',
    phone: '',
    email: '',
    contactPersonName: '',
    contactPersonPhone: '',
    locationArea: CANONICAL_EGYPT_REGIONS[0].en,
    locationAreaAr: CANONICAL_EGYPT_REGIONS[0].ar,
    address: '',
    addressAr: '',
    coordinates: undefined as Coordinates | undefined,
    points: [] as CenterPoint[],
    logoUrl: '',
    sessionDurationMinutes: 120,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Check if an in-memory Bearer token is already active
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = getSessionToken() ? await ApiService.getCenterMe() : { success: false as const };
        if (!cancelled && res.success && res.user && res.center) {
          setCenterSession({
            token: '',
            user: res.user,
            center: res.center,
          });
        }
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadCenterTenantData = async (centerId: string) => {
    setLoading(true);
    try {
      const [drvList, reqList, bkgList, notifList, nextSlotList, usersList, pkgList] = await Promise.all([
        ApiService.getCenterDrivers(centerId, 'center_manager'),
        ApiService.getCenterRequests({ centerId }, 'center_manager'),
        ApiService.getCenterBookings(centerId, 'center_manager'),
        ApiService.getPartnerNotifications('center_manager', centerId),
        ApiService.getNextSlotRequests({ centerId }),
        ApiService.getCenterUsers(centerId, 'center_manager'),
        ApiService.getCenterPackages(centerId, 'center_manager'),
      ]);
      if (Array.isArray(drvList)) setDrivers(drvList);
      if (Array.isArray(reqList)) setRequests(reqList);
      if (Array.isArray(bkgList)) setBookings(bkgList);
      if (Array.isArray(notifList)) setNotifications(notifList);
      if (Array.isArray(nextSlotList)) setNextSlotRequests(nextSlotList);
      if (Array.isArray(usersList)) setCenterUsers(usersList);
      if (Array.isArray(pkgList)) setCenterPackages(pkgList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeCenter) {
      loadCenterTenantData(activeCenter.id);
      const region = resolveAreaBilingualLabels(activeCenter.locationArea || CANONICAL_EGYPT_REGIONS[0].en);
      setProfileForm({
        name: activeCenter.name || '',
        nameAr: activeCenter.nameAr || '',
        phone: activeCenter.phone || '',
        email: activeCenter.email || '',
        contactPersonName: activeCenter.contactPersonName || '',
        contactPersonPhone: activeCenter.contactPersonPhone || '',
        locationArea: region.en,
        locationAreaAr: activeCenter.locationAreaAr || region.ar,
        address: activeCenter.address || '',
        addressAr: activeCenter.addressAr || activeCenter.address || '',
        coordinates: activeCenter.coordinates,
        points: Array.isArray(activeCenter.points) ? activeCenter.points : [],
        logoUrl: activeCenter.logoUrl || '',
        sessionDurationMinutes: normalizeSessionDurationMinutes(activeCenter.sessionDurationMinutes, 120),
      });
    } else {
      setDrivers([]);
      setRequests([]);
      setBookings([]);
      setNotifications([]);
      setCenterUsers([]);
      setCenterPackages([]);
    }
  }, [activeCenter?.id]);

  // Live merge incoming SSE notifications for this center & refresh inbox automatically
  useEffect(() => {
    if (!activeCenter) return;
    const centerLiveNotifs = partnerNotifications.filter(
      (n) =>
        n.recipientRole === 'center_manager' &&
        (!n.recipientId || n.recipientId === activeCenter.id)
    );
    if (centerLiveNotifs.length > 0) {
      setNotifications((prev) => {
        const merged = [...centerLiveNotifs];
        for (const existing of prev) {
          if (!merged.some((m) => m.id === existing.id)) merged.push(existing);
        }
        return merged;
      });
    }
  }, [partnerNotifications.length, activeCenter?.id]);

  const handleCenterLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const uname = loginUsername.trim();
    if (!uname || !loginPassword) {
      setLoginError(
        isRtl ? 'يرجى إدخال اسم المستخدم وكلمة المرور.' : 'Please enter both username and password.'
      );
      return;
    }
    setLoggingIn(true);
    try {
      const res = await ApiService.loginCenterUser(uname, loginPassword);
      if (!res.success || !res.token || !res.user || !res.center) {
        setLoginError(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'بيانات الدخول غير صحيحة.' : 'Invalid username or password.')
        );
        return;
      }
      setCenterSession({
        token: res.token,
        user: res.user,
        center: res.center,
      });
      setLoginPassword('');
      setActiveTab('overview');
      void refreshAccount();
    } finally {
      setLoggingIn(false);
    }
  };

  const handleCenterLogout = async () => {
    await ApiService.signOut();
    setCenterSession(null);
    setDrivers([]);
    setRequests([]);
    setBookings([]);
    setNotifications([]);
    setCenterUsers([]);
    setLoginUsername('');
    setLoginPassword('');
  };

  const openCenterAddDriverModal = () => {
    if (!activeCenter) return;
    setEditingDriver(null);
    setDriverModalError(null);
    const defaultArea = resolveAreaBilingualLabels(activeCenter.locationArea).en;
    setDriverForm({
      name: '',
      nameAr: '',
      gender: 'male',
      phone: '',
      avatar: '',
      experienceYears: '5',
      qualificationsText: 'Moroor Test Prep, Defensive Highway Driving',
      vehicleModel: 'Hyundai Elantra CN7 (Dual Controls)',
      vehicleYear: '2024',
      transmission: 'automatic',
      locationArea: defaultArea,
      hourlyRateEgp: '350',
      licenseNumber: '',
      shifts: ['morning'],
      galleryPhotos: [],
      videoReels: [],
      address: activeCenter.address || '',
      coordinates: activeCenter.coordinates,
      points: Array.isArray(activeCenter.points) ? activeCenter.points : [],
      sessionDurationMinutes: normalizeSessionDurationMinutes(activeCenter.sessionDurationMinutes, 120),
    });
    setShowDriverModal(true);
  };

  const openCenterEditDriverModal = (drv: Instructor) => {
    setEditingDriver(drv);
    setDriverModalError(null);
    const derivedShifts = Array.from(
      new Set(
        (drv.workingHours || [])
          .filter((wh) => wh.enabled)
          .flatMap((wh) => inferShiftsFromWorkingHour(wh))
      )
    );
    const existingPhotos =
      drv.imageUrls && drv.imageUrls.length > 0
        ? drv.imageUrls
        : drv.galleryPhotos && drv.galleryPhotos.length > 0
        ? drv.galleryPhotos
        : [];
    const existingReels: InstructorVideoReel[] =
      drv.videoReels && drv.videoReels.length > 0
        ? drv.videoReels
        : (drv.videoLinks || []).map((url, idx) => ({
            id: `reel-${idx}`,
            title: `Lesson Preview ${idx + 1}`,
            titleAr: `مقطع تدريبي ${idx + 1}`,
            duration: '0:30',
            thumbnail: existingPhotos[0] || drv.avatar || '',
            videoUrl: url,
            viewsCount: 0,
            topic: 'Lesson Preview',
            topicAr: 'مقطع تدريبي',
          }));
    setDriverForm({
      name: drv.name || '',
      nameAr: drv.nameAr || '',
      gender: drv.gender || 'male',
      phone: drv.phone || '',
      avatar: drv.avatar || '',
      experienceYears: String(drv.experienceYears || 4),
      qualificationsText: (drv.qualifications || []).join(', '),
      vehicleModel: drv.vehicleModel || 'Hyundai Elantra CN7',
      vehicleYear: String(drv.vehicleYear || 2024),
      transmission: drv.transmission || 'automatic',
      locationArea: resolveAreaBilingualLabels(drv.locationArea || activeCenter?.locationArea || '').en,
      hourlyRateEgp: String(drv.hourlyRateEgp || 350),
      licenseNumber: drv.licenseNumber || '',
      shifts: derivedShifts.length > 0 ? derivedShifts : ['morning'],
      galleryPhotos: existingPhotos,
      videoReels: existingReels,
      address: drv.address || activeCenter?.address || '',
      coordinates: drv.coordinates || (typeof drv.lat === 'number' && typeof drv.lng === 'number' ? { lat: drv.lat, lng: drv.lng } : activeCenter?.coordinates),
      points: Array.isArray(drv.points) && drv.points.length > 0 ? drv.points : (activeCenter?.points || []),
      sessionDurationMinutes: resolveSessionDurationMinutes(drv, activeCenter),
    });
    setShowDriverModal(true);
  };

  const handleSaveCenterDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCenter) return;
    setDriverModalError(null);

    if (!driverForm.name.trim() || !driverForm.phone.trim()) {
      setDriverModalError(
        isRtl ? 'يرجى إدخال اسم المدرب ورقم الهاتف.' : 'Driver name and phone number are required.'
      );
      return;
    }
    if (driverForm.shifts.length === 0) {
      setDriverModalError(
        isRtl ? 'يرجى اختيار شيفت عمل واحد على الأقل للمدرب.' : 'Please select at least one working shift.'
      );
      return;
    }

    setSavingDriver(true);
    try {
      const regionLabels = resolveAreaBilingualLabels(driverForm.locationArea);
      const workingHours = buildWorkingHoursFromDayShifts(
        ORDERED_WEEK_DAYS.map((wd) => ({
          dayEn: wd.dayEn,
          dayAr: wd.dayAr,
          enabled: wd.dayEn !== 'Friday',
          shifts: wd.dayEn !== 'Friday' ? driverForm.shifts : [],
        }))
      );
      const qualifications = driverForm.qualificationsText
        .split(',')
        .map((q) => q.trim())
        .filter(Boolean);

      const cleanPhotos = driverForm.galleryPhotos.map((u) => u.trim()).filter(Boolean);
      const cleanReels = driverForm.videoReels.filter((r) => Boolean(r.videoUrl && r.videoUrl.trim()));
      const cleanVideoLinks = cleanReels.map((r) => (r.videoUrl || '').trim()).filter(Boolean);

      const payload: Record<string, any> = {
        name: driverForm.name.trim(),
        nameAr: driverForm.nameAr.trim() || driverForm.name.trim(),
        gender: driverForm.gender,
        phone: driverForm.phone.trim(),
        avatar: driverForm.avatar.trim() || '',
        experienceYears: Number(driverForm.experienceYears) || 4,
        qualifications,
        vehicleModel: driverForm.vehicleModel.trim() || 'Hyundai Elantra CN7',
        vehicleYear: Number(driverForm.vehicleYear) || 2024,
        transmission: driverForm.transmission,
        locationArea: regionLabels.en,
        locationAreaAr: regionLabels.ar,
        hourlyRateEgp: Number(driverForm.hourlyRateEgp) || 350,
        licenseNumber: driverForm.licenseNumber.trim(),
        workingHours,
        imageUrls: cleanPhotos,
        galleryPhotos: cleanPhotos,
        videoReels: cleanReels,
        videoLinks: cleanVideoLinks,
        address: driverForm.address.trim(),
        addressAr: driverForm.address.trim(),
        coordinates: driverForm.coordinates,
        lat: driverForm.coordinates?.lat,
        lng: driverForm.coordinates?.lng,
        points: driverForm.points,
        sessionDurationMinutes: normalizeSessionDurationMinutes(
          driverForm.sessionDurationMinutes,
          normalizeSessionDurationMinutes(activeCenter.sessionDurationMinutes, 120)
        ),
      };

      const res = editingDriver
        ? await ApiService.updateCenterDriver(activeCenter.id, editingDriver.id, payload, 'center_manager')
        : await ApiService.addCenterDriver(activeCenter.id, payload, 'center_manager');

      if (!res.success) {
        setDriverModalError(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'تعذر حفظ بيانات مدرب المركز.' : 'Failed to save center instructor.')
        );
        return;
      }

      setShowDriverModal(false);
      await Promise.all([loadCenterTenantData(activeCenter.id), refreshCenterEcosystem()]);
      setShowBookingSuccessToast(
        editingDriver
          ? isRtl
            ? 'تم تحديث بيانات المدرب ومزامنته مع بوابة الإدارة.'
            : 'Instructor updated and synced to Admin Portal.'
          : isRtl
          ? 'تمت إضافة المدرب للمركز ومزامنته فوراً مع بوابة الإدارة.'
          : 'Instructor added and synced immediately to Admin Portal.'
      );
    } finally {
      setSavingDriver(false);
    }
  };

  const handleCreateSubUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCenter || !isCenterAdmin) return;
    setTeamUserError(null);

    const uname = newTeamUser.username.trim();
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(uname)) {
      setTeamUserError(
        isRtl
          ? 'اسم المستخدم يجب أن يكون 3–40 حرفاً (أحرف إنجليزية وأرقام أو ._-).'
          : 'Username must be 3–40 characters (letters, digits, ., _, -).'
      );
      return;
    }
    if (newTeamUser.password.length < 6) {
      setTeamUserError(
        isRtl ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' : 'Password must be at least 6 characters.'
      );
      return;
    }

    setSavingTeamUser(true);
    try {
      const res = await ApiService.createCenterUser(
        activeCenter.id,
        {
          username: uname,
          password: newTeamUser.password,
          displayName: newTeamUser.displayName.trim() || uname,
          role: newTeamUser.role,
        },
        'center_manager'
      );
      if (!res.success || !res.user) {
        setTeamUserError(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'تعذر إنشاء المستخدم.' : 'Failed to create user.')
        );
        return;
      }
      setNewTeamUser({ username: '', displayName: '', password: '', role: 'center_staff' });
      await loadCenterTenantData(activeCenter.id);
      setShowBookingSuccessToast(
        isRtl ? `تم إنشاء حساب "${res.user.username}" بنجاح.` : `Created team login "${res.user.username}".`
      );
    } finally {
      setSavingTeamUser(false);
    }
  };

  const handleDeleteSubUser = async (usr: CenterUser) => {
    if (!activeCenter || !isCenterAdmin) return;
    const res = await ApiService.deleteCenterUser(activeCenter.id, usr.id, 'center_manager');
    if (res.success) {
      await loadCenterTenantData(activeCenter.id);
      setShowBookingSuccessToast(
        isRtl ? `تم حذف المستخدم ${usr.username}.` : `Removed user ${usr.username}.`
      );
    } else {
      setShowBookingSuccessToast(
        (isRtl ? res.errorAr : res.error) ||
          (isRtl ? 'تعذر حذف المستخدم.' : 'Could not remove user.')
      );
    }
  };

  const handleDeleteDriver = async (drv: Instructor) => {
    if (!activeCenter) return;
    setDeletingDriverId(drv.id);
    try {
      const res = await ApiService.deleteCenterDriver(activeCenter.id, drv.id, 'center_manager');
      if (res.success) {
        setConfirmDeleteDriverId(null);
        await Promise.all([loadCenterTenantData(activeCenter.id), refreshCenterEcosystem()]);
        setShowBookingSuccessToast(
          isRtl
            ? `تم حذف المدرب ${drv.nameAr || drv.name} بنجاح.`
            : `Removed instructor ${drv.name}.`
        );
      } else {
        setShowBookingSuccessToast(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'تعذر حذف المدرب.' : 'Could not remove instructor.')
        );
      }
    } finally {
      setDeletingDriverId(null);
    }
  };

  if (checkingSession) {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full min-h-screen bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center p-6 font-sans"
      >
        <div className="max-w-sm w-full bg-white border border-[#E4E7EF] rounded-[24px] p-6 text-center yd-card-shadow space-y-3">
          <RefreshCw className="w-7 h-7 mx-auto text-[#0044FC] animate-spin" />
          <p className="text-xs font-bold text-[#3D4466]">
            {isRtl ? 'جاري التحقق من جلسة المركز...' : 'Verifying center session...'}
          </p>
        </div>
      </div>
    );
  }

  // Center Partner Login Gate (External Web Portal at /center)
  if (!centerSession || !activeCenter) {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full min-h-screen bg-[#F6F7FA] text-[#0A1230] flex flex-col font-sans overflow-x-hidden"
      >
        <header className="bg-white/95 backdrop-blur-md border-b border-[#E4E7EF] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5 yd-card-subtle">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl font-black tracking-tight text-[#0A1230] shrink-0">
              {isRtl ? (
                'دريفو'
              ) : (
                <>
                  Dre<span className="text-[#0044FC]">vo</span>
                </>
              )}
            </span>
            <span className="text-xs font-bold text-[#5F6582] border-s border-[#E4E7EF] ps-2.5 truncate">
              {isRtl ? 'بوابة مراكز التدريب المعتمدة' : 'Training Centers Partner Portal'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRole('student')}
              className="min-h-[38px] px-3 py-1.5 rounded-[12px] bg-[#EBF0FF] hover:bg-[#DCE5FF] border border-[#D6E0FF] text-xs font-bold text-[#0044FC] flex items-center gap-1.5 cursor-pointer yd-press transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isRtl ? 'التطبيق' : 'Mobile App'}</span>
            </button>
            <button
              type="button"
              onClick={() => setLanguage(isRtl ? 'en' : 'ar')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-xs font-bold text-[#0A1230] flex items-center gap-1.5 cursor-pointer yd-press transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#0044FC]" />
              <span>{isRtl ? 'English' : 'العربية'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <form
            onSubmit={handleCenterLogin}
            data-testid="center-login-form"
            className="max-w-md w-full bg-white border border-[#E4E7EF] rounded-[24px] p-6 sm:p-8 yd-card-shadow space-y-5 yd-rise"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-[16px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-center text-[#0044FC] shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-black text-[#0A1230] tracking-tight">
                  {isRtl ? 'تسجيل دخول مركز التدريب' : 'Center Partner Sign In'}
                </h1>
                <p className="text-xs text-[#5F6582]">
                  {isRtl
                    ? 'ادخل باسم المستخدم وكلمة المرور المرسلين من إدارة دريفو'
                    : 'Sign in with the username and password issued by Drevo Admin'}
                </p>
              </div>
            </div>

            {loginError && <ErrorBanner message={loginError} />}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#3D4466] mb-1.5">
                  {isRtl ? 'اسم المستخدم' : 'Username'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  autoComplete="username"
                  data-testid="center-login-username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="academy_admin"
                  className="w-full min-h-[50px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono text-sm focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>

              <div>
                <label className="block font-bold text-[#3D4466] mb-1.5">
                  {isRtl ? 'كلمة المرور' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    autoComplete="current-password"
                    data-testid="center-login-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[50px] px-3.5 pe-11 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono text-sm focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                  />
                  <button
                    type="button"
                    aria-label={isRtl ? 'إظهار أو إخفاء كلمة المرور' : 'Toggle password visibility'}
                    onClick={() => setShowLoginPassword((v) => !v)}
                    className="absolute end-3 top-3.5 text-[#5F6582] hover:text-[#0A1230] cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              data-testid="center-login-submit"
              className="w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white font-bold text-sm cursor-pointer yd-press shadow-[0_8px_20px_rgba(0,68,252,0.22)] transition-colors flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {loggingIn
                  ? isRtl
                    ? 'جاري تسجيل الدخول...'
                    : 'Signing in...'
                  : isRtl
                  ? 'دخول إلى لوحة المركز'
                  : 'Sign In to Center Portal'}
              </span>
            </button>

            <div className="p-3.5 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] text-[11px] text-[#5F6582] leading-relaxed">
              {isRtl
                ? 'للحصول على حساب دخول لمركزك، تواصل مع إدارة دريفو لتسجيل المركز واستلام رابط الدخول واسم المستخدم وكلمة المرور.'
                : 'New partner centers receive their login username and password from Drevo Administration upon center onboarding.'}
            </div>
          </form>
        </main>
      </div>
    );
  }

  // Stats
  const activeDrivers = drivers.filter((d) => d.status === 'active');
  const pendingReqs = requests.filter((r) => r.status === 'pending');
  const acceptedOrProposedReqs = requests.filter((r) =>
    ['accepted', 'awaiting_driver_selection', 'driver_proposed'].includes(r.status)
  );
  const confirmedReqs = requests.filter((r) => r.status === 'confirmed');
  const completedReqs = requests.filter((r) => r.status === 'completed');
  const cancelledOrRejectedReqs = requests.filter((r) => ['cancelled', 'rejected'].includes(r.status));
  const totalDecided = requests.filter((r) => r.status !== 'pending').length;
  const acceptanceRate =
    totalDecided > 0
      ? Math.round(((totalDecided - requests.filter((r) => r.status === 'rejected').length) / totalDecided) * 100)
      : 100;
  const grossRevenue = [...confirmedReqs, ...completedReqs].reduce((s, r) => s + (r.amountEgp || 0), 0);
  const netRevenue = Math.round(grossRevenue * (1 - (activeCenter.commissionRate ?? 0.15)));
  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  // Handlers
  const handleRespondRequest = async (reqId: string, action: 'accept' | 'reject', reason?: string) => {
    const res = await ApiService.respondToCenterRequest(reqId, activeCenter.id, action, reason);
    if (res.success && res.request) {
      setRejectingRequestId(null);
      setRejectionReason('');
      await loadCenterTenantData(activeCenter.id);
      await refreshCenterEcosystem();
      setShowBookingSuccessToast(
        action === 'accept'
          ? isRtl
            ? 'تم قبول الطلب! اختر الآن المدربين المتاحين ومواعيدهم لإرسالها للطالب.'
            : 'Request accepted! Now propose available drivers and confirmed slots.'
          : isRtl
          ? 'تم رفض الطلب وإخطار المتدرب.'
          : 'Request rejected and student notified.'
      );
      if (action === 'accept') {
        openProposeDriversModal(res.request);
      }
    }
  };

  const getSelectableSlotsForDriver = (driver: Instructor): InstructorAvailableSlot[] => {
    if (driver.availableSlots && driver.availableSlots.length > 0) {
      return driver.availableSlots;
    }
    if (driver.workingHours && driver.workingHours.length > 0) {
      return buildAvailableSlotsFromWorkingHours(driver.id, driver.workingHours, 5);
    }
    return [];
  };

  const toProposedSlot = (slot: InstructorAvailableSlot): CenterProposedSlot => ({
    slotId: slot.id,
    date: slot.dateString,
    timeSlot: slot.timeSlot,
    dayLabel: isRtl ? slot.dayAr : slot.dayEn,
    confirmedAvailable: true,
  });

  const openProposeDriversModal = (req: CenterBookingRequest) => {
    setProposingRequest(req);
    setProposalError(null);
    const initial: Record<string, CenterProposedSlot[]> = {};
    if (req.proposedDrivers && req.proposedDrivers.length > 0) {
      for (const pd of req.proposedDrivers) {
        initial[pd.driverId] = pd.confirmedSlots || [];
      }
    }
    setSelectedDriverSlots(initial);
  };

  const toggleSelectDriver = (driver: Instructor) => {
    const openSlots = getSelectableSlotsForDriver(driver).filter((s) => !s.isBooked && !s.isBlocked);
    if (openSlots.length === 0) return;
    setSelectedDriverSlots((prev) => {
      const next = { ...prev };
      if ((next[driver.id] || []).length > 0) {
        delete next[driver.id];
      } else {
        next[driver.id] = openSlots.map(toProposedSlot);
      }
      return next;
    });
  };

  const handleSelectAllAvailableDrivers = () => {
    const next: Record<string, CenterProposedSlot[]> = {};
    for (const drv of activeDrivers) {
      const openSlots = getSelectableSlotsForDriver(drv).filter((s) => !s.isBooked && !s.isBlocked);
      if (openSlots.length > 0) {
        next[drv.id] = openSlots.map(toProposedSlot);
      }
    }
    setSelectedDriverSlots(next);
  };

  const toggleProposedSlot = (driver: Instructor, slot: InstructorAvailableSlot) => {
    if (slot.isBooked || slot.isBlocked) return;
    setSelectedDriverSlots((prev) => {
      const currentList = prev[driver.id] || [];
      const exists = currentList.some((s) => s.slotId === slot.id);
      const nextList = exists
        ? currentList.filter((s) => s.slotId !== slot.id)
        : [...currentList, toProposedSlot(slot)];
      const next = { ...prev };
      if (nextList.length === 0) delete next[driver.id];
      else next[driver.id] = nextList;
      return next;
    });
  };

  const handleSubmitProposedDrivers = async () => {
    if (!proposingRequest) return;
    setProposalError(null);
    const proposals = Object.entries(selectedDriverSlots)
      .filter(([, slots]) => slots.length > 0)
      .map(([driverId, confirmedSlots]) => ({ driverId, confirmedSlots }));

    if (proposals.length === 0) {
      setProposalError(
        isRtl
          ? 'يجب اختيار مدرب واحد على الأقل وتأكيد توفر موعد واحد على الأقل.'
          : 'Select at least one active driver and confirm at least one available time slot.'
      );
      return;
    }

    setSubmittingProposal(true);
    try {
      const res = await ApiService.proposeCenterDrivers(proposingRequest.id, activeCenter.id, proposals);
      if (!res.success) {
        setProposalError(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'تعذر ترشيح المدربين حالياً.' : 'Failed to propose drivers')
        );
        return;
      }
      setProposingRequest(null);
      await loadCenterTenantData(activeCenter.id);
      await refreshCenterEcosystem();
      setShowBookingSuccessToast(
        isRtl
          ? `تم إرسال ${proposals.length} مدربين بمواعيد مؤكدة إلى المتدرب للاختيار!`
          : `Sent ${proposals.length} confirmed instructor(s) & slots to customer!`
      );
    } finally {
      setSubmittingProposal(false);
    }
  };

  const handleCompleteRequestSession = async (requestId: string) => {
    const res = await ApiService.completeCenterRequestSession(requestId, activeCenter.id);
    if (res.success && res.request) {
      await Promise.all([loadCenterTenantData(activeCenter.id), refreshCenterEcosystem()]);
      const done = res.request.completedSessions ?? 0;
      const total = res.request.totalSessions ?? 5;
      setShowBookingSuccessToast(
        isRtl
          ? `تم تسجيل إتمام الحصة (${done} / ${total}). ${done >= total ? 'يمكنك الآن تأكيد اكتمال الطلب!' : ''}`
          : `Session completed (${done} / ${total}).${done >= total ? ' You can now mark this request Completed!' : ''}`
      );
    } else {
      setShowBookingSuccessToast(
        (isRtl ? res.errorAr : res.error) ||
          (isRtl ? 'تعذر تسجيل إتمام الحصة.' : 'Could not record completed session.')
      );
    }
  };

  const handleRespondNextSlot = async (
    item: any,
    action: 'confirm' | 'decline'
  ) => {
    const key = `${item.packagePassId}-${item.sessionNumber}`;
    setRespondingNextSlotKey(key);
    try {
      const res = await ApiService.respondNextLessonSlot({
        packagePassId: item.packagePassId,
        sessionNumber: Number(item.sessionNumber),
        instructorId: item.instructorId,
        action,
      });
      if (res.success) {
        await Promise.all([loadCenterTenantData(activeCenter.id), refreshCenterEcosystem()]);
        setShowBookingSuccessToast(
          action === 'confirm'
            ? isRtl
              ? `تم تأكيد توفر المدرب للحصة #${item.sessionNumber} (${item.date} · ${item.timeSlot})!`
              : `Confirmed Lesson #${item.sessionNumber} (${item.date} · ${item.timeSlot})!`
            : isRtl
            ? `تم الاعتذار عن الحصة #${item.sessionNumber} وإشعار المتدرب لاختيار موعد آخر.`
            : `Declined Lesson #${item.sessionNumber}; student notified to pick another slot.`
        );
      } else {
        setShowBookingSuccessToast(res.error || 'Failed to update next-lesson slot.');
      }
    } finally {
      setRespondingNextSlotKey(null);
    }
  };

  const handleBookingLifecycleStatus = async (requestId: string, status: 'completed' | 'cancelled') => {
    const res = await ApiService.updateCenterBookingStatus(
      requestId,
      status,
      status === 'cancelled' ? 'Cancelled by training center' : undefined,
      'center_manager'
    );
    if (res.success) {
      await loadCenterTenantData(activeCenter.id);
      await refreshCenterEcosystem();
      setShowBookingSuccessToast(
        status === 'completed'
          ? isRtl
            ? 'تم إنهاء الطلب بعد إتمام كافة الحصص بنجاح.'
            : 'Request marked completed after all sessions finished.'
          : isRtl
          ? 'تم إلغاء الحجز وتحرير موعد المدرب.'
          : 'Booking cancelled and driver slot freed.'
      );
    } else {
      setShowBookingSuccessToast(
        (isRtl ? res.errorAr : res.error) ||
          (isRtl
            ? 'يجب إتمام جميع الحصص التدريبية أولاً قبل إنهاء الطلب.'
            : 'All sessions must be completed before marking the request complete.')
      );
    }
  };

  const openDriverScheduleModal = (drv: Instructor) => {
    setScheduleDriver(drv);
    const driverDur = resolveSessionDurationMinutes(drv, activeCenter);
    const dynamicWindows = generateAllDailyTimeSlots(driverDur, true);
    if (dynamicWindows.length > 0) {
      setNewSlotTime(dynamicWindows[0]);
    }
    setEditingHours(
      drv.workingHours && drv.workingHours.length > 0
        ? drv.workingHours
        : [
            { day: 'Saturday', dayAr: 'السبت', enabled: true, startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] },
            { day: 'Sunday', dayAr: 'الأحد', enabled: true, startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] },
            { day: 'Monday', dayAr: 'الإثنين', enabled: true, startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] },
            { day: 'Tuesday', dayAr: 'الثلاثاء', enabled: true, startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] },
            { day: 'Wednesday', dayAr: 'الأربعاء', enabled: true, startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] },
            { day: 'Thursday', dayAr: 'الخميس', enabled: true, startTime: '08:00', endTime: '24:00', shifts: ['morning', 'evening'] },
            { day: 'Friday', dayAr: 'الجمعة', enabled: false, startTime: '08:00', endTime: '16:00', shifts: [] },
          ]
    );
  };

  const toggleCenterDriverShift = (dayName: string, shiftId: ShiftId) => {
    setEditingHours((prev) => {
      const next = prev.map((wh) => {
        if (wh.day !== dayName) return wh;
        const current = wh.enabled ? inferShiftsFromWorkingHour(wh) : [];
        const has = current.includes(shiftId);
        const updatedShifts = has ? current.filter((s) => s !== shiftId) : [...current, shiftId];
        const rebuilt = buildWorkingHoursFromDayShifts([
          {
            dayEn: wh.day,
            dayAr: wh.dayAr,
            enabled: updatedShifts.length > 0,
            shifts: updatedShifts,
          },
        ]);
        return rebuilt[0];
      });
      return next;
    });
  };

  const handleAddSlotToDriver = async () => {
    if (!scheduleDriver) return;
    const dayMeta = DEFAULT_DAYS.find((d) => d.dateString === newSlotDay) || DEFAULT_DAYS[0];
    const currentSlots = scheduleDriver.availableSlots || [];
    if (currentSlots.some((s) => s.dateString === newSlotDay && s.timeSlot === newSlotTime)) return;
    const updatedSlots: InstructorAvailableSlot[] = [
      ...currentSlots,
      {
        id: `slot-${Date.now()}`,
        dayEn: dayMeta.dayEn,
        dayAr: dayMeta.dayAr,
        dateString: newSlotDay,
        timeSlot: newSlotTime,
        isBooked: false,
      },
    ];
    const res = await ApiService.updateCenterDriver(
      activeCenter.id,
      scheduleDriver.id,
      { availableSlots: updatedSlots, workingHours: editingHours },
      'center_manager'
    );
    if (res.success && res.driver) {
      setScheduleDriver(res.driver);
      await loadCenterTenantData(activeCenter.id);
    }
  };

  const handleRemoveSlotFromDriver = async (slotId: string) => {
    if (!scheduleDriver) return;
    const updatedSlots = (scheduleDriver.availableSlots || []).filter((s) => s.id !== slotId);
    const res = await ApiService.updateCenterDriver(
      activeCenter.id,
      scheduleDriver.id,
      { availableSlots: updatedSlots },
      'center_manager'
    );
    if (res.success && res.driver) {
      setScheduleDriver(res.driver);
      await loadCenterTenantData(activeCenter.id);
    }
  };

  const handleSaveWorkingHours = async () => {
    if (!scheduleDriver) return;
    const bookedSlots = (scheduleDriver.availableSlots || []).filter((s) => s.isBooked || s.isBlocked);
    const driverDur = resolveSessionDurationMinutes(scheduleDriver, activeCenter);
    const syncedOpenSlots = buildAvailableSlotsFromWorkingHours(scheduleDriver.id, editingHours, 10, driverDur);
    await ApiService.updateCenterDriver(
      activeCenter.id,
      scheduleDriver.id,
      { workingHours: editingHours, availableSlots: [...bookedSlots, ...syncedOpenSlots] },
      'center_manager'
    );
    setScheduleDriver(null);
    await loadCenterTenantData(activeCenter.id);
    setShowBookingSuccessToast(isRtl ? 'تم حفظ ساعات العمل والشيفتات المتاحة بنجاح.' : 'Driver working hours & shift slots synced.');
  };

  const handleSaveBusinessProfile = async () => {
    if (!activeCenter) return;
    setSavingProfile(true);
    try {
      const region = resolveAreaBilingualLabels(profileForm.locationArea);
      const payload = {
        ...profileForm,
        locationArea: region.en,
        locationAreaAr: profileForm.locationAreaAr || region.ar,
        sessionDurationMinutes: normalizeSessionDurationMinutes(profileForm.sessionDurationMinutes, 120),
      };
      const res = await ApiService.updateTrainingCenterProfile(activeCenter.id, payload, 'center_manager');
      if (res.success) {
        if (res.center) {
          setCenterSession((prev) => (prev ? { ...prev, center: res.center! } : prev));
        }
        await refreshCenterEcosystem();
        setShowBookingSuccessToast(
          isRtl
            ? 'تم تحديث بيانات المركز وموقعه على خرائط جوجل ونقاط التجمع بنجاح.'
            : 'Center profile, Google Maps location & pickup points updated.'
        );
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const filteredRequests = requests.filter((r) =>
    requestStatusFilter === 'all' ? true : r.status === requestStatusFilter
  );

  const statusBadge = (status: string) => {
    const map: Record<string, { labelEn: string; labelAr: string; cls: string }> = {
      pending: { labelEn: 'Pending', labelAr: 'قيد الانتظار', cls: 'bg-[#FFF4DC] text-[#7A4D00] border border-[#F5DFA8]' },
      accepted: { labelEn: 'Accepted', labelAr: 'مقبول', cls: 'bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF]' },
      awaiting_driver_selection: {
        labelEn: 'Awaiting Driver Proposal',
        labelAr: 'بانتظار ترشيح المدربين',
        cls: 'bg-[#EBF0FF] text-[#0030B8] border border-[#D6E0FF]',
      },
      driver_proposed: {
        labelEn: 'Drivers Proposed (Customer Selecting)',
        labelAr: 'تم ترشيح المدربين (بانتظار العميل)',
        cls: 'bg-[#FFF4DC] text-[#7A4D00] border border-[#F5DFA8]',
      },
      confirmed: { labelEn: 'Confirmed', labelAr: 'مؤكد', cls: 'bg-[#E6F6EE] text-[#0B8A4E] border border-[#A6E2C4]' },
      completed: { labelEn: 'Completed', labelAr: 'مكتمل', cls: 'bg-[#0B8A4E] text-white' },
      rejected: { labelEn: 'Rejected', labelAr: 'مرفوض', cls: 'bg-[#FDECEA] text-[#B42318] border border-[#F5C2C0]' },
      cancelled: { labelEn: 'Cancelled', labelAr: 'ملغي', cls: 'bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF]' },
      claimed_by_other: {
        labelEn: 'Claimed by Another Partner',
        labelAr: 'تم حجزه بواسطة شريك آخر',
        cls: 'bg-[#F0F2F7] text-[#5F6582] border border-[#E4E7EF]',
      },
    };
    const m = map[status] || map.pending;
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${m.cls}`}>
        {isRtl ? m.labelAr : m.labelEn}
      </span>
    );
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full min-h-screen bg-[#F6F7FA] text-[#0A1230] flex flex-col font-sans overflow-x-hidden"
    >
      {/* Top Widescreen Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E4E7EF] px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 yd-card-subtle">
        <div className="flex items-center gap-3 min-w-0">
          {activeCenter.logoUrl ? (
            <Avatar
              src={activeCenter.logoUrl}
              name={isRtl ? activeCenter.nameAr || activeCenter.name : activeCenter.name}
              size="sm"
            />
          ) : (
            <div className="w-10 h-10 rounded-[14px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-center text-[#0044FC] shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-black text-sm sm:text-base text-[#0A1230] tracking-tight">
                {isRtl ? activeCenter.nameAr : activeCenter.name}
              </h1>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-[8px] bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF]">
                {activeCenter.orgCode}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  activeCenter.status === 'approved'
                    ? 'bg-[#E6F6EE] text-[#0B8A4E] border-[#A6E2C4]'
                    : activeCenter.status === 'pending'
                    ? 'bg-[#FFF4DC] text-[#7A4D00] border-[#F5DFA8]'
                    : 'bg-[#FDECEA] text-[#B42318] border-[#F5C2C0]'
                }`}
              >
                {isRtl
                  ? ({
                      approved: 'معتمد',
                      pending: 'قيد المراجعة',
                      suspended: 'موقوف',
                      docs_requested: 'مطلوب مستندات',
                      rejected: 'مرفوض',
                    }[activeCenter.status] || activeCenter.status)
                  : activeCenter.status.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-[#5F6582]">
              {isRtl ? activeCenter.locationAreaAr : activeCenter.locationArea} ·{' '}
              {isRtl ? 'لوحة إدارة الشريك — دريفو' : 'Drevo Training Center Multi-Tenant Portal'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Authenticated Center User Badge */}
          {currentUser && (
            <div className="px-3 py-1.5 rounded-[12px] bg-[#F6F7FA] border border-[#E4E7EF] text-xs flex items-center gap-2">
              <span className="font-bold text-[#0A1230]">{currentUser.displayName || currentUser.username}</span>
              <span className="font-mono text-[10px] text-[#5F6582]" dir="ltr">@{currentUser.username}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isCenterAdmin
                    ? 'bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF]'
                    : 'bg-white text-[#3D4466] border border-[#E4E7EF]'
                }`}
              >
                {isCenterAdmin ? (isRtl ? 'مدير المركز' : 'Admin') : isRtl ? 'موظف' : 'Staff'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => loadCenterTenantData(activeCenter.id)}
            aria-label={isRtl ? 'تحديث البيانات' : 'Refresh'}
            className="min-h-[38px] min-w-[38px] p-2 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-[#3D4466] cursor-pointer yd-press flex items-center justify-center transition-colors"
            title={isRtl ? 'تحديث البيانات' : 'Refresh'}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleCenterLogout}
            data-testid="center-logout-btn"
            className="min-h-[38px] px-3.5 py-1.5 rounded-[12px] bg-[#FDECEA] hover:bg-[#FAD4D0] border border-[#F5C2C0] text-xs font-bold text-[#B42318] flex items-center gap-1.5 cursor-pointer yd-press transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تسجيل خروج' : 'Sign Out'}</span>
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {showBookingSuccessToast && (
        <div className="fixed bottom-4 start-4 end-4 sm:start-auto sm:end-5 z-50 sm:max-w-md bg-white border border-[#D6E0FF] text-[#0A1230] px-4 py-3.5 rounded-[18px] yd-card-shadow flex items-center gap-2.5 yd-rise">
          <div className="w-7 h-7 rounded-[10px] bg-[#EBF0FF] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 text-[#0044FC]" />
          </div>
          <p className="text-xs font-bold">{showBookingSuccessToast}</p>
        </div>
      )}

      {/* Approval / Status Banner */}
      {activeCenter.status !== 'approved' && (
        <div
          className={`px-4 sm:px-6 py-3 border-b text-xs flex flex-wrap items-center justify-between gap-2.5 ${
            activeCenter.status === 'pending'
              ? 'bg-[#FFF4DC] border-[#F5DFA8] text-[#7A4D00]'
              : 'bg-[#FDECEA] border-[#F5C2C0] text-[#B42318]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {activeCenter.status === 'pending'
                ? isRtl
                  ? 'حساب المركز قيد المراجعة الإدارية حالياً. ستقوم إدارة دريفو بتعيين المدربين المعتمدين لمركزك فور المراجعة، وبعدها يمكنك ضبط ساعات العمل والمواعيد.'
                  : 'Center account is pending Admin approval. Drevo Admin will vet and assign instructors to your center roster; once assigned, you can manage their hours and confirmed slots.'
                : `${isRtl ? 'تنبيه حالة المركز:' : 'Center Status Notice:'} ${activeCenter.adminNotes || (isRtl ? ({ approved: 'معتمد', pending: 'قيد المراجعة', suspended: 'موقوف', docs_requested: 'مطلوب مستندات', rejected: 'مرفوض' }[activeCenter.status] || activeCenter.status) : activeCenter.status)}`}
            </span>
          </div>
          <span className="font-mono font-bold uppercase shrink-0">
            {isRtl
              ? ({
                  approved: 'معتمد',
                  pending: 'قيد المراجعة',
                  suspended: 'موقوف',
                  docs_requested: 'مطلوب مستندات',
                  rejected: 'مرفوض',
                }[activeCenter.status] || activeCenter.status)
              : activeCenter.status}
          </span>
        </div>
      )}

      {/* Main Layout */}
      <div className="flex-1 flex flex-col md:flex-row min-w-0">
        {/* Sidebar Navigation */}
        <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-e border-[#E4E7EF] p-3 sm:p-4 flex md:flex-col gap-2 overflow-x-auto no-scrollbar shrink-0">
          {[
            {
              id: 'overview' as CenterTab,
              icon: BarChart3,
              en: 'Overview & Stats',
              ar: 'نظرة عامة والإحصائيات',
              badge: unreadNotificationsCount,
            },
            {
              id: 'requests' as CenterTab,
              icon: Inbox,
              en: 'Drevo Requests',
              ar: 'طلبات دريفو الواردة',
              badge: pendingReqs.length + acceptedOrProposedReqs.length + nextSlotRequests.length,
            },
            {
              id: 'drivers' as CenterTab,
              icon: Users,
              en: 'Center Instructors',
              ar: 'فريق مدربي المركز',
              badge: drivers.length,
            },
            {
              id: 'packages' as CenterTab,
              icon: Package,
              en: 'Training Packages',
              ar: 'باقات التدريب',
              badge: centerPackages.filter((p) => p.active).length,
            },
            {
              id: 'bookings' as CenterTab,
              icon: Calendar,
              en: 'Assigned Bookings',
              ar: 'سجل الحجوزات والحصص',
              badge: bookings.length,
            },
            {
              id: 'team' as CenterTab,
              icon: KeyRound,
              en: 'Team & Users',
              ar: 'المستخدمون والصلاحيات',
              badge: centerUsers.length,
            },
            {
              id: 'profile' as CenterTab,
              icon: Settings,
              en: 'Business & Agreement',
              ar: 'بيانات المركز والاتفاقية',
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] px-3.5 py-2.5 rounded-[14px] border text-xs font-bold flex items-center justify-between gap-2 shrink-0 cursor-pointer yd-press transition-all leading-snug break-words ${
                  active
                    ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                    : 'border-transparent text-[#3D4466] hover:bg-[#F0F2F7] hover:text-[#0A1230]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? tab.ar : tab.en}</span>
                </span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                      active ? 'bg-white text-[#0044FC]' : 'bg-[#F0F2F7] text-[#0A1230]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="hidden md:block mt-auto pt-4 border-t border-[#E4E7EF] space-y-2">
            <div className="p-3.5 rounded-[20px] bg-[#F6F7FA] border border-[#E4E7EF] text-xs space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-[#5F6582] block">
                {isRtl ? 'تسعير المركز والمنصة' : 'Center & Platform Pricing'}
              </span>
              <div className="flex items-center justify-between">
                <span className="text-[#3D4466]">{isRtl ? 'سعر المركز:' : 'Center Base:'}</span>
                <span className="font-mono tabular-nums font-extrabold text-[#0A1230]">
                  {(activeCenter.basePriceEgp ?? 3000).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#3D4466]">{isRtl ? 'نسبة الإدارة:' : 'Admin Markup:'}</span>
                <span className="font-mono tabular-nums font-extrabold text-[#0044FC]">
                  +{Math.round((activeCenter.commissionRate ?? 0.15) * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[#E4E7EF]">
                <span className="text-[#0A1230] font-semibold">{isRtl ? 'سعر العميل (10س):' : 'Customer (10h):'}</span>
                <span className="font-mono tabular-nums font-black text-[#0B8A4E]">
                  {(
                    activeCenter.customerPriceEgp ??
                    calculateCustomerPrice(activeCenter.basePriceEgp ?? 3000, activeCenter.commissionRate ?? 0.15)
                  ).toLocaleString()}{' '}
                  {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>
              {activeCenter.packagePricing && Object.keys(activeCenter.packagePricing).length > 0 && (
                <div className="pt-1.5 border-t border-[#E4E7EF] space-y-1">
                  <span className="text-[10px] font-bold text-[#5F6582] block">
                    {isRtl ? 'أسعار الباقات:' : 'Package Tiers:'}
                  </span>
                  {Object.values(activeCenter.packagePricing)
                    .sort((a, b) => a.hours - b.hours)
                    .map((t) => (
                      <div key={t.packageId} className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className="text-[#3D4466]">
                          {isRtl ? `${t.hours} س` : `${t.hours}h`}
                        </span>
                        <span className="font-mono font-bold text-[#0A1230]">
                          {t.basePriceEgp.toLocaleString()} → {t.customerPriceEgp.toLocaleString()}{' '}
                          {isRtl ? 'ج.م' : 'EGP'}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 p-3 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto">
          {/* TAB 1: OVERVIEW & STATS */}
          {activeTab === 'overview' && (
            <div className="space-y-5 yd-rise">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase block">
                    {isRtl ? 'طلبات واردة' : 'Incoming Requests'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-black text-[#0A1230] mt-1 block">
                    {requests.length}
                  </span>
                  <span className="text-[11px] text-[#7A4D00] font-semibold">
                    {pendingReqs.length} {isRtl ? 'بانتظار الرد' : 'pending review'}
                  </span>
                </div>

                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase block">
                    {isRtl ? 'مدربو المركز النشطون' : 'Active Instructors'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-black text-[#0044FC] mt-1 block">
                    {activeDrivers.length} <span className="text-sm text-[#5F6582]">/ {drivers.length}</span>
                  </span>
                  <span className="text-[11px] text-[#5F6582]">
                    {isRtl ? 'مرتبطون بهذه المنظمة' : 'Tenant-scoped fleet'}
                  </span>
                </div>

                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase block">
                    {isRtl ? 'الحجوزات المؤكدة والمكتملة' : 'Confirmed & Completed'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-black text-[#0B8A4E] mt-1 block">
                    {confirmedReqs.length + completedReqs.length}
                  </span>
                  <span className="text-[11px] text-[#5F6582] tabular-nums">
                    {isRtl ? `نسبة القبول ${acceptanceRate}%` : `${acceptanceRate}% acceptance rate`}
                  </span>
                </div>

                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase block">
                    {isRtl ? 'صافي مستحقات المركز' : 'Net Center Revenue'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-black text-[#0A1230] mt-1 block">
                    {netRevenue.toLocaleString()}{' '}
                    <span className="text-xs font-sans text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
                  </span>
                  <span className="text-[11px] text-[#5F6582] tabular-nums">
                    {isRtl ? `إجمالي ${grossRevenue.toLocaleString()} ج.م` : `Gross ${grossRevenue.toLocaleString()} EGP`}
                  </span>
                </div>
              </div>

              {/* Action Needed & Notifications */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 space-y-3 yd-card-subtle">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#0044FC]" />
                      <span>{isRtl ? 'إشعارات الشريك والتنبيهات' : 'Center Notifications Feed'}</span>
                    </h3>
                    <span className="font-mono tabular-nums text-xs text-[#5F6582]">
                      {unreadNotificationsCount} {isRtl ? 'جديد' : 'unread'}
                    </span>
                  </div>

                  {notifications.length === 0 ? (
                    <EmptyState
                      icon={<Bell className="w-5 h-5" />}
                      title={isRtl ? 'لا توجد إشعارات حالياً' : 'No notifications yet'}
                    />
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={async () => {
                            if (!n.isRead) {
                              await ApiService.markNotificationRead(n.id);
                              loadCenterTenantData(activeCenter.id);
                            }
                          }}
                          className={`p-3.5 rounded-[14px] border text-xs cursor-pointer transition-colors ${
                            n.isRead
                              ? 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466]'
                              : 'bg-[#EBF0FF] border-[#D6E0FF] text-[#0A1230]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">{isRtl ? n.titleAr : n.titleEn}</span>
                            <span className="text-[10px] font-mono tabular-nums text-[#5F6582]">{formatWhen(n.createdAt, isRtl)}</span>
                          </div>
                          <p className="text-[11px] mt-0.5">{isRtl ? n.messageAr : n.messageEn}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Performance Summary */}
                <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 space-y-3 yd-card-subtle">
                  <h3 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#0B8A4E]" />
                    <span>{isRtl ? 'ملخص أداء المركز والامتثال' : 'Performance & Booking Breakdown'}</span>
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF]">
                      <span className="text-[#3D4466]">{isRtl ? 'طلبات بانتظار المراجعة' : 'Pending Review'}</span>
                      <span className="font-mono tabular-nums font-bold text-[#7A4D00]">{pendingReqs.length}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF]">
                      <span className="text-[#3D4466]">{isRtl ? 'بانتظار اختيار المدرب / العميل' : 'In Driver Selection / Proposed'}</span>
                      <span className="font-mono tabular-nums font-bold text-[#0044FC]">{acceptedOrProposedReqs.length}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF]">
                      <span className="text-[#3D4466]">{isRtl ? 'حصص مؤكدة قادمة' : 'Confirmed Upcoming'}</span>
                      <span className="font-mono tabular-nums font-bold text-[#0044FC]">{confirmedReqs.length}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF]">
                      <span className="text-[#3D4466]">{isRtl ? 'حصص مكتملة بنجاح' : 'Completed Lessons'}</span>
                      <span className="font-mono tabular-nums font-bold text-[#0B8A4E]">{completedReqs.length}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF]">
                      <span className="text-[#3D4466]">{isRtl ? 'مرفوضة أو ملغاة' : 'Rejected / Cancelled'}</span>
                      <span className="font-mono tabular-nums font-bold text-[#B42318]">{cancelledOrRejectedReqs.length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INCOMING DREVO REQUESTS & DRIVER PROPOSAL */}
          {activeTab === 'requests' && (
            <div className="space-y-4 yd-rise">
              <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 yd-card-subtle">
                <div>
                  <h2 className="text-base font-extrabold text-[#0A1230] flex items-center gap-2">
                    <Inbox className="w-5 h-5 text-[#0044FC]" />
                    <span>{isRtl ? 'طلبات التدريب الواردة من دريفو' : 'Incoming Drevo Booking Requests'}</span>
                  </h2>
                  <p className="text-xs text-[#5F6582] mt-0.5">
                    {isRtl
                      ? 'اقبل الطلب ثم رشح مدربين متاحين بمواعيد مؤكدة ليختار المتدرب الأنسب له.'
                      : 'Accept requests, verify driver availability, and propose confirmed instructors & time slots.'}
                  </p>
                </div>

                <select
                  value={requestStatusFilter}
                  onChange={(e) => setRequestStatusFilter(e.target.value)}
                  className="min-h-[40px] px-3.5 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-xs font-bold text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                >
                  <option value="all">{isRtl ? 'كل الحالات' : 'All Statuses'}</option>
                  <option value="pending">{isRtl ? 'قيد الانتظار' : 'Pending'}</option>
                  <option value="awaiting_driver_selection">{isRtl ? 'بانتظار ترشيح مدرب' : 'Awaiting Driver Proposal'}</option>
                  <option value="driver_proposed">{isRtl ? 'تم ترشيح مدربين' : 'Driver Proposed'}</option>
                  <option value="confirmed">{isRtl ? 'مؤكد' : 'Confirmed'}</option>
                  <option value="completed">{isRtl ? 'مكتمل' : 'Completed'}</option>
                  <option value="rejected">{isRtl ? 'مرفوض' : 'Rejected'}</option>
                </select>
              </div>

              {/* Pending Next-Lesson Requests (Lesson #2, #3, #4...) */}
              {nextSlotRequests.length > 0 && (
                <div
                  data-testid="center-next-slot-requests-card"
                  className="bg-[#FFF4DC] border border-[#F5DFA8] rounded-[20px] p-4 space-y-3 yd-card-subtle"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#7A4D00] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#C27803]" />
                      <span>
                        {isRtl
                          ? `طلبات تأكيد مواعيد الحصص التالية (${nextSlotRequests.length})`
                          : `Pending Next-Lesson Slot Requests (${nextSlotRequests.length})`}
                      </span>
                    </h3>
                    <span className="text-[11px] font-bold text-[#7A4D00]">
                      {isRtl ? 'يتطلب تأكيد توفر المدرب' : 'Confirm Driver Availability'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {nextSlotRequests.map((item) => {
                      const key = `${item.packagePassId}-${item.sessionNumber}`;
                      const isBusy = respondingNextSlotKey === key;
                      return (
                        <div
                          key={item.sessionId || key}
                          data-testid={`center-next-slot-item-${item.sessionNumber}`}
                          className="p-3.5 rounded-[14px] bg-white border border-[#F5DFA8] flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-[#0A1230]">
                                {isRtl ? `الحصة #${item.sessionNumber}` : `Lesson #${item.sessionNumber}`} · {item.studentName}
                              </span>
                              <span className="text-[#0044FC] font-semibold">
                                {isRtl ? 'المدرب:' : 'Coach:'} {item.instructorName}
                              </span>
                            </div>
                            <p dir="ltr" className="font-mono tabular-nums text-[11px] font-bold text-[#0044FC]">
                              {item.date} · {item.timeSlot}
                            </p>
                            <p className="text-[11px] text-[#5F6582]">
                              {isRtl ? item.pickupLocationAr || item.pickupLocation : item.pickupLocation}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid={`center-confirm-next-slot-${item.sessionNumber}`}
                              onClick={() => handleRespondNextSlot(item, 'confirm')}
                              className="min-h-[42px] px-3.5 py-2 rounded-[14px] bg-[#0B8A4E] hover:bg-[#08703E] disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 yd-press cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'تأكيد التوفر ✓' : 'Confirm Available ✓'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid={`center-decline-next-slot-${item.sessionNumber}`}
                              onClick={() => handleRespondNextSlot(item, 'decline')}
                              className="min-h-[42px] px-3.5 py-2 rounded-[14px] bg-[#FDECEA] hover:bg-[#FADBD8] disabled:opacity-50 text-[#B42318] border border-[#F5C2C0] font-bold text-xs flex items-center gap-1.5 yd-press cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'مشغول / رفض' : 'Busy / Decline'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {loading && requests.length === 0 ? (
                <SkeletonList rows={3} />
              ) : filteredRequests.length === 0 ? (
                <EmptyState
                  icon={<Inbox className="w-7 h-7" />}
                  title={isRtl ? 'لا توجد طلبات مطابقة حالياً' : 'No Center Booking Requests Found'}
                  description={
                    isRtl
                      ? 'عند إرسال متدرب طلب تدريب للمركز من تطبيق الطالب سيظهر هنا فوراً.'
                      : 'When a Drevo customer requests training with your center, it appears here immediately.'
                  }
                />
              ) : (
                <div className="space-y-3">
                  {filteredRequests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 sm:p-5 yd-card-subtle space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#5F6582]">#{req.id}</span>
                            <h3 className="font-extrabold text-sm text-[#0A1230]">{req.studentName}</h3>
                            {statusBadge(req.status)}
                            {req.broadcastTotalTargets && req.broadcastTotalTargets > 1 && req.status === 'pending' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF]">
                                {isRtl ? 'طلب فوري — أول من يقبل يفوز' : 'Broadcast — First Accept Wins'}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#3D4466]">
                            <span className="font-semibold text-[#0044FC]">
                              {isRtl ? req.packageTitleAr : req.packageTitle}
                            </span>{' '}
                            ·{' '}
                            {isRtl
                              ? ({
                                  automatic: 'أوتوماتيك',
                                  manual: 'مانيوال',
                                  'Moroor Test Prep': 'تجهيز لاختبار المرور',
                                  'Highway Driving': 'قيادة الطرق السريعة',
                                  'Practical Driving': 'تدريب عملي على القيادة',
                                  'Driving Package': 'باقة تدريب قيادة',
                                }[req.serviceType] || req.serviceType)
                              : req.serviceType}{' '}
                            ·{' '}
                            <span className="uppercase font-semibold">
                              {isRtl
                                ? req.transmission === 'automatic'
                                  ? 'أوتوماتيك'
                                  : req.transmission === 'manual'
                                  ? 'مانيوال'
                                  : 'كلاهما'
                                : req.transmission}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#5F6582] flex flex-wrap items-center gap-3">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#B42318]" />
                              {isRtl ? req.locationAreaAr : req.locationArea}
                            </span>
                            <span dir="ltr" className="flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                              {req.preferredDate} ({req.preferredTime})
                            </span>
                            <span dir="ltr" className="font-mono tabular-nums">{req.studentPhone}</span>
                          </p>
                          {req.notes && (
                            <p className="text-[11px] text-[#3D4466] bg-[#F6F7FA] px-2.5 py-1.5 rounded-lg border border-[#E4E7EF] mt-1">
                              {req.notes}
                            </p>
                          )}
                        </div>

                        <div className="text-end shrink-0">
                          <span className="font-mono tabular-nums text-base font-extrabold text-[#0A1230] block">
                            {req.amountEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </span>
                          <span dir="ltr" className="text-[10px] text-[#5F6582] font-mono tabular-nums inline-block">{formatWhen(req.createdAt, isRtl)}</span>
                        </div>
                      </div>

                      {/* WhatsApp Escalation Notice */}
                      {req.whatsappEscalatedAt && (
                        <div className="p-2.5 rounded-xl bg-[#FFF4DC] border border-[#F5DFA8] text-[11px] text-[#7A4D00] flex items-center justify-between gap-2">
                          <span className="font-bold">
                            {isRtl
                              ? `تم إرسال تنبيه واتساب لمسؤول المركز (${req.whatsappTargetPhone || activeCenter.contactPersonPhone}) لعدم الرد ضمن المهلة.`
                              : `WhatsApp escalation sent to ${req.whatsappTargetPhone || activeCenter.contactPersonPhone} due to no-response SLA.`}
                          </span>
                          <span className="font-mono text-[10px] text-[#7A4D00] tabular-nums">{formatWhen(req.whatsappEscalatedAt, isRtl)}</span>
                        </div>
                      )}

                      {/* Proposed or Selected Driver Info */}
                      {req.proposedDrivers && req.proposedDrivers.length > 0 && req.status === 'driver_proposed' && (
                        <div className="p-3 rounded-xl bg-[#EBF0FF]/70 border border-[#D6E0FF] text-xs space-y-1.5">
                          <span className="font-bold text-[#0A1230] block">
                            {isRtl
                              ? `المدربون المرشحون (${req.proposedDrivers.length}) بانتظار اختيار المتدرب:`
                              : `Proposed Instructors (${req.proposedDrivers.length}) awaiting customer selection:`}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {req.proposedDrivers.map((pd) => (
                              <span
                                key={pd.driverId}
                                className="px-2.5 py-1 rounded-lg bg-white border border-[#D6E0FF] text-[#0030B8] font-semibold text-[11px]"
                              >
                                {isRtl ? pd.driverNameAr : pd.driverName} ({pd.confirmedSlots.length}{' '}
                                {isRtl ? 'مواعيد مؤكدة' : 'confirmed slots'})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {req.selectedDriverId && req.selectedSlot && (
                        <div className="p-3 rounded-xl bg-[#E6F6EE] border border-[#A6E2C4] text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-[#0A1230]">
                                {isRtl ? 'المدرب المعين:' : 'Assigned Instructor:'}{' '}
                                {isRtl
                                  ? drivers.find((d) => d.id === req.selectedDriverId)?.nameAr ||
                                    req.proposedDrivers?.find((pd) => pd.driverId === req.selectedDriverId)?.driverNameAr ||
                                    req.selectedDriverName
                                  : req.selectedDriverName}
                              </span>
                              <span dir="ltr" className="text-[#0B8A4E] ms-2 font-mono tabular-nums inline-block">
                                · {req.selectedSlot.date} ({req.selectedSlot.timeSlot})
                              </span>
                            </div>
                            {req.assignedSessionId && (
                              <span className="font-mono text-[11px] font-bold text-[#0B8A4E]">
                                {isRtl ? `حصة #${req.assignedSessionId}` : `Session #${req.assignedSessionId}`}
                              </span>
                            )}
                          </div>

                          {/* Sessions Completion Tracker */}
                          {(() => {
                            const done = req.completedSessions ?? 0;
                            const total = req.totalSessions ?? 5;
                            const pct = Math.min(100, Math.round((done / Math.max(1, total)) * 100));
                            return (
                              <div className="pt-2 border-t border-[#A6E2C4] space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-bold text-[#0A1230]">
                                    {isRtl ? 'تقدم إتمام حصص الباقة:' : 'Package Sessions Progress:'}
                                  </span>
                                  <span className="font-mono tabular-nums font-extrabold text-[#0B8A4E]">
                                    {done} / {total} {isRtl ? 'حصص مكتملة' : 'completed'} ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-[#A6E2C4]/50 overflow-hidden">
                                  <div
                                    className="h-full bg-[#0B8A4E] transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}

                      {/* Reject Inline Box */}
                      {rejectingRequestId === req.id && (
                        <div className="p-3 rounded-xl bg-[#FDECEA] border border-[#F5C2C0] space-y-2">
                          <input
                            type="text"
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder={isRtl ? 'اذكر سبب الرفض (اختياري)...' : 'Specify rejection reason...'}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-[#F5C2C0] text-xs text-[#0A1230] focus:outline-none focus:border-[#B42318]"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRespondRequest(req.id, 'reject', rejectionReason)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#B42318] hover:bg-[#911C13] text-white text-xs font-bold cursor-pointer"
                            >
                              {isRtl ? 'تأكيد الرفض' : 'Confirm Reject'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectingRequestId(null)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-[#E4E7EF] text-[#3D4466] text-xs font-semibold cursor-pointer"
                            >
                              {isRtl ? 'إلغاء' : 'Cancel'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E4E7EF]">
                        {req.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRespondRequest(req.id, 'accept')}
                              className="min-h-[42px] px-4 py-2 rounded-[14px] bg-[#0B8A4E] hover:bg-[#08703E] text-white text-xs font-bold flex items-center gap-1.5 yd-press cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'قبول الطلب وترشيح مدربين' : 'Accept & Propose Instructors'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectingRequestId(req.id)}
                              className="min-h-[42px] px-4 py-2 rounded-[14px] bg-[#FDECEA] hover:bg-[#FADBD8] text-[#B42318] border border-[#F5C2C0] text-xs font-bold flex items-center gap-1.5 yd-press cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'رفض الطلب' : 'Reject Request'}</span>
                            </button>
                          </>
                        )}

                        {['accepted', 'awaiting_driver_selection', 'driver_proposed'].includes(req.status) && (
                          <button
                            type="button"
                            onClick={() => openProposeDriversModal(req)}
                            className="min-h-[42px] px-4 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-bold flex items-center gap-1.5 yd-press cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)]"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>
                              {req.status === 'driver_proposed'
                                ? isRtl
                                  ? 'تعديل المدربين المرشحين والمواعيد'
                                  : 'Update Proposed Drivers & Slots'
                                : isRtl
                                ? 'اختيار وتأكيد المدربين المتاحين'
                                : 'Propose Confirmed Drivers & Slots'}
                            </span>
                          </button>
                        )}

                        {req.status === 'confirmed' && (() => {
                          const done = req.completedSessions ?? 0;
                          const total = req.totalSessions ?? 5;
                          const allDone = done >= total;
                          return (
                            <>
                              {!allDone && (
                                <button
                                  type="button"
                                  data-testid={`center-complete-session-btn-${req.id}`}
                                  onClick={() => handleCompleteRequestSession(req.id)}
                                  className="min-h-[42px] px-4 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-bold flex items-center gap-1.5 yd-press cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)]"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>
                                    {isRtl
                                      ? `تسجيل إتمام حصة (${done + 1}/${total})`
                                      : `Complete Session (${done + 1}/${total})`}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={!allDone}
                                data-testid={`center-mark-completed-btn-${req.id}`}
                                title={
                                  !allDone
                                    ? isRtl
                                      ? `متبقي ${total - done} حصص قبل إمكانية إنهاء الطلب`
                                      : `${total - done} remaining session(s) before completion`
                                    : undefined
                                }
                                onClick={() => handleBookingLifecycleStatus(req.id, 'completed')}
                                className={`min-h-[42px] px-4 py-2 rounded-[14px] text-xs font-bold flex items-center gap-1.5 ${
                                  allDone
                                    ? 'bg-[#0B8A4E] hover:bg-[#08703E] text-white yd-press cursor-pointer'
                                    : 'bg-[#F0F2F7] text-[#5F6582] border border-[#E4E7EF] cursor-not-allowed'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>
                                  {allDone
                                    ? isRtl
                                      ? 'تأكيد اكتمال الطلب ✓'
                                      : 'Mark Request Completed ✓'
                                    : isRtl
                                    ? `إكمال الطلب (${done}/${total})`
                                    : `Mark Completed (${done}/${total})`}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBookingLifecycleStatus(req.id, 'cancelled')}
                                className="min-h-[42px] px-4 py-2 rounded-[14px] bg-[#FDECEA] hover:bg-[#FADBD8] text-[#B42318] border border-[#F5C2C0] text-xs font-bold yd-press cursor-pointer"
                              >
                                {isRtl ? 'إلغاء الحجز' : 'Cancel Booking'}
                              </button>
                            </>
                          );
                        })()}

                        <button
                          type="button"
                          data-testid={`center-chat-student-btn-${req.id}`}
                          onClick={() =>
                            setChatTarget({
                              bookingId: req.assignedSessionId || req.id,
                              studentId: req.studentId || '',
                              studentName: req.studentName,
                              pickupLocation: isRtl
                                ? req.locationAreaAr || req.locationArea
                                : req.locationArea,
                              requestId: req.id,
                            })
                          }
                          className="min-h-[42px] px-3.5 py-2 rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] text-xs font-bold flex items-center gap-1.5 yd-press cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#0044FC]" />
                          <span>{isRtl ? 'محادثة المتدرب' : 'Chat Student'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CENTER INSTRUCTOR ROSTER */}
          {activeTab === 'drivers' && (
            <div className="space-y-4 yd-rise">
              <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 yd-card-subtle">
                <div>
                  <h2 className="text-base font-extrabold text-[#0A1230] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#0044FC]" />
                    <span>{isRtl ? 'فريق مدربي المركز وإدارة المواعيد' : 'Center Instructors & Availability'}</span>
                  </h2>
                  <p className="text-xs text-[#5F6582] mt-0.5">
                    {isRtl
                      ? 'أضف مدربي مركزك وعدّل بياناتهم وساعات عملهم مباشرة من هنا، وتتم مزامنتهم فوراً مع بوابة الإدارة.'
                      : 'Add and manage your center instructors directly here — every instructor syncs live with Drevo Admin.'}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="center-add-driver-btn"
                  onClick={openCenterAddDriverModal}
                  className="min-h-[42px] px-4 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer yd-press shadow-[0_6px_18px_rgba(0,68,252,0.22)] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isRtl ? 'إضافة مدرب جديد' : 'Add Instructor'}</span>
                </button>
              </div>

              {loading && drivers.length === 0 ? (
                <SkeletonList rows={3} />
              ) : drivers.length === 0 ? (
                <EmptyState
                  icon={<Car className="w-7 h-7" />}
                  title={
                    isRtl
                      ? 'لا يوجد مدربون مسجلون في مركزك بعد'
                      : 'No Instructors Added to Your Center Yet'
                  }
                  description={
                    isRtl
                      ? 'ابدأ بإضافة أول مدرب لمركزك الآن ليظهر في بوابة الإدارة وتتاح مواعيده للحجز.'
                      : 'Add your first driving instructor now to sync with Drevo Admin and unlock scheduling.'
                  }
                  actionLabel={isRtl ? 'إضافة أول مدرب' : 'Add First Instructor'}
                  onAction={openCenterAddDriverModal}
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {drivers.map((drv) => {
                    const freeSlots = (drv.availableSlots || []).filter((s) => !s.isBooked && !s.isBlocked);
                    return (
                      <div
                        key={drv.id}
                        className={`bg-white border rounded-[20px] p-4 yd-card-subtle space-y-3 ${
                          drv.status === 'active' ? 'border-[#E4E7EF]' : 'border-[#F5C2C0] bg-[#FDECEA]/30 opacity-85'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <Avatar
                              src={drv.avatar}
                              name={isRtl ? drv.nameAr || drv.name : drv.name}
                              size="md"
                              verified={Boolean(drv.verified)}
                            />
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h3 className="font-extrabold text-sm text-[#0A1230]">
                                  {isRtl ? drv.nameAr : drv.name}
                                </h3>
                                {drv.verified && (
                                  <ShieldCheck className="w-4 h-4 text-[#0B8A4E] shrink-0" />
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    drv.status === 'active'
                                      ? 'bg-[#E6F6EE] text-[#0B8A4E] border border-[#A6E2C4]'
                                      : 'bg-[#FDECEA] text-[#B42318] border border-[#F5C2C0]'
                                  }`}
                                >
                                  {drv.status === 'active' ? (isRtl ? 'نشط' : 'Active') : isRtl ? 'موقوف من الإدارة' : 'Suspended'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#3D4466] mt-0.5">
                                {drv.vehicleModel} ({drv.vehicleYear}) ·{' '}
                                <span className="uppercase font-semibold">
                                  {isRtl
                                    ? drv.transmission === 'automatic'
                                      ? 'أوتوماتيك'
                                      : drv.transmission === 'manual'
                                      ? 'مانيوال'
                                      : 'كلاهما'
                                    : drv.transmission}
                                </span>
                              </p>
                              <p className="text-[11px] text-[#5F6582] mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span dir="ltr" className="font-mono tabular-nums">{drv.phone}</span>
                                <span>· {drv.experienceYears || 4} {isRtl ? 'سنوات خبرة' : 'yrs exp'} · {isRtl ? drv.locationAreaAr : drv.locationArea}</span>
                              </p>
                            </div>
                          </div>

                          <div className="text-end shrink-0">
                            <div className="flex items-center gap-1 font-bold text-xs text-[#7A4D00] justify-end tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#FFB547]" />
                              <span>{drv.rating ? drv.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                            </div>
                            <span className="font-mono tabular-nums text-xs font-bold text-[#0A1230] block mt-0.5">
                              {drv.hourlyRateEgp} {isRtl ? 'ج.م/س' : 'EGP/h'}
                            </span>
                            <span className="text-[10px] text-[#5F6582] font-mono tabular-nums">
                              {drv.completedLessons} {isRtl ? 'حصة' : 'lessons'}
                            </span>
                          </div>
                        </div>

                        {drv.qualifications && drv.qualifications.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {drv.qualifications.map((q, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-[8px] bg-[#F0F2F7] border border-[#E4E7EF] text-[#3D4466] text-[10px] font-semibold"
                              >
                                {q}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] text-[11px] space-y-1.5">
                          <div className="flex items-center justify-between flex-wrap gap-1.5">
                            <span className="text-[#3D4466] font-medium">
                              {isRtl ? 'المواعيد المتاحة المؤكدة:' : 'Confirmed Free Slots:'}{' '}
                              <strong className="font-mono tabular-nums text-[#0044FC]">{freeSlots.length}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] text-[10px] font-bold">
                              <Clock className="w-3 h-3" />
                              <span>
                                {formatSessionDurationLabel(
                                  resolveSessionDurationMinutes(drv, activeCenter),
                                  isRtl,
                                  true
                                )}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[#5F6582]">
                              {(drv as any).totalBookingsCount || 0} {isRtl ? 'حجوزات مسجلة' : 'bookings'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] font-bold text-[#5F6582] me-1">
                              {isRtl ? 'مواعيد العمل:' : 'Working Shifts:'}
                            </span>
                            {(() => {
                              const drvShifts = getDriverAvailableShiftsForDay(drv);
                              if (drvShifts.length === 0) {
                                return (
                                  <span className="text-[10px] font-semibold text-[#7A4D00]">
                                    {isRtl ? 'غير محدد (اضغط لإضافة المواعيد)' : 'Not set (click Hours & Shifts)'}
                                  </span>
                                );
                              }
                              return drvShifts.map((sid) => (
                                <span
                                  key={sid}
                                  className="px-2 py-0.5 rounded-[8px] bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] text-[10px] font-bold"
                                >
                                  {isRtl ? `${SHIFT_MAP[sid].shortLabelAr} (${SHIFT_MAP[sid].rangeAr})` : `${SHIFT_MAP[sid].shortLabelEn} (${SHIFT_MAP[sid].rangeEn})`}
                                </span>
                              ));
                            })()}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#E4E7EF]">
                          <button
                            type="button"
                            onClick={() => openCenterEditDriverModal(drv)}
                            className="min-h-[42px] py-2 px-3.5 rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] border border-[#E4E7EF] text-xs font-bold flex items-center justify-center gap-1.5 yd-press cursor-pointer transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'تعديل البيانات' : 'Edit Profile'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDriverScheduleModal(drv)}
                            className="flex-1 min-h-[42px] py-2 px-3 rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] text-xs font-bold flex items-center justify-center gap-1.5 yd-press cursor-pointer transition-colors"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'تحديد مواعيد العمل والشيفتات' : 'Working Hours & Shifts'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPackagesModalDriver(drv)}
                            className="min-h-[42px] py-2 px-3 rounded-[14px] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0] text-xs font-bold flex items-center justify-center gap-1.5 yd-press cursor-pointer transition-colors"
                          >
                            <Package className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'الباقات' : 'Packages'}</span>
                          </button>
                          {confirmDeleteDriverId === drv.id ? (
                            <div className="flex items-center gap-1.5 w-full sm:w-auto">
                              <button
                                type="button"
                                disabled={deletingDriverId === drv.id}
                                onClick={() => handleDeleteDriver(drv)}
                                className="flex-1 sm:flex-none min-h-[42px] py-2 px-3.5 rounded-[14px] bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>
                                  {deletingDriverId === drv.id
                                    ? isRtl
                                      ? 'جاري الحذف...'
                                      : 'Removing...'
                                    : isRtl
                                    ? 'تأكيد الحذف'
                                    : 'Confirm Remove'}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={deletingDriverId === drv.id}
                                onClick={() => setConfirmDeleteDriverId(null)}
                                className="min-h-[42px] py-2 px-3 rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] border border-[#E4E7EF] text-xs font-bold cursor-pointer transition-colors"
                              >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDriverId(drv.id)}
                              title={isRtl ? 'حذف المدرب' : 'Remove Instructor'}
                              className="min-h-[42px] py-2 px-3 rounded-[14px] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] text-xs font-bold flex items-center justify-center gap-1.5 yd-press cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'حذف' : 'Remove'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3.5: CENTER PACKAGES */}
          {activeTab === 'packages' && (
            <CenterPackagesTab
              centerId={activeCenter.id}
              packages={centerPackages}
              driversCount={drivers.length}
              isRtl={isRtl}
              onPackagesChanged={async () => {
                await Promise.all([
                  loadCenterTenantData(activeCenter.id),
                  refreshCenterEcosystem(),
                ]);
              }}
              onToast={(msg) => setShowBookingSuccessToast(msg)}
            />
          )}

          {/* TAB 4: CENTER ASSIGNED BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-4 yd-rise">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#0A1230]">
                    {isRtl ? 'سجل حجوزات المركز والحصص المعينة' : 'Center Assigned Bookings & History'}
                  </h2>
                  <p className="text-xs text-[#5F6582]">
                    {isRtl
                      ? 'كل حجز مرتبط بوضوح بمقدم الخدمة (مركز تدريب) والمدرب المختار.'
                      : 'Complete audit log of sessions assigned to your instructors under Training Center provider model.'}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-bold text-[#3D4466]">
                  {bookings.length} {isRtl ? 'سجل' : 'records'}
                </span>
              </div>

              {bookings.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="w-7 h-7" />}
                  title={isRtl ? 'لا توجد حجوزات مؤكدة بعد' : 'No confirmed center bookings yet'}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-[#F6F7FA] border-b border-[#E4E7EF] text-[#5F6582] text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3">{isRtl ? 'المعرف' : 'Session'}</th>
                        <th className="py-2.5 px-3">{isRtl ? 'المتدرب' : 'Student'}</th>
                        <th className="py-2.5 px-3">{isRtl ? 'المدرب المعين' : 'Assigned Driver'}</th>
                        <th className="py-2.5 px-3">{isRtl ? 'الموعد والموقع المباشر' : 'Schedule & Live GPS'}</th>
                        <th className="py-2.5 px-3">{isRtl ? 'الحالة' : 'Status'}</th>
                        <th className="py-2.5 px-3 text-end">{isRtl ? 'القيمة' : 'Amount'}</th>
                        <th className="py-2.5 px-3 text-end">{isRtl ? 'التواصل' : 'Chat'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E7EF]">
                      {bookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#F6F7FA]">
                          <td dir="ltr" className="py-3 px-3 font-mono font-bold text-[#0A1230]">{b.id}</td>
                          <td className="py-3 px-3 font-semibold text-[#0A1230]">{b.studentName}</td>
                          <td className="py-3 px-3 text-[#3D4466]">
                            {isRtl
                              ? drivers.find((d) => d.id === b.instructorId)?.nameAr || b.instructorName
                              : b.instructorName}
                          </td>
                          <td className="py-3 px-3 text-[#3D4466]">
                            <span dir="ltr" className="font-mono tabular-nums block">
                              {b.date} · {b.timeSlot}
                            </span>
                            {b.studentLat != null && b.studentLng != null && (
                              <a
                                href={`https://www.openstreetmap.org/?mlat=${b.studentLat}&mlon=${b.studentLng}#map=16/${b.studentLat}/${b.studentLng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B8A4E] hover:underline mt-0.5 tabular-nums"
                              >
                                <MapPin className="w-3 h-3 text-[#0B8A4E]" />
                                <span dir="ltr" className="font-mono">
                                  {Number(b.studentLat).toFixed(4)}, {Number(b.studentLng).toFixed(4)} ↗
                                </span>
                              </a>
                            )}
                          </td>
                          <td className="py-3 px-3">{statusBadge(b.status)}</td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums font-bold text-[#0A1230]">
                            {Number(b.earningsEgp || 0).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </td>
                          <td className="py-3 px-3 text-end">
                            <button
                              type="button"
                              onClick={() =>
                                setChatTarget({
                                  bookingId: b.id,
                                  studentId: b.studentId || '',
                                  studentName: b.studentName || (isRtl ? 'المتدرب' : 'Student'),
                                  pickupLocation: isRtl
                                    ? b.pickupLocationAr || b.pickupLocation || 'New Cairo'
                                    : b.pickupLocation || 'New Cairo',
                                })
                              }
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>{isRtl ? 'محادثة' : 'Chat'}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: BUSINESS PROFILE & PARTNER AGREEMENT */}
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 yd-rise">
              <div className="lg:col-span-2 bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-4">
                <h2 className="text-base font-extrabold text-[#0A1230] flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#0044FC]" />
                  <span>{isRtl ? 'تحديث بيانات المركز والتواصل' : 'Manage Center Business Information'}</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-[#3D4466] mb-1.5">
                      {isRtl ? 'الاسم بالإنجليزية' : 'Center Name (EN)'}
                    </label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#3D4466] mb-1.5">
                      {isRtl ? 'الاسم بالعربية' : 'Center Name (AR)'}
                    </label>
                    <input
                      type="text"
                      value={profileForm.nameAr}
                      onChange={(e) => setProfileForm((p) => ({ ...p, nameAr: e.target.value }))}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#3D4466] mb-1.5">
                      {isRtl ? 'الشخص المسؤول' : 'Contact Person'}
                    </label>
                    <input
                      type="text"
                      value={profileForm.contactPersonName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, contactPersonName: e.target.value }))}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#3D4466] mb-1.5">
                      {isRtl ? 'هاتف المسؤول' : 'Contact Phone'}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={profileForm.contactPersonPhone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, contactPersonPhone: e.target.value }))}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#3D4466] mb-1.5">
                      {isRtl ? 'البريد الرسمي' : 'Business Email'}
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>
                  <div>
                    <UrlInputField
                      label={isRtl ? 'رابط الشعار' : 'Logo URL'}
                      value={profileForm.logoUrl}
                      onChange={(val) => setProfileForm((p) => ({ ...p, logoUrl: val }))}
                      placeholder="https://example.com/center-logo.png"
                      previewKind="image"
                      isRtl={isRtl}
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block font-bold text-[#3D4466] mb-1.5">
                    {isRtl ? 'المنطقة / النطاق الرئيسي' : 'Primary Region / District'}
                  </label>
                  <select
                    value={profileForm.locationArea}
                    onChange={(e) => {
                      const reg = resolveAreaBilingualLabels(e.target.value);
                      setProfileForm((p) => ({ ...p, locationArea: reg.en, locationAreaAr: reg.ar }));
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] cursor-pointer focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                  >
                    {CANONICAL_EGYPT_REGIONS.map((reg) => (
                      <option key={reg.key} value={reg.en}>
                        {isRtl ? reg.ar : reg.en}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Configurable Default Lesson Duration */}
                <div className="p-4 rounded-[16px] bg-[#F6F7FA] border border-[#D6E0FF] space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-extrabold text-[#0A1230]">
                      <Clock className="w-4 h-4 text-[#0044FC]" />
                      <span>{isRtl ? 'مدة الحصة التدريبية الافتراضية للمركز' : 'Center Default Lesson Duration'}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] font-mono font-bold text-[11px]">
                      {formatSessionDurationLabel(profileForm.sessionDurationMinutes, isRtl)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5F6582] leading-relaxed">
                    {isRtl
                      ? 'يتم تقسيم الباقات والمواعيد المتاحة بناءً على هذه المدة (مثلاً: باقة 10 ساعات = 10 حصص إذا كانت الحصة ساعة، أو 20 حصة إذا كانت نصف ساعة).'
                      : 'Student package lesson counts and schedule slots automatically calculate from this duration (e.g., 10h = 10 lessons at 60m, or 20 lessons at 30m).'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {SESSION_DURATION_PRESETS.map((preset) => {
                      const active = profileForm.sessionDurationMinutes === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          data-testid={`center-profile-duration-${preset}`}
                          onClick={() => setProfileForm((p) => ({ ...p, sessionDurationMinutes: preset }))}
                          className={`min-h-[38px] px-3 py-1.5 rounded-[12px] border text-xs font-bold transition-all cursor-pointer yd-press ${
                            active
                              ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] shadow-xs'
                              : 'bg-white border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                          }`}
                        >
                          {formatSessionDurationLabel(preset, isRtl, true)}
                        </button>
                      );
                    })}
                    <div className="flex items-center gap-1.5 ms-auto">
                      <span className="text-[11px] font-semibold text-[#5F6582]">
                        {isRtl ? 'مخصص (دقيقة):' : 'Custom (min):'}
                      </span>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        step={5}
                        value={profileForm.sessionDurationMinutes}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            sessionDurationMinutes: normalizeSessionDurationMinutes(Number(e.target.value), 120),
                          }))
                        }
                        className="w-20 min-h-[38px] px-2.5 py-1 rounded-[12px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs text-center focus:outline-none focus:border-[#0044FC]"
                      />
                    </div>
                  </div>
                </div>

                <LocationPointsEditor
                  title={isRtl ? 'موقع المركز على خرائط جوجل ونقاط تجمع الطلاب' : 'Center Google Maps Pin & Student Pickup Points'}
                  entityName={profileForm.nameAr && isRtl ? profileForm.nameAr : profileForm.name || 'Training Center'}
                  locationArea={profileForm.locationArea}
                  address={profileForm.address}
                  addressAr={profileForm.addressAr}
                  coordinates={profileForm.coordinates}
                  points={profileForm.points}
                  onChangeAddress={(address, addressAr) =>
                    setProfileForm((p) => ({
                      ...p,
                      address,
                      addressAr: addressAr !== undefined ? addressAr : p.addressAr,
                    }))
                  }
                  onChangeCoordinates={(coordinates) =>
                    setProfileForm((p) => ({ ...p, coordinates }))
                  }
                  onChangePoints={(points) => setProfileForm((p) => ({ ...p, points }))}
                  isRtl={isRtl}
                  showArabicAddress
                />

                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={handleSaveBusinessProfile}
                  className="min-h-[48px] px-6 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs cursor-pointer transition-colors yd-press shadow-[0_6px_18px_rgba(0,68,252,0.22)]"
                >
                  {savingProfile ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : isRtl ? 'حفظ التعديلات' : 'Save Business Profile'}
                </button>
              </div>

              <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-3 text-xs">
                <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#0B8A4E]" />
                  <span>{isRtl ? 'اتفاقية الشراكة والعمولة' : 'Partner Agreement & Org Info'}</span>
                </h3>
                <div className="p-3.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#5F6582]">{isRtl ? 'معرف المنظمة:' : 'Org ID:'}</span>
                    <strong className="font-mono text-[#0A1230]">{activeCenter.orgCode}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5F6582]">{isRtl ? 'سعر المركز الأساسي:' : 'Center Base Price:'}</span>
                    <strong className="font-mono tabular-nums text-[#0A1230]">
                      {(activeCenter.basePriceEgp ?? 3000).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5F6582]">{isRtl ? 'نسبة دريفو:' : 'Admin Markup:'}</span>
                    <strong className="font-mono tabular-nums text-[#0044FC]">
                      +{Math.round((activeCenter.commissionRate ?? 0.15) * 100)}%
                    </strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E4E7EF]">
                    <span className="text-[#3D4466] font-bold">{isRtl ? 'السعر المعروض للعميل (10س):' : 'Customer Price (10h):'}</span>
                    <strong className="font-mono tabular-nums text-[#0B8A4E]">
                      {(
                        activeCenter.customerPriceEgp ??
                        calculateCustomerPrice(activeCenter.basePriceEgp ?? 3000, activeCenter.commissionRate ?? 0.15)
                      ).toLocaleString()}{' '}
                      {isRtl ? 'ج.م' : 'EGP'}
                    </strong>
                  </div>
                  {activeCenter.packagePricing && Object.keys(activeCenter.packagePricing).length > 0 && (
                    <div className="pt-2 border-t border-[#E4E7EF] space-y-1">
                      <span className="font-bold text-[#3D4466] block">
                        {isRtl ? 'أسعار الباقات المعتمدة:' : 'Configured Package Tiers:'}
                      </span>
                      {Object.values(activeCenter.packagePricing)
                        .sort((a, b) => a.hours - b.hours)
                        .map((t) => (
                          <div key={t.packageId} className="flex justify-between text-[11px] tabular-nums">
                            <span className="text-[#5F6582]">{isRtl ? t.titleAr || `${t.hours} ساعة` : t.title || `${t.hours} Hours`}</span>
                            <strong className="font-mono text-[#0A1230]">
                              {t.basePriceEgp.toLocaleString()} → {t.customerPriceEgp.toLocaleString()}{' '}
                              {isRtl ? 'ج.م' : 'EGP'}
                            </strong>
                          </div>
                        ))}
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#5F6582]">{isRtl ? 'المدربون المعلنون:' : 'Declared Fleet:'}</span>
                    <strong className="font-mono tabular-nums text-[#0A1230]">{activeCenter.declaredInstructorsCount}</strong>
                  </div>
                </div>
                <p className="text-[11px] text-[#3D4466] leading-relaxed bg-[#EBF0FF] p-3 rounded-xl border border-[#D6E0FF]">
                  {activeCenter.agreementTerms ||
                    (isRtl
                      ? 'اتفاقية شراكة دريفو القياسية · تُدار وتُراجع بواسطة عمليات دريفو.'
                      : 'Standard Drevo Partner Agreement · Managed & audited by Drevo Operations.')}
                </p>
              </div>
            </div>
          )}

          {/* TAB 6: TEAM & SUB-USERS HIERARCHY */}
          {activeTab === 'team' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 yd-rise">
              <div className="lg:col-span-7 bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0A1230] flex items-center gap-2">
                      <KeyRound className="w-5 h-5 text-[#0044FC]" />
                      <span>{isRtl ? 'حسابات فريق عمل المركز' : 'Center Portal Users & Roles'}</span>
                    </h2>
                    <p className="text-xs text-[#5F6582] mt-0.5">
                      {isRtl
                        ? 'يدير مدير المركز حسابات الموظفين والمستخدمين التابعين لنفس المركز.'
                        : 'Center Admin manages staff sub-user logins scoped strictly to this training center.'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] font-mono text-xs font-bold">
                    {centerUsers.length} {isRtl ? 'حسابات' : 'users'}
                  </span>
                </div>

                {centerUsers.length === 0 ? (
                  <EmptyState
                    icon={<Users className="w-7 h-7" />}
                    title={isRtl ? 'لا يوجد مستخدمون مسجلون' : 'No Users Found'}
                  />
                ) : (
                  <div className="space-y-2.5">
                    {centerUsers.map((usr) => {
                      const isSelf = usr.id === currentUser?.id;
                      return (
                        <div
                          key={usr.id}
                          className="p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-[#0A1230]">{usr.displayName}</span>
                              <span dir="ltr" className="font-mono text-[#0044FC] font-bold">
                                @{usr.username}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  usr.role === 'center_admin'
                                    ? 'bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF]'
                                    : 'bg-white text-[#3D4466] border border-[#E4E7EF]'
                                }`}
                              >
                                {usr.role === 'center_admin'
                                  ? isRtl
                                    ? 'مدير المركز'
                                    : 'Center Admin'
                                  : isRtl
                                  ? 'موظف تشغيل'
                                  : 'Center Staff'}
                              </span>
                              {isSelf && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F6EE] text-[#0B8A4E] border border-[#A6E2C4]">
                                  {isRtl ? 'حسابك الحالي' : 'You'}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#5F6582]">
                              {usr.role === 'center_admin'
                                ? isRtl
                                  ? 'صلاحية كاملة: إدارة المدربين، الطلبات، الحجوزات، والمستخدمين الفرعيين.'
                                  : 'Full access: manage instructors, requests, bookings, and sub-users.'
                                : isRtl
                                ? 'صلاحية تشغيلية: إدارة المدربين، المواعيد، الطلبات، والحجوزات.'
                                : 'Operations access: manage instructors, shifts, requests, and bookings.'}
                            </p>
                          </div>

                          {isCenterAdmin && !isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSubUser(usr)}
                              className="min-h-[36px] px-3 py-1.5 rounded-[12px] bg-[#FDECEA] hover:bg-[#FAD4D0] text-[#B42318] border border-[#F5C2C0] font-bold text-xs inline-flex items-center gap-1 cursor-pointer yd-press"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'حذف' : 'Remove'}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-4">
                <h3 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#0044FC]" />
                  <span>{isRtl ? 'إضافة مستخدم فرعي للمركز' : 'Add Center Sub-User'}</span>
                </h3>

                {!isCenterAdmin ? (
                  <div className="p-4 rounded-[16px] bg-[#FFF4DC] border border-[#F5DFA8] text-xs text-[#7A4D00] space-y-1.5">
                    <p className="font-bold">
                      {isRtl ? 'صلاحية خاصة بمدير المركز فقط' : 'Center Admin Permission Required'}
                    </p>
                    <p className="leading-relaxed">
                      {isRtl
                        ? 'أنت مسجل حالياً بصلاحية موظف تشغيل. يمكن فقط لمدير المركز إنشاء أو حذف حسابات المستخدمين.'
                        : 'You are signed in as Center Staff. Only a Center Admin account can create or remove team logins.'}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleCreateSubUser} className="space-y-3 text-xs">
                    {teamUserError && <ErrorBanner message={teamUserError} />}

                    <div>
                      <label className="block font-bold text-[#3D4466] mb-1">
                        {isRtl ? 'اسم المستخدم للدخول *' : 'Login Username *'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        required
                        data-testid="team-new-username"
                        value={newTeamUser.username}
                        onChange={(e) => setNewTeamUser((u) => ({ ...u, username: e.target.value }))}
                        placeholder="coordinator_1"
                        className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#3D4466] mb-1">
                        {isRtl ? 'الاسم المعروض' : 'Display Name'}
                      </label>
                      <input
                        type="text"
                        value={newTeamUser.displayName}
                        onChange={(e) => setNewTeamUser((u) => ({ ...u, displayName: e.target.value }))}
                        placeholder={isRtl ? 'منسق المواعيد' : 'Schedule Coordinator'}
                        className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#3D4466] mb-1">
                        {isRtl ? 'كلمة المرور *' : 'Password *'}
                      </label>
                      <div className="relative">
                        <input
                          type={showTeamUserPassword ? 'text' : 'password'}
                          dir="ltr"
                          required
                          minLength={6}
                          data-testid="team-new-password"
                          value={newTeamUser.password}
                          onChange={(e) => setNewTeamUser((u) => ({ ...u, password: e.target.value }))}
                          placeholder={isRtl ? '٦ أحرف على الأقل' : 'Min 6 chars'}
                          className="w-full min-h-[44px] px-3 pe-10 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                        />
                        <button
                          type="button"
                          aria-label={isRtl ? 'إظهار أو إخفاء كلمة المرور' : 'Toggle password visibility'}
                          onClick={() => setShowTeamUserPassword((v) => !v)}
                          className="absolute end-3 top-3 text-[#5F6582] hover:text-[#0A1230] cursor-pointer"
                        >
                          {showTeamUserPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-[#3D4466] mb-1">
                        {isRtl ? 'مستوى الصلاحية' : 'Role Level'}
                      </label>
                      <select
                        value={newTeamUser.role}
                        onChange={(e) =>
                          setNewTeamUser((u) => ({ ...u, role: e.target.value as CenterUserRole }))
                        }
                        className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-semibold focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                      >
                        <option value="center_staff">
                          {isRtl ? 'موظف تشغيل' : 'Center Staff (Sub-User)'}
                        </option>
                        <option value="center_admin">
                          {isRtl ? 'مدير مركز إضافي' : 'Additional Center Admin'}
                        </option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={savingTeamUser}
                      data-testid="team-create-user-submit"
                      className="w-full min-h-[48px] px-5 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white font-bold text-xs cursor-pointer yd-press shadow-[0_6px_18px_rgba(0,68,252,0.22)] transition-colors"
                    >
                      {savingTeamUser
                        ? isRtl
                          ? 'جاري الإنشاء...'
                          : 'Creating User...'
                        : isRtl
                        ? 'إنشاء حساب المستخدم'
                        : 'Create Sub-User Account'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MODAL: PROPOSE CONFIRMED DRIVERS & SLOTS (Critical Availability Rule) */}
      {proposingRequest && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/55 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow max-h-[90vh] flex flex-col overflow-hidden yd-sheet sm:yd-fade">
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EF]">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A1230]">
                  {isRtl
                    ? `ترشيح مدربين بمواعيد مؤكدة لطلب ${proposingRequest.studentName}`
                    : `Propose Available Drivers & Confirmed Slots for ${proposingRequest.studentName}`}
                </h3>
                <p className="text-[11px] text-[#5F6582]">
                  {isRtl
                    ? 'قاعدة إلزامية: حدد فقط المدربين النشطين وأكّد المواعيد الخالية تماماً من أي تعارض.'
                    : 'Critical Rule: Select active center drivers and explicitly check confirmed open time slots.'}
                </p>
              </div>
              <button
                type="button"
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                onClick={() => setProposingRequest(null)}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#5F6582] hover:text-[#0A1230] flex items-center justify-center cursor-pointer yd-press transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {proposalError && <ErrorBanner message={proposalError} className="mt-3" />}

            {/* Requested Student Window + Quick Bulk Approval Controls */}
            <div className="mt-3 p-3.5 rounded-[18px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="space-y-0.5">
                <span className="font-bold text-[#0A1230] block">
                  {isRtl ? 'الموعد والمنطقة المطلوبة من المتدرب:' : 'Student Requested Schedule & Area:'}{' '}
                  <span className="text-[#0044FC] font-mono tabular-nums">
                    {proposingRequest.preferredDate} · {proposingRequest.preferredTime}
                  </span>
                </span>
                <span className="text-[11px] text-[#3D4466] block">
                  {isRtl ? proposingRequest.locationAreaAr || proposingRequest.locationArea : proposingRequest.locationArea}{' '}
                  ·{' '}
                  {isRtl
                    ? proposingRequest.transmission === 'automatic'
                      ? 'أوتوماتيك'
                      : proposingRequest.transmission === 'manual'
                      ? 'مانيوال'
                      : 'كلاهما'
                    : proposingRequest.transmission.toUpperCase()}
                  {proposingRequest.notes ? ` · ${proposingRequest.notes}` : ''}
                </span>
              </div>

              {activeDrivers.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="approve-all-available-drivers-btn"
                    onClick={handleSelectAllAvailableDrivers}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-[12px] bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-[11px] cursor-pointer flex items-center gap-1 shadow-xs yd-press"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isRtl
                        ? 'الموافقة على كل المدربين المتاحين'
                        : 'Select All Available Drivers'}
                    </span>
                  </button>
                  {Object.keys(selectedDriverSlots).length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDriverSlots({})}
                      className="min-h-[38px] px-3 py-1.5 rounded-[12px] bg-white hover:bg-[#F6F7FA] text-[#3D4466] border border-[#E4E7EF] font-bold text-[11px] cursor-pointer yd-press"
                    >
                      {isRtl ? 'مسح' : 'Clear'}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-3 pe-1">
              {activeDrivers.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#B42318] bg-[#FDECEA] rounded-[18px] border border-[#F5C2C0]">
                  {isRtl
                    ? 'لا يوجد مدربون نشطون معيّنون لمركزك حالياً. تتم إضافة وتفعيل المدربين بواسطة إدارة دريفو.'
                    : 'No active instructors assigned to your center yet. Drevo Admin adds and activates center instructors.'}
                </div>
              ) : (
                activeDrivers.map((drv) => {
                  const chosen = selectedDriverSlots[drv.id] || [];
                  const slots = getSelectableSlotsForDriver(drv);
                  const openCount = slots.filter((s) => !s.isBooked && !s.isBlocked).length;
                  const isDriverSelected = chosen.length > 0;
                  return (
                    <div
                      key={drv.id}
                      data-testid={`propose-driver-card-${drv.id}`}
                      className={`p-3.5 rounded-[18px] border space-y-2.5 ${
                        isDriverSelected ? 'border-[#0044FC] bg-[#EBF0FF]/50' : 'border-[#E4E7EF] bg-[#F6F7FA]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={drv.avatar} name={isRtl ? drv.nameAr : drv.name} size="sm" />
                          <div>
                            <h4 className="font-bold text-xs text-[#0A1230]">
                              {isRtl ? drv.nameAr : drv.name}
                            </h4>
                            <p className="text-[11px] text-[#5F6582] tabular-nums">
                              {drv.vehicleModel} ·{' '}
                              {isRtl
                                ? drv.transmission === 'automatic'
                                  ? 'أوتوماتيك'
                                  : drv.transmission === 'manual'
                                  ? 'مانيوال'
                                  : 'كلاهما'
                                : drv.transmission.toUpperCase()}{' '}
                              · ★ {drv.rating ? drv.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono tabular-nums font-bold text-[#0044FC]">
                            {chosen.length} {isRtl ? 'مواعيد مؤكدة' : 'slots confirmed'}
                          </span>
                          {openCount > 0 && (
                            <button
                              type="button"
                              data-testid={`toggle-driver-select-${drv.id}`}
                              onClick={() => toggleSelectDriver(drv)}
                              className={`min-h-[36px] px-3 py-1.5 rounded-[12px] text-[11px] font-bold border cursor-pointer transition-colors yd-press ${
                                isDriverSelected
                                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                                  : 'bg-white border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                              }`}
                            >
                              {isDriverSelected
                                ? isRtl
                                  ? 'محدد للموافقة ✓'
                                  : 'Approved ✓'
                                : isRtl
                                ? 'تحديد المدرب'
                                : 'Approve Driver'}
                            </button>
                          )}
                        </div>
                      </div>

                      {slots.length === 0 ? (
                        <p className="text-[11px] text-[#7A4D00]">
                          {isRtl ? 'لا توجد مواعيد مضافة لهذا المدرب.' : 'No open slots configured for this driver.'}
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {slots.map((sl) => {
                            const isBooked = Boolean(sl.isBooked || sl.isBlocked);
                            const isSelected = chosen.some((c) => c.slotId === sl.id);
                            return (
                              <button
                                key={sl.id}
                                type="button"
                                disabled={isBooked}
                                onClick={() => toggleProposedSlot(drv, sl)}
                                className={`min-h-[36px] px-3 py-1.5 rounded-[12px] border text-[11px] font-semibold font-mono tabular-nums transition-all ${
                                  isBooked
                                    ? 'bg-[#E4E7EF] border-[#C9CEDB] text-[#5F6582] line-through cursor-not-allowed'
                                    : isSelected
                                    ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] cursor-pointer'
                                    : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC] cursor-pointer'
                                }`}
                              >
                                {sl.dateString} · {sl.timeSlot} {isBooked ? (isRtl ? '(محجوز)' : '(Booked)') : ''}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-[#E4E7EF] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setProposingRequest(null)}
                className="min-h-[44px] px-4 py-2 rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-bold cursor-pointer yd-press"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={submittingProposal}
                onClick={handleSubmitProposedDrivers}
                className="min-h-[44px] px-5 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer yd-press shadow-[0_6px_18px_rgba(0,68,252,0.22)]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {submittingProposal
                    ? isRtl
                      ? 'جاري التحقق والإرسال...'
                      : 'Validating & Sending...'
                    : isRtl
                    ? 'إرسال الترشيحات المؤكدة للمتدرب'
                    : 'Send Confirmed Proposals to Customer'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DRIVER WORKING HOURS & CONFIRMED SLOTS */}
      {scheduleDriver && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/55 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow max-h-[90vh] overflow-y-auto space-y-4 yd-sheet sm:yd-fade">
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto mb-1 sm:hidden" />
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E4E7EF]">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A1230]">
                  {isRtl ? `إدارة مواعيد وساعات عمل: ${scheduleDriver.nameAr}` : `Availability & Working Hours: ${scheduleDriver.name}`}
                </h3>
                <p className="text-[11px] text-[#5F6582]">
                  {isRtl
                    ? `لن يظهر أي موعد للعميل قبل تأكيده هنا · مدة الحصة: ${formatSessionDurationLabel(resolveSessionDurationMinutes(scheduleDriver, activeCenter), isRtl)}`
                    : `Only confirmed slots appear to students · Slot duration: ${formatSessionDurationLabel(resolveSessionDurationMinutes(scheduleDriver, activeCenter), isRtl)}`}
                </p>
              </div>
              <button
                type="button"
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                onClick={() => setScheduleDriver(null)}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#5F6582] hover:text-[#0A1230] flex items-center justify-center cursor-pointer yd-press transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Add Time Slot */}
            <div className="p-3.5 rounded-[18px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-2.5 text-xs">
              <span className="font-bold text-[#0A1230] block">
                {isRtl ? 'إضافة موعد متاح مؤكد:' : 'Add Confirmed Open Slot:'}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={newSlotDay}
                  onChange={(e) => setNewSlotDay(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                >
                  {DEFAULT_DAYS.map((d) => (
                    <option key={d.dateString} value={d.dateString}>
                      {isRtl ? `${d.dayAr} (${d.dateString})` : d.dateString}
                    </option>
                  ))}
                </select>
                <select
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                >
                  {generateAllDailyTimeSlots(resolveSessionDurationMinutes(scheduleDriver, activeCenter), true).map((tw) => (
                    <option key={tw} value={tw}>
                      {tw}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddSlotToDriver}
                  className="min-h-[44px] px-3.5 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold cursor-pointer yd-press shadow-xs"
                >
                  + {isRtl ? 'إضافة موعد' : 'Add Slot'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {(scheduleDriver.availableSlots || []).map((sl) => (
                  <div
                    key={sl.id}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono tabular-nums flex items-center gap-1.5 ${
                      sl.isBooked
                        ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E] font-bold'
                        : 'bg-white border-[#E4E7EF] text-[#3D4466]'
                    }`}
                  >
                    <span>
                      {sl.dateString} · {sl.timeSlot}
                    </span>
                    {sl.isBooked ? (
                      <span className="text-[10px]">({isRtl ? 'محجوز' : 'Booked'})</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRemoveSlotFromDriver(sl.id)}
                        className="text-[#B42318] hover:text-[#911C13] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly Working Hours & 3-Shift Assignment */}
            <div className="space-y-2 text-xs">
              <span className="font-bold text-[#0A1230] block">
                {isRtl ? 'ساعات العمل الأسبوعية والشيفتات المتاحة:' : 'Weekly Working Hours & Time Blocks:'}
              </span>
              <div className="space-y-2">
                {editingHours.map((wh, idx) => {
                  const activeShifts = wh.enabled ? inferShiftsFromWorkingHour(wh) : [];
                  return (
                    <div
                      key={wh.day}
                      className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <label className="flex items-center gap-2 font-semibold text-[#0A1230] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={wh.enabled}
                            onChange={(e) =>
                              setEditingHours((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        enabled: e.target.checked,
                                        shifts:
                                          e.target.checked && (!item.shifts || item.shifts.length === 0)
                                            ? ['morning']
                                            : item.shifts,
                                      }
                                    : item
                                )
                              )
                            }
                          />
                          <span>{isRtl ? wh.dayAr : wh.day}</span>
                        </label>
                        <div dir="ltr" className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
                          <input
                            type="time"
                            disabled={!wh.enabled}
                            value={wh.startTime}
                            onChange={(e) =>
                              setEditingHours((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, startTime: e.target.value, shifts: undefined } : item
                                )
                              )
                            }
                            className="px-2 py-1 rounded-lg bg-white border border-[#E4E7EF] text-[#0A1230]"
                          />
                          <span>–</span>
                          <input
                            type="time"
                            disabled={!wh.enabled}
                            value={wh.endTime}
                            onChange={(e) =>
                              setEditingHours((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, endTime: e.target.value, shifts: undefined } : item
                                )
                              )
                            }
                            className="px-2 py-1 rounded-lg bg-white border border-[#E4E7EF] text-[#0A1230]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                        {SHIFT_DEFINITIONS.map((def) => {
                          const isOn = activeShifts.includes(def.id);
                          return (
                            <button
                              key={def.id}
                              type="button"
                              onClick={() => toggleCenterDriverShift(wh.day, def.id)}
                              className={`min-h-[36px] px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                                isOn
                                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                                  : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]'
                              }`}
                            >
                              {isRtl ? `${def.shortLabelAr} (${def.rangeAr})` : `${def.shortLabelEn} (${def.rangeEn})`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E7EF]">
              <button
                type="button"
                onClick={handleSaveWorkingHours}
                className="min-h-[46px] px-6 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-bold cursor-pointer transition-colors yd-press shadow-[0_6px_18px_rgba(0,68,252,0.22)]"
              >
                {isRtl ? 'حفظ الجدول وساعات العمل' : 'Save Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD OR EDIT CENTER INSTRUCTOR (Syncs immediately to Drevo Admin) */}
      {showDriverModal && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          data-testid="center-driver-modal"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/55 backdrop-blur-xs overflow-y-auto"
        >
          <form
            onSubmit={handleSaveCenterDriver}
            className="w-full max-w-xl bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow space-y-4 my-auto max-h-[92vh] overflow-y-auto yd-sheet sm:yd-fade"
          >
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto -mt-1 mb-1 sm:hidden" />
            <div className="flex items-center justify-between border-b border-[#E4E7EF] pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#0044FC]" />
                  <span>
                    {editingDriver
                      ? isRtl
                        ? `تعديل بيانات المدرب — ${editingDriver.nameAr || editingDriver.name}`
                        : `Edit Instructor — ${editingDriver.name}`
                      : isRtl
                      ? 'إضافة مدرب جديد للمركز'
                      : 'Add New Center Instructor'}
                  </span>
                </h3>
                <p className="text-[11px] text-[#5F6582] mt-0.5">
                  {isRtl
                    ? 'يتم حفظ المدرب ومزامنته فوراً في بوابة الإدارة وقائمة المدربين.'
                    : 'Saved directly to your center roster and synced immediately to Admin Portal.'}
                </p>
              </div>
              <button
                type="button"
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                onClick={() => setShowDriverModal(false)}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] hover:bg-[#E4E7EF] flex items-center justify-center cursor-pointer yd-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {driverModalError && <ErrorBanner message={driverModalError} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'اسم المدرب (بالإنجليزية) *' : 'Driver Name (EN) *'}
                </label>
                <input
                  type="text"
                  required
                  data-testid="center-driver-name-en"
                  value={driverForm.name}
                  onChange={(e) => setDriverForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={isRtl ? 'كابتن كريم نبيل' : 'Capt. Kareem Nabil'}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'اسم المدرب (بالعربية)' : 'Driver Name (AR)'}
                </label>
                <input
                  type="text"
                  value={driverForm.nameAr}
                  onChange={(e) => setDriverForm((f) => ({ ...f, nameAr: e.target.value }))}
                  placeholder="كابتن كريم نبيل"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'رقم الهاتف *' : 'Phone Number *'}
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  data-testid="center-driver-phone"
                  value={driverForm.phone}
                  onChange={(e) => setDriverForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+20 100 123 4567"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'رقم الرخصة' : 'License Number'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={driverForm.licenseNumber}
                  onChange={(e) => setDriverForm((f) => ({ ...f, licenseNumber: e.target.value }))}
                  placeholder="EG-DL-90214"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'موديل السيارة' : 'Vehicle Model'}
                </label>
                <input
                  type="text"
                  value={driverForm.vehicleModel}
                  onChange={(e) => setDriverForm((f) => ({ ...f, vehicleModel: e.target.value }))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'ناقل الحركة' : 'Transmission'}
                </label>
                <select
                  value={driverForm.transmission}
                  onChange={(e) =>
                    setDriverForm((f) => ({ ...f, transmission: e.target.value as TransmissionType }))
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                >
                  <option value="automatic">{isRtl ? 'أوتوماتيك' : 'Automatic'}</option>
                  <option value="manual">{isRtl ? 'مانيوال' : 'Manual'}</option>
                  <option value="both">{isRtl ? 'كلاهما' : 'Both'}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'منطقة التدريب' : 'Teaching Area'}
                </label>
                <select
                  value={driverForm.locationArea}
                  onChange={(e) => setDriverForm((f) => ({ ...f, locationArea: e.target.value }))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] cursor-pointer focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                >
                  {CANONICAL_EGYPT_REGIONS.map((reg) => (
                    <option key={reg.key} value={reg.en}>
                      {isRtl ? reg.ar : reg.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'سعر الساعة (ج.م)' : 'Hourly Rate (EGP)'}
                </label>
                <input
                  type="number"
                  value={driverForm.hourlyRateEgp}
                  onChange={(e) => setDriverForm((f) => ({ ...f, hourlyRateEgp: e.target.value }))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'سنوات الخبرة' : 'Experience (Years)'}
                </label>
                <input
                  type="number"
                  value={driverForm.experienceYears}
                  onChange={(e) => setDriverForm((f) => ({ ...f, experienceYears: e.target.value }))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'النوع' : 'Coach Gender'}
                </label>
                <select
                  value={driverForm.gender}
                  onChange={(e) => setDriverForm((f) => ({ ...f, gender: e.target.value as Gender }))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                >
                  <option value="male">{isRtl ? 'مدرب (ذكر)' : 'Male Coach'}</option>
                  <option value="female">{isRtl ? 'مدربة (أنثى)' : 'Female Coach'}</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <LogoUploadField
                  label={isRtl ? 'صورة المدرب (رابط أو رفع صورة)' : 'Driver Photo (URL or Upload)'}
                  value={driverForm.avatar}
                  onChange={(val) => setDriverForm((f) => ({ ...f, avatar: val }))}
                  presets={[]}
                  isRtl={isRtl}
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-[#3D4466] mb-1">
                {isRtl ? 'المؤهلات والتخصصات (مفصولة بفاصلة)' : 'Qualifications (comma separated)'}
              </label>
              <input
                type="text"
                value={driverForm.qualificationsText}
                onChange={(e) => setDriverForm((f) => ({ ...f, qualificationsText: e.target.value }))}
                className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
              />
            </div>

            <DriverMediaManager
              isRtl={isRtl}
              photos={driverForm.galleryPhotos}
              onPhotosChange={(photos) => setDriverForm((f) => ({ ...f, galleryPhotos: photos }))}
              reels={driverForm.videoReels}
              onReelsChange={(reels) => setDriverForm((f) => ({ ...f, videoReels: reels }))}
              fallbackThumbnail={driverForm.avatar || ''}
            />

            <LocationPointsEditor
              compact
              title={isRtl ? 'موقع تمركز المدرب ونقاط التجمع على خرائط جوجل' : 'Driver Base Pin & Student Pickup Points'}
              entityName={(isRtl ? driverForm.nameAr : driverForm.name) || (isRtl ? 'المدرب' : 'Instructor')}
              locationArea={driverForm.locationArea}
              address={driverForm.address}
              coordinates={driverForm.coordinates}
              points={driverForm.points}
              onChangeAddress={(address) => setDriverForm((f) => ({ ...f, address }))}
              onChangeCoordinates={(coordinates) => setDriverForm((f) => ({ ...f, coordinates }))}
              onChangePoints={(points) => setDriverForm((f) => ({ ...f, points }))}
              isRtl={isRtl}
            />

            {/* Driver Session Duration Override / Default */}
            <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#0A1230] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                  <span>{isRtl ? 'مدة الحصة لهذا المدرب:' : 'Driver Lesson Duration:'}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] font-mono font-bold text-[11px]">
                  {formatSessionDurationLabel(driverForm.sessionDurationMinutes, isRtl)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {SESSION_DURATION_PRESETS.map((preset) => {
                  const active = driverForm.sessionDurationMinutes === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDriverForm((f) => ({ ...f, sessionDurationMinutes: preset }))}
                      className={`min-h-[34px] px-2.5 py-1 rounded-[10px] border text-[11px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                          : 'bg-white border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                      }`}
                    >
                      {formatSessionDurationLabel(preset, isRtl, true)}
                    </button>
                  );
                })}
                <input
                  type="number"
                  min={15}
                  max={240}
                  step={5}
                  value={driverForm.sessionDurationMinutes}
                  onChange={(e) =>
                    setDriverForm((f) => ({
                      ...f,
                      sessionDurationMinutes: normalizeSessionDurationMinutes(Number(e.target.value), 120),
                    }))
                  }
                  className="w-20 min-h-[34px] px-2 py-1 rounded-[10px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-[11px] text-center ms-auto"
                />
              </div>
            </div>

            <div className="text-xs space-y-1.5">
              <label className="block font-semibold text-[#3D4466]">
                {isRtl ? 'مواعيد عمل المدرب (الفترات المتاحة) *' : 'Driver Working Hours (Active Shifts) *'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SHIFT_DEFINITIONS.map((sh) => {
                  const active = driverForm.shifts.includes(sh.id);
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() =>
                        setDriverForm((f) => {
                          const exists = f.shifts.includes(sh.id);
                          const next = exists
                            ? f.shifts.filter((id) => id !== sh.id)
                            : [...f.shifts, sh.id];
                          return { ...f, shifts: next };
                        })
                      }
                      className={`p-2.5 rounded-[14px] border text-start transition-all cursor-pointer yd-press ${
                        active
                          ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                          : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]'
                      }`}
                    >
                      <span className="font-bold block text-[11px]">
                        {isRtl ? sh.shortLabelAr : sh.shortLabelEn}
                      </span>
                      <span className="text-[10px] opacity-85 block font-mono">
                        {isRtl ? sh.rangeAr : sh.rangeEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {!editingDriver && centerPackages.filter((p) => p.active).length > 0 && (
              <div className="p-3 rounded-[14px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold flex items-start gap-2">
                <Package className="w-4 h-4 shrink-0 mt-0.5 text-[#059669]" />
                <span>
                  {isRtl
                    ? `سيتم إسناد ${centerPackages.filter((p) => p.active).length} باقة نشطة تلقائياً لهذا المدرب بنفس الأسعار وعدد الجلسات والمدة، مع إمكانية التعديل لاحقاً من زر "الباقات" في بطاقته.`
                    : `${centerPackages.filter((p) => p.active).length} active center package(s) will be assigned to this instructor by default. You can customize any package later from the "Packages" button on their card.`}
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E7EF]">
              <button
                type="button"
                onClick={() => setShowDriverModal(false)}
                className="px-4 py-2 min-h-[44px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-bold cursor-pointer yd-press"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={savingDriver}
                data-testid="center-driver-submit"
                className="px-5 py-2 min-h-[44px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
              >
                {savingDriver
                  ? isRtl
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : editingDriver
                  ? isRtl
                    ? 'حفظ التعديلات'
                    : 'Save Changes'
                  : isRtl
                  ? 'إضافة المدرب للمركز'
                  : 'Add Instructor'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Per-Instructor Package Assignment / Override Modal */}
      <DriverPackagesModal
        centerId={activeCenter.id}
        driver={packagesModalDriver}
        isRtl={isRtl}
        onClose={() => setPackagesModalDriver(null)}
        onSaved={async () => {
          await Promise.all([
            loadCenterTenantData(activeCenter.id),
            refreshCenterEcosystem(),
          ]);
        }}
        onToast={(msg) => setShowBookingSuccessToast(msg)}
      />

      {/* Center Manager <-> Student Live Chat Modal */}
      <BookingMeetingPointChatModal
        isOpen={Boolean(chatTarget)}
        onClose={() => setChatTarget(null)}
        bookingId={chatTarget?.bookingId || ''}
        currentRole="center_manager"
        currentUserName={activeCenter.name || 'Training Coordinator'}
        partnerName={chatTarget?.studentName || (isRtl ? 'المتدرب' : 'Student')}
        pickupLocation={chatTarget?.pickupLocation || 'New Cairo'}
        recipientRole="student"
        recipientId={chatTarget?.studentId || ''}
        requestId={chatTarget?.requestId}
        centerId={activeCenter.id}
        studentId={chatTarget?.studentId || ''}
        isRtl={isRtl}
      />
    </div>
  );
};
