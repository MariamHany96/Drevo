import { formatWhen } from '@core/utils/formatWhen';
import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import {
  Instructor,
  ShiftId,
  TrainingCenter,
  TrainingCenterStatus,
  TransmissionType,
  Gender,
  InstructorVideoReel,
  CenterPackagePriceConfig,
  CenterUser,
  CenterUserRole,
  CenterPoint,
  Coordinates,
} from '@core/types';
import {
  SHIFT_DEFINITIONS,
  ORDERED_WEEK_DAYS,
  buildWorkingHoursFromDayShifts,
  inferShiftsFromWorkingHour,
} from '@core/booking/shiftSchedule';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import {
  Building2,
  CheckCircle2,
  Users,
  BarChart3,
  Percent,
  RefreshCw,
  Power,
  Clock,
  Inbox,
  MapPin,
  Phone,
  Mail,
  Plus,
  Edit3,
  X,
  UserPlus,
  MessageCircle,
  SlidersHorizontal,
  ExternalLink,
  Send,
  Film,
  Image as ImageIcon,
  KeyRound,
  Copy,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Avatar, SkeletonList, ErrorBanner, LogoUploadField, DriverMediaManager, LocationPointsEditor } from '@shared/ui';
import {
  calculateCustomerPrice,
  getPackageTierHours,
  buildDefaultCenterPackagePricing,
} from '@core/booking/pricingPolicy';
import {
  SESSION_DURATION_PRESETS,
  formatSessionDurationLabel,
  normalizeSessionDurationMinutes,
  resolveSessionDurationMinutes,
} from '@core/booking/sessionDuration';

interface Props {
  searchQuery?: string;
}

export const CentersManagementView: React.FC<Props> = ({ searchQuery = '' }) => {
  const {
    language,
    trainingCenters,
    centerRequests,
    instructors,
    packages,
    refreshCenterEcosystem,
    setShowBookingSuccessToast,
    pricingDisplayMode,
    platformSettings,
    updatePlatformSettings,
    whatsappLogs,
    refreshWhatsappLogs,
    partnerNotifications,
  } = useApp();

  const isRtl = language === 'ar';

  const [subTab, setSubTab] = useState<'directory' | 'requests' | 'comparison'>('directory');
  const [statusFilter, setStatusFilter] = useState<'all' | TrainingCenterStatus>('all');
  const [selectedCenter, setSelectedCenter] = useState<TrainingCenter | null>(trainingCenters[0] || null);
  const [centerDrivers, setCenterDrivers] = useState<Instructor[]>([]);
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  const [centerUsers, setCenterUsers] = useState<CenterUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [newUserForm, setNewUserForm] = useState<{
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
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);
  const [savingNewUser, setSavingNewUser] = useState(false);
  const [newUserError, setNewUserError] = useState<string | null>(null);
  const [provisionedCredsCard, setProvisionedCredsCard] = useState<{
    centerName: string;
    orgCode: string;
    portalUrl: string;
    username: string;
    password: string;
  } | null>(null);
  const [showCreateCenterPassword, setShowCreateCenterPassword] = useState(false);

  // Admin Action & Partner Agreement Form State
  const [adminNote, setAdminNote] = useState('');
  const [basePriceEgp, setBasePriceEgp] = useState<string>('3000');
  const [commissionPct, setCommissionPct] = useState<string>('15');
  const [selectedPackagePricing, setSelectedPackagePricing] = useState<Record<string, CenterPackagePriceConfig>>({});
  const [agreementTerms, setAgreementTerms] = useState<string>('');
  const [selectedCenterLogoUrl, setSelectedCenterLogoUrl] = useState<string>('');
  const [selectedCenterAddress, setSelectedCenterAddress] = useState<string>('');
  const [selectedCenterAddressAr, setSelectedCenterAddressAr] = useState<string>('');
  const [selectedCenterCoordinates, setSelectedCenterCoordinates] = useState<Coordinates | undefined>(undefined);
  const [selectedCenterPoints, setSelectedCenterPoints] = useState<CenterPoint[]>([]);
  const [selectedCenterSessionDuration, setSelectedCenterSessionDuration] = useState<number>(120);
  const [savingAdminAction, setSavingAdminAction] = useState(false);
  const [slaSecondsInput, setSlaSecondsInput] = useState<string>(String(platformSettings?.centerSlaSeconds ?? 120));
  const [escalatingRequestId, setEscalatingRequestId] = useState<string | null>(null);

  // Admin Add / Assign / Edit Center Instructor Modal State
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [driverModalMode, setDriverModalMode] = useState<'create' | 'assign'>('create');
  const [editingDriver, setEditingDriver] = useState<Instructor | null>(null);
  const [selectedExistingInstructorId, setSelectedExistingInstructorId] = useState('');
  const [driverModalError, setDriverModalError] = useState<string | null>(null);
  const [savingDriver, setSavingDriver] = useState(false);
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

  // Admin Direct Create Training Center Modal State
  const [showCreateCenterModal, setShowCreateCenterModal] = useState(false);
  const [creatingCenter, setCreatingCenter] = useState(false);
  const [createCenterError, setCreateCenterError] = useState<string | null>(null);
  const [centerForm, setCenterForm] = useState({
    name: '',
    nameAr: '',
    logoUrl: '',
    phone: '',
    email: '',
    contactPersonName: '',
    contactPersonPhone: '',
    locationArea: CANONICAL_EGYPT_REGIONS[0].en,
    address: '',
    coordinates: undefined as Coordinates | undefined,
    points: [] as CenterPoint[],
    instructorsCountDeclared: '6',
    basePriceEgp: '3000',
    commissionPct: '15',
    adminUsername: '',
    adminPassword: '',
    adminDisplayName: '',
    sessionDurationMinutes: 120,
  });

  const [createPackagePricing, setCreatePackagePricing] = useState<Record<string, CenterPackagePriceConfig>>(() =>
    buildDefaultCenterPackagePricing(packages || [], 3000, 0.15)
  );

  const packageTiers = useMemo(() => getPackageTierHours(packages || []), [packages]);

  const mergeWithTierDefaults = (
    existing: Record<string, CenterPackagePriceConfig> | undefined,
    base10: number,
    rate: number
  ): Record<string, CenterPackagePriceConfig> => {
    const defaults = buildDefaultCenterPackagePricing(packages || [], base10, rate);
    if (!existing || Object.keys(existing).length === 0) return defaults;
    const merged: Record<string, CenterPackagePriceConfig> = { ...defaults };
    for (const [k, v] of Object.entries(existing)) {
      if (v && Number(v.hours) > 0) {
        const tierKey = `${v.hours}h`;
        const safeBase = Math.max(0, Number(v.basePriceEgp) || 0);
        merged[tierKey] = {
          packageId: tierKey,
          hours: Number(v.hours),
          title: v.title || `${v.hours} Hours Package`,
          titleAr: v.titleAr || `باقة ${v.hours} ساعة تدريبية`,
          basePriceEgp: safeBase,
          customerPriceEgp: calculateCustomerPrice(safeBase, rate),
        };
      } else if (v) {
        merged[k] = v;
      }
    }
    return merged;
  };

  useEffect(() => {
    setSlaSecondsInput(String(platformSettings?.centerSlaSeconds ?? 120));
  }, [platformSettings?.centerSlaSeconds]);

  useEffect(() => {
    if (trainingCenters.length > 0 && (!selectedCenter || !trainingCenters.some((c) => c.id === selectedCenter.id))) {
      setSelectedCenter(trainingCenters[0]);
    } else if (selectedCenter) {
      const updated = trainingCenters.find((c) => c.id === selectedCenter.id);
      if (updated) setSelectedCenter(updated);
    }
  }, [trainingCenters]);

  useEffect(() => {
    if (selectedCenter) {
      const baseNum = selectedCenter.basePriceEgp ?? 3000;
      const rateNum = selectedCenter.commissionRate ?? 0.15;
      setBasePriceEgp(String(baseNum));
      setCommissionPct(String(Math.round(rateNum * 100)));
      setSelectedPackagePricing(mergeWithTierDefaults(selectedCenter.packagePricing, baseNum, rateNum));
      setAgreementTerms(
        selectedCenter.agreementTerms ||
          (isRtl
            ? 'اتفاقية دريفو القياسية للشركاء: عمولة المنصة ١٥٪، مهلة استجابة للطلبات ٢٤ ساعة، والالتزام بسيارات مجهزة بدواسات مزدوجة.'
            : 'Standard Drevo Partner SLA: 15% platform commission, 24h request SLA, dual-control fleet compliance.')
      );
      setAdminNote(selectedCenter.adminNotes || '');
      setSelectedCenterLogoUrl(selectedCenter.logoUrl || '');
      setSelectedCenterAddress(selectedCenter.address || '');
      setSelectedCenterAddressAr(selectedCenter.addressAr || selectedCenter.address || '');
      setSelectedCenterCoordinates(selectedCenter.coordinates);
      setSelectedCenterPoints(Array.isArray(selectedCenter.points) ? selectedCenter.points : []);
      setSelectedCenterSessionDuration(normalizeSessionDurationMinutes(selectedCenter.sessionDurationMinutes, 120));
      setShowAddUserForm(false);
      setNewUserError(null);
      loadDriversForCenter(selectedCenter.id);
      loadUsersForCenter(selectedCenter.id);
    } else {
      setCenterDrivers([]);
      setCenterUsers([]);
      setSelectedPackagePricing({});
      setSelectedCenterPoints([]);
    }
  }, [selectedCenter?.id]);

  // Auto-sync when a Center adds/updates instructors or SSE driver_assigned notifications arrive
  useEffect(() => {
    if (selectedCenter?.id) {
      loadDriversForCenter(selectedCenter.id);
    }
  }, [selectedCenter?.driversCount, instructors.length, partnerNotifications.length]);

  const loadDriversForCenter = async (centerId: string) => {
    setLoadingDrivers(true);
    try {
      const list = await ApiService.getCenterDrivers(centerId, 'admin');
      setCenterDrivers(Array.isArray(list) ? list : []);
    } finally {
      setLoadingDrivers(false);
    }
  };

  const loadUsersForCenter = async (centerId: string) => {
    setLoadingUsers(true);
    try {
      const list = await ApiService.getCenterUsers(centerId, 'admin');
      setCenterUsers(Array.isArray(list) ? list : []);
    } finally {
      setLoadingUsers(false);
    }
  };

  const getExternalCenterPortalUrl = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/center`;
    }
    return '/center';
  };

  const copyTextToClipboard = async (text: string, toastMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setShowBookingSuccessToast(toastMsg);
    } catch {
      setShowBookingSuccessToast(toastMsg);
    }
  };

  const handleCreateCenterUserByAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCenter) return;
    setNewUserError(null);
    const uname = newUserForm.username.trim();
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(uname)) {
      setNewUserError(
        isRtl
          ? 'اسم المستخدم يجب أن يكون 3 إلى 40 حرفاً (أحرف إنجليزية، أرقام، أو ._-).'
          : 'Username must be 3–40 chars (letters, digits, ., _, -).'
      );
      return;
    }
    if (newUserForm.password.length < 6) {
      setNewUserError(
        isRtl ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' : 'Password must be at least 6 characters.'
      );
      return;
    }
    setSavingNewUser(true);
    try {
      const res = await ApiService.createCenterUser(
        selectedCenter.id,
        {
          username: uname,
          password: newUserForm.password,
          displayName: newUserForm.displayName.trim() || uname,
          role: newUserForm.role,
        },
        'admin'
      );
      if (!res.success || !res.user) {
        setNewUserError(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'تعذر إنشاء حساب مستخدم المركز.' : 'Failed to create center user.')
        );
        return;
      }
      await loadUsersForCenter(selectedCenter.id);
      setProvisionedCredsCard({
        centerName: isRtl ? selectedCenter.nameAr || selectedCenter.name : selectedCenter.name,
        orgCode: selectedCenter.orgCode,
        portalUrl: getExternalCenterPortalUrl(),
        username: res.user.username,
        password: newUserForm.password,
      });
      setNewUserForm({ username: '', displayName: '', password: '', role: 'center_staff' });
      setShowAddUserForm(false);
      setShowBookingSuccessToast(
        isRtl ? `تم إنشاء حساب "${res.user.username}" لبوابة المركز.` : `Created center login "${res.user.username}".`
      );
    } finally {
      setSavingNewUser(false);
    }
  };

  const handleDeleteCenterUserByAdmin = async (user: CenterUser) => {
    if (!selectedCenter) return;
    const res = await ApiService.deleteCenterUser(selectedCenter.id, user.id, 'admin');
    if (res.success) {
      await loadUsersForCenter(selectedCenter.id);
      setShowBookingSuccessToast(
        isRtl ? `تم حذف الحساب ${user.username}` : `Removed user ${user.username}`
      );
    } else {
      setShowBookingSuccessToast(
        (isRtl ? res.errorAr : res.error) ||
          (isRtl ? 'تعذر حذف المستخدم.' : 'Could not remove user')
      );
    }
  };

  const filteredCenters = useMemo(() => {
    return trainingCenters.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          c.name.toLowerCase().includes(q) ||
          c.nameAr.includes(q) ||
          c.orgCode.toLowerCase().includes(q) ||
          c.locationArea.toLowerCase().includes(q) ||
          c.contactPersonName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [trainingCenters, statusFilter, searchQuery]);

  const handleUpdateCenterStatus = async (status: TrainingCenterStatus) => {
    if (!selectedCenter) return;
    setSavingAdminAction(true);
    try {
      const rateDecimal = Math.min(1.0, Math.max(0.0, (Number(commissionPct) || 0) / 100));
      const baseNum = Math.max(500, Number(basePriceEgp) || 3000);
      const res = await ApiService.adminUpdateTrainingCenter(selectedCenter.id, {
        status,
        adminNotes: adminNote.trim(),
        basePriceEgp: baseNum,
        commissionRate: rateDecimal,
        agreementTerms: agreementTerms.trim(),
      });
      if (res.success) {
        await Promise.all([
          refreshCenterEcosystem(),
          loadDriversForCenter(selectedCenter.id),
        ]);
        setShowBookingSuccessToast(
          status === 'suspended'
            ? isRtl
              ? `تم تعطيل مركز ${selectedCenter.nameAr} وجميع مدربيه بنجاح.`
              : `Deactivated ${selectedCenter.name} and suspended all its center drivers.`
            : isRtl
            ? `تم تفعيل مركز ${selectedCenter.nameAr} وجميع مدربيه بنجاح.`
            : `Activated ${selectedCenter.name} and its center drivers.`
        );
      }
    } finally {
      setSavingAdminAction(false);
    }
  };

  const buildFinalPricingMap = (
    rawMap: Record<string, CenterPackagePriceConfig>,
    rateDecimal: number,
    fallback10h: number
  ): Record<string, CenterPackagePriceConfig> => {
    const out: Record<string, CenterPackagePriceConfig> = {};
    for (const h of packageTiers) {
      const key = `${h}h`;
      const existing = rawMap[key];
      const tierBase =
        existing && existing.basePriceEgp > 0
          ? Number(existing.basePriceEgp)
          : Math.round((fallback10h * h) / 10);
      out[key] = {
        packageId: key,
        hours: h,
        title: existing?.title || `${h} Hours Package`,
        titleAr: existing?.titleAr || `باقة ${h} ساعة تدريبية`,
        basePriceEgp: tierBase,
        customerPriceEgp: calculateCustomerPrice(tierBase, rateDecimal),
      };
    }
    return out;
  };

  const handleSaveAgreementOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCenter) return;
    setSavingAdminAction(true);
    try {
      const rateDecimal = Math.min(1.0, Math.max(0.0, (Number(commissionPct) || 0) / 100));
      const baseNum = Math.max(500, Number(basePriceEgp) || 3000);
      const finalPkgPricing = buildFinalPricingMap(selectedPackagePricing, rateDecimal, baseNum);
      const computedCustomer = calculateCustomerPrice(baseNum, rateDecimal);
      const res = await ApiService.adminUpdateTrainingCenter(selectedCenter.id, {
        basePriceEgp: baseNum,
        commissionRate: rateDecimal,
        packagePricing: finalPkgPricing,
        agreementTerms: agreementTerms.trim(),
        adminNotes: adminNote.trim(),
        logoUrl: selectedCenterLogoUrl.trim() || selectedCenter.logoUrl,
        address: selectedCenterAddress.trim(),
        addressAr: selectedCenterAddressAr.trim() || selectedCenterAddress.trim(),
        coordinates: selectedCenterCoordinates,
        points: selectedCenterPoints,
        sessionDurationMinutes: normalizeSessionDurationMinutes(selectedCenterSessionDuration, 120),
      });
      if (res.success) {
        setSelectedPackagePricing(finalPkgPricing);
        await refreshCenterEcosystem();
        setShowBookingSuccessToast(
          isRtl
            ? `تم حفظ تسعير باقات المركز (${baseNum.toLocaleString()} ج.م + ${commissionPct}% = ${computedCustomer.toLocaleString()} ج.م للعميل) والموقع.`
            : `Saved center tiers & pricing (${baseNum.toLocaleString()} EGP base + ${commissionPct}%) & map points.`
        );
      }
    } finally {
      setSavingAdminAction(false);
    }
  };

  const handleManualWhatsappEscalate = async (requestId: string) => {
    setEscalatingRequestId(requestId);
    try {
      const res = await ApiService.escalateCenterRequestWhatsapp(requestId);
      if (res.success) {
        await Promise.all([refreshCenterEcosystem(), refreshWhatsappLogs()]);
        setShowBookingSuccessToast(
          isRtl
            ? 'تم إرسال تنبيه واتساب لرقم الشخص المسؤول بالمركز بنجاح.'
            : 'WhatsApp escalation sent to center contact person.'
        );
      } else {
        setShowBookingSuccessToast(
          res.error || 'Failed to dispatch WhatsApp escalation.'
        );
      }
    } finally {
      setEscalatingRequestId(null);
    }
  };

  const handleToggleCenterDriver = async (driver: Instructor) => {
    if (!selectedCenter) return;
    const nextStatus = driver.status === 'active' ? 'suspended' : 'active';
    const res = await ApiService.updateCenterDriver(
      selectedCenter.id,
      driver.id,
      { status: nextStatus, verified: nextStatus === 'active' },
      'admin'
    );
    if (res.success) {
      await Promise.all([loadDriversForCenter(selectedCenter.id), refreshCenterEcosystem()]);
      setShowBookingSuccessToast(
        isRtl
          ? `تم تحديث حالة مدرب المركز ${driver.nameAr || driver.name}`
          : `Updated center driver ${driver.name} to ${nextStatus}.`
      );
    }
  };

  const handleCreateCenterByAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateCenterError(null);
    if (!centerForm.name.trim() || !centerForm.phone.trim()) {
      setCreateCenterError(
        isRtl ? 'اسم المركز ورقم الهاتف التجاري مطلوبان.' : 'Center name and business phone are required.'
      );
      return;
    }

    const adminUsername = centerForm.adminUsername.trim();
    const adminPassword = centerForm.adminPassword;
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(adminUsername)) {
      setCreateCenterError(
        isRtl
          ? 'اسم مستخدم مدير المركز يجب أن يكون 3 إلى 40 حرفاً (أحرف إنجليزية، أرقام، أو ._-).'
          : 'Center Admin username must be 3–40 chars (letters, numbers, ., _, -).'
      );
      return;
    }
    if (adminPassword.length < 6) {
      setCreateCenterError(
        isRtl ? 'كلمة مرور مدير المركز يجب أن تكون 6 أحرف على الأقل.' : 'Center Admin password must be at least 6 characters.'
      );
      return;
    }

    setCreatingCenter(true);
    try {
      const rateDecimal = Math.min(1.0, Math.max(0.0, (Number(centerForm.commissionPct) || 0) / 100));
      const baseNum = Math.max(500, Number(centerForm.basePriceEgp) || 3000);
      const regionLabels = resolveAreaBilingualLabels(centerForm.locationArea);

      const finalCreatePkgPricing = buildFinalPricingMap(createPackagePricing, rateDecimal, baseNum);

      const regRes = await ApiService.registerTrainingCenter(
        {
          name: centerForm.name.trim(),
          nameAr: centerForm.nameAr.trim() || centerForm.name.trim(),
          logoUrl: centerForm.logoUrl.trim() || '',
          phone: centerForm.phone.trim(),
          email: centerForm.email.trim() || `partner-${Date.now().toString().slice(-4)}@drevo.eg`,
          contactPersonName: centerForm.contactPersonName.trim() || centerForm.name.trim(),
          contactPersonPhone: centerForm.contactPersonPhone.trim() || centerForm.phone.trim(),
          locationArea: regionLabels.en,
          locationAreaAr: regionLabels.ar,
          address: centerForm.address.trim() || regionLabels.en,
          addressAr: centerForm.address.trim() || regionLabels.ar,
          coordinates: centerForm.coordinates,
          points: centerForm.points,
          serviceAreas: [regionLabels.en],
          servicesOffered: ['Automatic', 'Manual', 'Moroor Test Prep'],
          declaredInstructorsCount: Number(centerForm.instructorsCountDeclared) || 5,
          basePriceEgp: baseNum,
          commissionRate: rateDecimal,
          packagePricing: finalCreatePkgPricing,
          sessionDurationMinutes: normalizeSessionDurationMinutes(centerForm.sessionDurationMinutes, 120),
          status: 'approved',
          adminAccount: {
            username: adminUsername,
            password: adminPassword,
            displayName: centerForm.adminDisplayName.trim() || centerForm.contactPersonName.trim() || centerForm.name.trim(),
          },
        },
        'admin'
      );

      if (!regRes.success || !regRes.center) {
        setCreateCenterError((isRtl ? regRes.errorAr : regRes.error) || 'Failed to create training center.');
        return;
      }

      const createdCenter = regRes.center;
      await refreshCenterEcosystem();
      setSelectedCenter(createdCenter);
      await loadUsersForCenter(createdCenter.id);
      setProvisionedCredsCard({
        centerName: isRtl ? createdCenter.nameAr || createdCenter.name : createdCenter.name,
        orgCode: createdCenter.orgCode,
        portalUrl: getExternalCenterPortalUrl(),
        username: regRes.centerAdminUser?.username || adminUsername,
        password: adminPassword,
      });
      setShowCreateCenterModal(false);
      setCenterForm({
        name: '',
        nameAr: '',
        logoUrl: '',
        phone: '',
        email: '',
        contactPersonName: '',
        contactPersonPhone: '',
        locationArea: CANONICAL_EGYPT_REGIONS[0].en,
        address: '',
        coordinates: undefined,
        points: [],
        instructorsCountDeclared: '6',
        basePriceEgp: '3000',
        commissionPct: '15',
        adminUsername: '',
        adminPassword: '',
        adminDisplayName: '',
        sessionDurationMinutes: 120,
      });
      setCreatePackagePricing(buildDefaultCenterPackagePricing(packages || [], 3000, 0.15));
      setShowBookingSuccessToast(
        isRtl
          ? `تم إنشاء المركز "${createdCenter.nameAr || createdCenter.name}" وحساب دخوله (${adminUsername}) بنجاح!`
          : `Training center "${createdCenter.name}" (${createdCenter.orgCode}) & login "${adminUsername}" created!`
      );
    } finally {
      setCreatingCenter(false);
    }
  };

  const assignableInstructors = useMemo(
    () =>
      instructors.filter(
        (ins) =>
          ins.providerType !== 'center_driver' &&
          !centerDrivers.some((cd) => cd.id === ins.id)
      ),
    [instructors, centerDrivers]
  );

  const openAdminAddDriverModal = () => {
    if (!selectedCenter) return;
    setEditingDriver(null);
    setDriverModalMode('create');
    setDriverModalError(null);
    setSelectedExistingInstructorId(assignableInstructors[0]?.id || '');
    const defaultArea = resolveAreaBilingualLabels(selectedCenter.locationArea).en;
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
      address: selectedCenter?.address || '',
      coordinates: selectedCenter?.coordinates,
      points: Array.isArray(selectedCenter?.points) ? selectedCenter!.points : [],
      sessionDurationMinutes: normalizeSessionDurationMinutes(selectedCenter?.sessionDurationMinutes, 120),
    });
    setShowDriverModal(true);
  };

  const openAdminEditDriverModal = (drv: Instructor) => {
    setEditingDriver(drv);
    setDriverModalMode('create');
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
    const existingReels =
      drv.videoReels && drv.videoReels.length > 0
        ? drv.videoReels
        : (drv.videoLinks || []).map((url, idx) => ({
            id: `reel-${Date.now()}-${idx}`,
            title: `Showcase Clip #${idx + 1}`,
            titleAr: `مقطع تعريفي #${idx + 1}`,
            duration: '0:45',
            thumbnail: existingPhotos[0] || drv.avatar || '',
            videoUrl: url,
            viewsCount: 0,
            topic: 'Vehicle Safety Tour',
            topicAr: 'جولة تجهيزات الأمان بالسيارة',
          }));
    const normalizedArea = resolveAreaBilingualLabels(drv.locationArea || selectedCenter?.locationArea).en;
    setDriverForm({
      name: drv.name || '',
      nameAr: drv.nameAr || drv.name || '',
      gender: drv.gender === 'female' ? 'female' : 'male',
      phone: drv.phone || '',
      avatar: drv.avatar || '',
      experienceYears: String(drv.experienceYears || 4),
      qualificationsText: (drv.qualifications || []).join(', '),
      vehicleModel: drv.vehicleModel || 'Dual-Control Sedan',
      vehicleYear: String(drv.vehicleYear || 2024),
      transmission: drv.transmission || 'automatic',
      locationArea: normalizedArea,
      hourlyRateEgp: String(drv.hourlyRateEgp || 350),
      licenseNumber: drv.licenseNumber || '',
      shifts: derivedShifts.length > 0 ? derivedShifts : ['morning'],
      galleryPhotos: existingPhotos,
      videoReels: existingReels,
      address: drv.address || selectedCenter?.address || '',
      coordinates:
        drv.coordinates ||
        (typeof drv.lat === 'number' && typeof drv.lng === 'number'
          ? { lat: drv.lat, lng: drv.lng }
          : selectedCenter?.coordinates),
      points: Array.isArray(drv.points) && drv.points.length > 0 ? drv.points : (selectedCenter?.points || []),
      sessionDurationMinutes: resolveSessionDurationMinutes(drv, selectedCenter),
    });
    setShowDriverModal(true);
  };

  const handleSaveAdminCenterDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCenter) return;
    setDriverModalError(null);

    if (!editingDriver && driverModalMode === 'assign') {
      if (!selectedExistingInstructorId) {
        setDriverModalError(isRtl ? 'اختر مدرباً من القائمة لتعيينه.' : 'Please select an instructor to assign.');
        return;
      }
      setSavingDriver(true);
      try {
        const res = await ApiService.addCenterDriver(
          selectedCenter.id,
          { existingInstructorId: selectedExistingInstructorId },
          'admin'
        );
        if (!res.success) {
          setDriverModalError(
            (isRtl ? res.errorAr : res.error) ||
              (isRtl ? 'تعذر تعيين المدرب.' : 'Failed to assign instructor.')
          );
          return;
        }
        setShowDriverModal(false);
        await Promise.all([loadDriversForCenter(selectedCenter.id), refreshCenterEcosystem()]);
        setShowBookingSuccessToast(
          isRtl
            ? `تم تعيين المدرب وتفعيل مركز ${selectedCenter.nameAr} بنجاح.`
            : `Assigned instructor and activated ${selectedCenter.name} successfully.`
        );
      } finally {
        setSavingDriver(false);
      }
      return;
    }

    if (!driverForm.name.trim() || !driverForm.phone.trim()) {
      setDriverModalError(
        isRtl ? 'اسم المدرب ورقم الهاتف مطلوبان.' : 'Instructor name and phone number are required.'
      );
      return;
    }

    if (driverForm.shifts.length === 0) {
      setDriverModalError(
        isRtl ? 'يرجى تحديد فترة عمل واحدة على الأقل للمدرب.' : 'Select at least one working shift for the instructor.'
      );
      return;
    }

    setSavingDriver(true);
    try {
      const qualifications = driverForm.qualificationsText
        .split(',')
        .map((q) => q.trim())
        .filter(Boolean);

      const generatedWorkingHours = buildWorkingHoursFromDayShifts(
        ORDERED_WEEK_DAYS.map((wd) => ({
          dayEn: wd.dayEn,
          dayAr: wd.dayAr,
          enabled: wd.dayEn !== 'Friday',
          shifts: wd.dayEn !== 'Friday' ? driverForm.shifts : [],
        }))
      );

      const areaLabels = resolveAreaBilingualLabels(driverForm.locationArea || selectedCenter.locationArea);
      const payload: Partial<Instructor> & { shifts?: ShiftId[] } = {
        name: driverForm.name.trim(),
        nameAr: driverForm.nameAr.trim() || driverForm.name.trim(),
        gender: driverForm.gender,
        phone: driverForm.phone.trim(),
        avatar: driverForm.avatar.trim() || '',
        experienceYears: Number(driverForm.experienceYears) || 4,
        qualifications,
        vehicleModel: driverForm.vehicleModel.trim() || 'Dual-Control Sedan',
        vehicleYear: Number(driverForm.vehicleYear) || 2024,
        transmission: driverForm.transmission,
        locationArea: areaLabels.en,
        locationAreaAr: areaLabels.ar,
        hourlyRateEgp: Number(driverForm.hourlyRateEgp) || 350,
        licenseNumber: driverForm.licenseNumber.trim() || `CTR-DL-${Date.now().toString().slice(-5)}`,
        verified: true,
        status: editingDriver?.status || 'active',
        workingHours: generatedWorkingHours,
        shifts: driverForm.shifts,
        galleryPhotos: driverForm.galleryPhotos,
        imageUrls: driverForm.galleryPhotos,
        videoReels: driverForm.videoReels,
        videoLinks: driverForm.videoReels.map((r) => r.videoUrl || r.thumbnail).filter(Boolean),
        address: driverForm.address.trim(),
        addressAr: driverForm.address.trim(),
        coordinates: driverForm.coordinates,
        lat: driverForm.coordinates?.lat,
        lng: driverForm.coordinates?.lng,
        points: driverForm.points,
        sessionDurationMinutes: normalizeSessionDurationMinutes(
          driverForm.sessionDurationMinutes,
          normalizeSessionDurationMinutes(selectedCenter.sessionDurationMinutes, 120)
        ),
      };

      const res = editingDriver
        ? await ApiService.updateCenterDriver(selectedCenter.id, editingDriver.id, payload, 'admin')
        : await ApiService.addCenterDriver(selectedCenter.id, payload, 'admin');

      if (!res.success) {
        setDriverModalError(
          (isRtl ? res.errorAr : res.error) ||
            (isRtl ? 'تعذر حفظ بيانات مدرب المركز.' : 'Failed to save center instructor.')
        );
        return;
      }

      setShowDriverModal(false);
      await Promise.all([loadDriversForCenter(selectedCenter.id), refreshCenterEcosystem()]);
      setShowBookingSuccessToast(
        editingDriver
          ? isRtl
            ? 'تم تحديث بيانات مدرب المركز وساعات عمله بنجاح.'
            : 'Center instructor profile & shifts updated.'
          : isRtl
          ? `تمت إضافة المدرب وتفعيل مركز ${selectedCenter.nameAr} تلقائياً بنجاح!`
          : `Added instructor with selected shifts & activated ${selectedCenter.name}!`
      );
    } finally {
      setSavingDriver(false);
    }
  };

  const getStatusPill = (status: TrainingCenterStatus) => {
    switch (status) {
      case 'approved':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-[#E6F6EE] border border-[#A6E2C4] text-[#0B8A4E] text-[10px] font-bold">
            {isRtl ? '✓ معتمد' : '✓ Approved'}
          </span>
        );
      case 'pending':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-[#FFF4DC] border border-[#F5DFA8] text-[#7A4D00] text-[10px] font-bold">
            {isRtl ? '⏳ بانتظار المراجعة' : '⏳ Pending'}
          </span>
        );
      case 'docs_requested':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] text-[10px] font-bold">
            {isRtl ? 'مطلوب مستندات' : 'Docs Requested'}
          </span>
        );
      case 'suspended':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-[#F0F2F7] border border-[#E4E7EF] text-[#5F6582] text-[10px] font-bold">
            {isRtl ? 'موقوف' : 'Suspended'}
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-[#FDECEA] border border-[#F5C2C0] text-[#B42318] text-[10px] font-bold">
            {isRtl ? 'مرفوض' : 'Rejected'}
          </span>
        );
    }
  };

  const totalCentersRevenue = trainingCenters.reduce((acc, c) => acc + (c.totalRevenueEgp || 0), 0);
  const totalCenterDrivers = trainingCenters.reduce((acc, c) => acc + (c.driversCount || 0), 0);

  return (
    <div className="space-y-5 yd-rise">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#0044FC]" />
            <span>
              {isRtl
                ? 'إدارة مراكز التدريب الشريكة'
                : 'Partner Training Centers Ecosystem'}
            </span>
          </h2>
          <p className="text-xs text-[#5F6582] mt-0.5">
            {isRtl
              ? 'اعتماد المراكز، فحص التراخيص، إدارة أسطول مدربي كل مركز، ضبط نسب العمولة ومراقبة الطلبات'
              : 'Vet partner centers, review center drivers, configure commission SLAs, and monitor center request fulfillment'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECF3] rounded-[14px] max-w-full">
            {[
              { id: 'directory', labelEn: 'Centers & Vetting', labelAr: 'المراكز والاعتماد', icon: Building2 },
              { id: 'requests', labelEn: 'Center Requests', labelAr: 'طلبات المراكز', icon: Inbox },
              { id: 'comparison', labelEn: 'Performance Comparison', labelAr: 'مقارنة الأداء', icon: BarChart3 },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id as any)}
                  className={`px-3 py-1.5 min-h-[34px] rounded-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer yd-press ${
                    subTab === t.id ? 'bg-white text-[#0044FC] shadow-xs' : 'text-[#5F6582] hover:text-[#0A1230]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isRtl ? t.labelAr : t.labelEn}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="admin-add-center-btn"
            onClick={() => {
              setCreateCenterError(null);
              setShowCreateCenterModal(true);
            }}
            className="px-3.5 py-2 min-h-[38px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isRtl ? 'إضافة مركز تدريب' : 'Add Training Center'}</span>
          </button>

          <button
            type="button"
            onClick={() => refreshCenterEcosystem()}
            className="px-3 py-2 min-h-[38px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-[#0A1230] font-bold flex items-center gap-1.5 cursor-pointer yd-press"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تحديث' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {/* Admin Customer Pricing Display Mode & WhatsApp SLA Control Bar */}
      <div className="p-4 rounded-[20px] bg-[#EBF0FF] border border-[#D6E0FF] yd-card-subtle flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <SlidersHorizontal className="w-4 h-4 text-[#0044FC] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-extrabold text-[#0A1230]">
              {isRtl
                ? 'خيار عرض السعر للعميل ومهلة التصعيد التلقائي بالواتساب'
                : 'Customer Display Price Policy & WhatsApp Auto-Escalation SLA'}
            </h3>
            <p className="text-[11px] text-[#3D4466] mt-0.5">
              {isRtl
                ? 'اختر عرض (قيمة الباقة حسب المنطقة) أو (قيمة المركز المحسوبة)، وحدد مهلة الرد قبل إرسال رسالة واتساب تلقائية للمسؤول.'
                : 'Toggle student pricing between regional Package Value and Center Calculated Price, and set center no-response WhatsApp escalation timer.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECF3] border border-[#D6E0FF] rounded-[14px] max-w-full">
            <button
              type="button"
              onClick={async () => {
                const ok = await updatePlatformSettings({ pricingDisplayMode: 'package_value' });
                if (ok) {
                  setShowBookingSuccessToast(
                    isRtl ? 'تم التبديل إلى عرض قيمة الباقة الإقليمية.' : 'Customer display set to Package Value.'
                  );
                }
              }}
              className={`px-3 py-1.5 min-h-[34px] rounded-[10px] border font-bold cursor-pointer transition-all yd-press ${
                pricingDisplayMode === 'package_value'
                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              {isRtl ? 'قيمة الباقة' : 'Package Value'}
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await updatePlatformSettings({ pricingDisplayMode: 'center_value' });
                if (ok) {
                  setShowBookingSuccessToast(
                    isRtl ? 'تم التبديل إلى عرض قيمة المركز المحسوبة.' : 'Customer display set to Center Value.'
                  );
                }
              }}
              className={`px-3 py-1.5 min-h-[34px] rounded-[10px] border font-bold cursor-pointer transition-all yd-press ${
                pricingDisplayMode === 'center_value'
                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              {isRtl ? 'قيمة المركز' : 'Center Value'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#D6E0FF] rounded-[14px] px-2.5 py-1">
            <span className="text-[11px] font-bold text-[#3D4466]">
              {isRtl ? 'مهلة الواتساب (ثانية):' : 'SLA (sec):'}
            </span>
            <input
              type="number"
              min={15}
              max={86400}
              value={slaSecondsInput}
              onChange={(e) => setSlaSecondsInput(e.target.value)}
              className="w-16 px-1.5 py-1 rounded-[10px] bg-[#F6F7FA] border border-[#C9CEDB] font-mono tabular-nums font-bold text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
            />
            <button
              type="button"
              onClick={async () => {
                const secs = Math.max(15, Number(slaSecondsInput) || 120);
                const ok = await updatePlatformSettings({ centerSlaSeconds: secs });
                if (ok) {
                  setShowBookingSuccessToast(
                    isRtl ? `تم حفظ مهلة التصعيد (${secs} ثانية).` : `WhatsApp escalation SLA updated to ${secs}s.`
                  );
                }
              }}
              className="px-3 py-1.5 min-h-[34px] rounded-[10px] bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-[11px] cursor-pointer yd-press"
            >
              {isRtl ? 'حفظ' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* Ecosystem KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
          <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
            {isRtl ? 'المراكز المسجلة' : 'Total Centers'}
          </span>
          <div className="text-2xl font-mono tabular-nums font-black text-[#0A1230]">
            {trainingCenters.length}{' '}
            <span className="text-xs font-sans font-bold text-[#0B8A4E]">
              ({trainingCenters.filter((c) => c.status === 'approved').length} {isRtl ? 'معتمد' : 'live'})
            </span>
          </div>
        </div>
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
          <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
            {isRtl ? 'مدربو المراكز' : 'Center Drivers'}
          </span>
          <div className="text-2xl font-mono tabular-nums font-black text-[#0044FC]">{totalCenterDrivers}</div>
        </div>
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
          <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
            {isRtl ? 'طلبات المراكز' : 'Center Requests'}
          </span>
          <div className="text-2xl font-mono tabular-nums font-black text-[#0A1230]">{centerRequests.length}</div>
        </div>
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
          <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
            {isRtl ? 'إيرادات المراكز المؤكدة' : 'Center GMV'}
          </span>
          <div className="text-2xl font-mono tabular-nums font-black text-[#0B8A4E]">
            {totalCentersRevenue.toLocaleString()}{' '}
            <span className="text-xs font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
          </div>
        </div>
      </div>

      {/* SUBTAB 1: CENTERS DIRECTORY & VETTING */}
      {subTab === 'directory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Centers List */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
              {(['all', 'approved', 'suspended'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-2 min-h-[36px] rounded-[14px] font-bold whitespace-nowrap cursor-pointer yd-press ${
                    statusFilter === st
                      ? 'bg-[#0044FC] text-white shadow-[0_6px_18px_rgba(0,68,252,0.22)]'
                      : 'bg-white border border-[#E4E7EF] text-[#3D4466] hover:bg-[#F6F7FA]'
                  }`}
                >
                  {st === 'all'
                    ? isRtl
                      ? 'الكل'
                      : 'All'
                    : st === 'approved'
                    ? isRtl
                      ? 'نشط / معتمد'
                      : 'Active'
                    : isRtl
                    ? 'غير نشط'
                    : 'Inactive'}
                </button>
              ))}
            </div>

            {filteredCenters.length === 0 ? (
              <div className="p-8 bg-white border border-dashed border-[#C9CEDB] rounded-[20px] yd-card-subtle text-center space-y-1.5">
                <Building2 className="w-8 h-8 mx-auto text-[#5F6582]" />
                <p className="text-xs font-bold text-[#0A1230]">
                  {isRtl ? 'لا توجد مراكز تدريب مطابقة' : 'No Training Centers Found'}
                </p>
                <p className="text-[11px] text-[#5F6582]">
                  {isRtl
                    ? 'ستظهر مراكز التدريب هنا فور تسجيلها عبر معالج تسجيل المراكز.'
                    : 'Registered training centers will appear here for vetting and approval.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredCenters.map((c) => {
                  const isSel = selectedCenter?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`admin-center-row-${c.id}`}
                      onClick={() => setSelectedCenter(c)}
                      className={`w-full text-start p-4 rounded-[20px] border transition-all cursor-pointer yd-press flex items-start justify-between gap-3 ${
                        isSel
                          ? 'bg-[#EBF0FF] border-[#0044FC] ring-1 ring-[#0044FC]/20 yd-card-subtle'
                          : 'bg-white border-[#E4E7EF] yd-card-subtle hover:border-[#C9CEDB]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Avatar src={c.logoUrl} name={isRtl ? c.nameAr : c.name} size="md" />
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-xs text-[#0A1230] truncate">
                            {isRtl ? c.nameAr : c.name}
                          </h4>
                          <span dir="ltr" className="text-[10px] font-mono text-[#0044FC] font-bold inline-block">
                            {c.orgCode}
                          </span>
                          <p className="text-[11px] text-[#5F6582] mt-0.5 truncate">
                            {isRtl ? c.locationAreaAr : c.locationArea} · {c.driversCount || 0}{' '}
                            {isRtl ? 'مدربين' : 'drivers'}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-1">
                        {getStatusPill(c.status)}
                        <span className="text-[10px] font-mono tabular-nums text-[#3D4466] font-bold">
                          {(c.basePriceEgp ?? 3000).toLocaleString()} → {(c.customerPriceEgp ?? calculateCustomerPrice(c.basePriceEgp ?? 3000, c.commissionRate ?? 0.15)).toLocaleString()}{' '}
                          {isRtl ? 'ج.م' : 'EGP'}
                        </span>
                        <span className="text-[10px] font-mono tabular-nums text-[#0044FC] font-bold">
                          +{Math.round((c.commissionRate ?? 0.15) * 100)}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Selected Center Inspection, Approval, Agreement & Drivers */}
          <div className="lg:col-span-7">
            {selectedCenter ? (
              <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-5">
                {/* Center Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E7EF]">
                  <div className="flex items-start gap-3">
                    <Avatar src={selectedCenter.logoUrl} name={isRtl ? selectedCenter.nameAr : selectedCenter.name} size="lg" ring />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-[#0A1230]">
                          {isRtl ? selectedCenter.nameAr : selectedCenter.name}
                        </h3>
                        {getStatusPill(selectedCenter.status)}
                      </div>
                      <p className="text-xs font-mono font-bold text-[#0044FC] mt-0.5 inline-block">
                        {isRtl ? 'كود المركز:' : 'ORG ID:'}{' '}
                        <span dir="ltr">{selectedCenter.orgCode}</span>
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-[#5F6582] mt-1 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-[#0044FC]" /> <span dir="ltr" className="font-mono">{selectedCenter.phone}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-[#0044FC]" /> <span dir="ltr">{selectedCenter.email}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#B42318]" />{' '}
                          {isRtl ? selectedCenter.addressAr || selectedCenter.address : selectedCenter.address}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        copyTextToClipboard(
                          getExternalCenterPortalUrl(),
                          isRtl ? 'تم نسخ رابط بوابة المراكز بنجاح' : 'Copied Center Portal URL (/center)'
                        )
                      }
                      className="px-3 py-2 min-h-[36px] rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-[#3D4466] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer yd-press"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'نسخ الرابط' : 'Copy URL'}</span>
                    </button>
                    <a
                      href="/center"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 min-h-[36px] rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] border border-[#D6E0FF] text-[#0044FC] font-bold text-xs inline-flex items-center gap-1.5 yd-press"
                    >
                      <span>{isRtl ? 'فتح بوابة المركز' : 'Open Center Portal'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Provisioned Credentials Summary Card (shown immediately after creating center or login user) */}
                {provisionedCredsCard && (
                  <div className="p-4 rounded-[18px] bg-[#E6F6EE] border border-[#A6E2C4] space-y-2.5 text-xs yd-rise">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-[#0B8A4E] shrink-0" />
                        <div>
                          <h4 className="font-extrabold text-[#0A1230]">
                            {isRtl
                              ? `بيانات دخول بوابة المركز جاهزة (${provisionedCredsCard.centerName})`
                              : `Center Portal Credentials Ready (${provisionedCredsCard.centerName})`}
                          </h4>
                          <p className="text-[11px] text-[#0B8A4E]">
                            {isRtl
                              ? 'أرسل الرابط واسم المستخدم وكلمة المرور لإدارة المركز للدخول مباشرة من المتصفح.'
                              : 'Share this external URL, username, and password with the partner center.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setProvisionedCredsCard(null)}
                        aria-label={isRtl ? 'إغلاق' : 'Close'}
                        className="w-7 h-7 rounded-lg bg-white/80 hover:bg-white text-[#3D4466] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                      <div className="p-2.5 rounded-xl bg-white border border-[#A6E2C4]">
                        <span className="block text-[10px] text-[#5F6582] font-sans font-bold">
                          {isRtl ? 'رابط البوابة' : 'Portal URL'}
                        </span>
                        <span dir="ltr" className="font-bold text-[#0044FC] break-all inline-block">{provisionedCredsCard.portalUrl}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-[#A6E2C4]">
                        <span className="block text-[10px] text-[#5F6582] font-sans font-bold">
                          {isRtl ? 'اسم المستخدم' : 'Username'}
                        </span>
                        <span dir="ltr" className="font-bold text-[#0A1230] inline-block">{provisionedCredsCard.username}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-[#A6E2C4]">
                        <span className="block text-[10px] text-[#5F6582] font-sans font-bold">
                          {isRtl ? 'كلمة المرور' : 'Password'}
                        </span>
                        <span dir="ltr" className="font-bold text-[#0A1230] inline-block">{provisionedCredsCard.password}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyTextToClipboard(
                          `Center: ${provisionedCredsCard.centerName} (${provisionedCredsCard.orgCode})\nPortal URL: ${provisionedCredsCard.portalUrl}\nUsername: ${provisionedCredsCard.username}\nPassword: ${provisionedCredsCard.password}`,
                          isRtl ? 'تم نسخ بيانات الدخول كاملة.' : 'Copied full login credentials.'
                        )
                      }
                      className="min-h-[34px] px-3 py-1.5 rounded-[10px] bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'نسخ الرابط وبيانات الدخول' : 'Copy Full Login Invite'}</span>
                    </button>
                  </div>
                )}

                {/* External Portal Access & Center Users (/center) */}
                <div className="p-4 rounded-[18px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-[#0A1230] flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-[#0044FC]" />
                        <span>
                          {isRtl
                            ? `حسابات الدخول لبوابة المركز (${centerUsers.length})`
                            : `Center Portal Accounts & Sub-Users (${centerUsers.length})`}
                        </span>
                      </h4>
                      <p className="text-[11px] text-[#5F6582] mt-0.5">
                        {isRtl ? 'رابط دخول المركز الخارجي:' : 'External Center Login URL:'}{' '}
                        <span dir="ltr" className="font-mono font-bold text-[#0044FC]">
                          {getExternalCenterPortalUrl()}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNewUserError(null);
                        setShowAddUserForm((v) => !v);
                      }}
                      className="px-3 py-1.5 min-h-[36px] rounded-[12px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer yd-press"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'إضافة مستخدم للمركز' : 'Add Center Account'}</span>
                    </button>
                  </div>

                  {showAddUserForm && (
                    <form
                      onSubmit={handleCreateCenterUserByAdmin}
                      className="p-3.5 rounded-[14px] bg-white border border-[#D6E0FF] space-y-3"
                    >
                      {newUserError && <ErrorBanner message={newUserError} />}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-semibold text-[#3D4466] mb-1">
                            {isRtl ? 'اسم المستخدم *' : 'Username *'}
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            required
                            value={newUserForm.username}
                            onChange={(e) => setNewUserForm((u) => ({ ...u, username: e.target.value }))}
                            placeholder="center_ops1"
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-[12px] bg-[#F6F7FA] border border-[#C9CEDB] font-mono text-xs text-[#0A1230]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-[#3D4466] mb-1">
                            {isRtl ? 'الاسم المعروض' : 'Display Name'}
                          </label>
                          <input
                            type="text"
                            value={newUserForm.displayName}
                            onChange={(e) => setNewUserForm((u) => ({ ...u, displayName: e.target.value }))}
                            placeholder={isRtl ? 'منسق التشغيل' : 'Operations Coordinator'}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-[12px] bg-[#F6F7FA] border border-[#C9CEDB] text-xs text-[#0A1230]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-[#3D4466] mb-1">
                            {isRtl ? 'كلمة المرور *' : 'Password *'}
                          </label>
                          <div className="relative">
                            <input
                              type={showNewUserPassword ? 'text' : 'password'}
                              dir="ltr"
                              required
                              minLength={6}
                              value={newUserForm.password}
                              onChange={(e) => setNewUserForm((u) => ({ ...u, password: e.target.value }))}
                              placeholder={isRtl ? '٦ أحرف على الأقل' : 'Min 6 chars'}
                              className="w-full min-h-[40px] px-3 pe-9 py-1.5 rounded-[12px] bg-[#F6F7FA] border border-[#C9CEDB] font-mono text-xs text-[#0A1230]"
                            />
                            <button
                              type="button"
                              aria-label={isRtl ? 'إظهار أو إخفاء كلمة المرور' : 'Toggle password visibility'}
                              onClick={() => setShowNewUserPassword((v) => !v)}
                              className="absolute end-2.5 top-2.5 text-[#5F6582] hover:text-[#0A1230] cursor-pointer"
                            >
                              {showNewUserPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="block font-semibold text-[#3D4466] mb-1">
                            {isRtl ? 'الصلاحية' : 'Role'}
                          </label>
                          <select
                            value={newUserForm.role}
                            onChange={(e) =>
                              setNewUserForm((u) => ({ ...u, role: e.target.value as CenterUserRole }))
                            }
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-[12px] bg-[#F6F7FA] border border-[#C9CEDB] text-xs font-semibold text-[#0A1230]"
                          >
                            <option value="center_admin">
                              {isRtl ? 'مدير المركز (صلاحية كاملة)' : 'Center Admin (Full + Sub-Users)'}
                            </option>
                            <option value="center_staff">
                              {isRtl ? 'موظف تشغيل' : 'Center Staff (Operations Only)'}
                            </option>
                          </select>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddUserForm(false)}
                          className="min-h-[36px] px-3 py-1.5 rounded-[10px] bg-[#F0F2F7] text-[#3D4466] font-bold cursor-pointer"
                        >
                          {isRtl ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                          type="submit"
                          disabled={savingNewUser}
                          className="min-h-[36px] px-4 py-1.5 rounded-[10px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold cursor-pointer"
                        >
                          {savingNewUser ? (isRtl ? 'جاري الإنشاء...' : 'Creating...') : isRtl ? 'حفظ الحساب' : 'Create Account'}
                        </button>
                      </div>
                    </form>
                  )}

                  {loadingUsers ? (
                    <SkeletonList rows={1} />
                  ) : centerUsers.length === 0 ? (
                    <p className="text-[11px] text-[#7A4D00] bg-[#FFF4DC] border border-[#F5DFA8] rounded-[12px] p-2.5">
                      {isRtl
                        ? 'لا توجد حسابات دخول مسجلة لهذا المركز بعد. أضف حساب مدير للمركز ليتمكن من تسجيل الدخول عبر بوابة المراكز.'
                        : 'No portal login accounts provisioned yet. Add a Center Admin account so this center can sign in at /center.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {centerUsers.map((usr) => (
                        <div
                          key={usr.id}
                          className="p-2.5 rounded-[12px] bg-white border border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span dir="ltr" className="font-mono font-bold text-[#0A1230]">
                              {usr.username}
                            </span>
                            <span className="text-[#5F6582] truncate">· {usr.displayName}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                usr.role === 'center_admin'
                                  ? 'bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF]'
                                  : 'bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF]'
                              }`}
                            >
                              {usr.role === 'center_admin'
                                ? isRtl
                                  ? 'مدير المركز'
                                  : 'Center Admin'
                                : isRtl
                                ? 'مستخدم'
                                : 'Sub-User'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteCenterUserByAdmin(usr)}
                            title={isRtl ? 'حذف المستخدم' : 'Remove user'}
                            className="p-1.5 rounded-lg bg-[#FDECEA] hover:bg-[#FAD4D0] text-[#B42318] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compliance Documents & Contact Person */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-1.5">
                    <span className="text-[10px] font-bold text-[#5F6582] uppercase tracking-wider block">
                      {isRtl ? 'المسؤول والأسطول المعلن' : 'Primary Contact & Fleet'}
                    </span>
                    <p className="font-bold text-[#0A1230]">{selectedCenter.contactPersonName}</p>
                    <p dir="ltr" className="font-mono text-[#3D4466] inline-block">{selectedCenter.contactPersonPhone}</p>
                    <p className="text-[11px] text-[#3D4466]">
                      {isRtl ? 'عدد المدربين المعلن:' : 'Declared Instructors:'}{' '}
                      <strong className="tabular-nums text-[#0A1230]">{selectedCenter.declaredInstructorsCount}</strong>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-1.5">
                    <span className="text-[10px] font-bold text-[#5F6582] uppercase tracking-wider block">
                      {isRtl ? 'المستندات الرسمية' : 'Verification Documents'}
                    </span>
                    <p className="text-[11px] text-[#3D4466]">
                      {isRtl ? 'سجل تجاري:' : 'Comm. Reg:'}{' '}
                      <strong dir="ltr" className="font-mono text-[#0A1230]">
                        {selectedCenter.documents?.commercialRegisterNumber || (isRtl ? 'غير متوفر' : 'N/A')}
                      </strong>
                    </p>
                    <p className="text-[11px] text-[#3D4466]">
                      {isRtl ? 'بطاقة ضريبية:' : 'Tax Card:'}{' '}
                      <strong dir="ltr" className="font-mono text-[#0A1230]">
                        {selectedCenter.documents?.taxCardNumber || (isRtl ? 'غير متوفر' : 'N/A')}
                      </strong>
                    </p>
                    <p className="text-[11px] text-[#3D4466]">
                      {isRtl ? 'ترخيص المرور:' : 'Moroor Permit:'}{' '}
                      <strong dir="ltr" className="font-mono text-[#0A1230]">
                        {selectedCenter.documents?.moroorPermitNumber || (isRtl ? 'غير متوفر' : 'N/A')}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Partner Pricing, Commission & Agreement Terms */}
                <form onSubmit={handleSaveAgreementOnly} className="p-4 rounded-[16px] bg-[#EBF0FF]/50 border border-[#D6E0FF] space-y-3 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="font-bold text-[#0A1230] flex items-center gap-1.5">
                      <Percent className="w-4 h-4 text-[#0044FC]" />
                      <span>{isRtl ? 'تسعير المركز، نسبة الإدارة، واتفاقية الشراكة' : 'Center Price, Admin % Markup & Partner Agreement'}</span>
                    </h4>
                    <span className="px-2.5 py-1 rounded-[10px] bg-[#E6F6EE] border border-[#A6E2C4] text-[#0B8A4E] font-mono tabular-nums font-extrabold text-[11px]">
                      {isRtl ? 'سعر العميل المحسوب:' : 'Customer Price:'}{' '}
                      {calculateCustomerPrice(Number(basePriceEgp) || 0, (Number(commissionPct) || 0) / 100).toLocaleString()}{' '}
                      {isRtl ? 'ج.م' : 'EGP'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[#3D4466] font-semibold mb-1">
                        {isRtl ? 'السعر المرجعي (10 ساعات):' : 'Base Reference (10h EGP):'}
                      </label>
                      <input
                        type="number"
                        min={500}
                        step={50}
                        value={basePriceEgp}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBasePriceEgp(val);
                          const num = Math.max(0, Number(val) || 0);
                          const rate = (Number(commissionPct) || 0) / 100;
                          setSelectedPackagePricing((prev) => ({
                            ...prev,
                            '10h': {
                              ...(prev['10h'] || { packageId: '10h', hours: 10, title: '10 Hours Package', titleAr: 'باقة 10 ساعات' }),
                              basePriceEgp: num,
                              customerPriceEgp: calculateCustomerPrice(num, rate),
                            },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[#3D4466] font-semibold mb-1">
                        {isRtl ? 'نسبة الإدارة (%):' : 'Admin Percentage (%):'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={commissionPct}
                        onChange={(e) => {
                          const pctVal = e.target.value;
                          setCommissionPct(pctVal);
                          const rate = Math.max(0, Number(pctVal) || 0) / 100;
                          setSelectedPackagePricing((prev) => {
                            const updated: Record<string, CenterPackagePriceConfig> = {};
                            for (const [k, v] of Object.entries(prev)) {
                              updated[k] = {
                                ...v,
                                customerPriceEgp: calculateCustomerPrice(v.basePriceEgp, rate),
                              };
                            }
                            return updated;
                          });
                        }}
                        className="w-full px-3 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[#3D4466] font-semibold mb-1">
                        {isRtl ? 'السعر النهائي للعميل (10 س):' : 'Customer 10h Amount (Auto):'}
                      </label>
                      <div className="w-full px-3 py-2 rounded-[14px] bg-[#E6F6EE] border border-[#A6E2C4] font-mono tabular-nums font-black text-xs text-[#0B8A4E]">
                        {calculateCustomerPrice(Number(basePriceEgp) || 0, (Number(commissionPct) || 0) / 100).toLocaleString()}{' '}
                        {isRtl ? 'ج.م' : 'EGP'}
                      </div>
                    </div>
                  </div>

                  {/* Per-Package Tiers Pricing Grid (10h / 20h / 30h+) */}
                  <div className="p-3 rounded-[16px] bg-white border border-[#D6E0FF] space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <span className="font-bold text-[11px] text-[#0A1230]">
                        {isRtl ? 'تسعير باقات المركز حسب عدد الحصص (وضع سعر المركز):' : 'Center Per-Package Tiers (Center Value Mode):'}
                      </span>
                      <span className="text-[10px] text-[#5F6582]">
                        {isRtl ? 'تُطبق فقط على مدربي المركز' : 'Applied exclusively to center drivers'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {packageTiers.map((h) => {
                        const tierKey = `${h}h`;
                        const tierEntry = selectedPackagePricing[tierKey];
                        const rate = (Number(commissionPct) || 0) / 100;
                        const tierBase = tierEntry?.basePriceEgp ?? Math.round(((Number(basePriceEgp) || 3000) * h) / 10);
                        const tierCust = calculateCustomerPrice(tierBase, rate);
                        return (
                          <div key={tierKey} className="p-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-extrabold text-[#0A1230]">
                                {isRtl ? `باقة ${h} ساعة` : `${h} Hours Pkg`}
                              </span>
                              <span className="font-mono tabular-nums font-bold text-[#0B8A4E]">
                                → {tierCust.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                              </span>
                            </div>
                            <input
                              type="number"
                              min={500}
                              step={50}
                              data-testid={`center-tier-base-${tierKey}`}
                              value={tierBase}
                              onChange={(e) => {
                                const newBase = Math.max(0, Number(e.target.value) || 0);
                                if (h === 10) setBasePriceEgp(String(newBase));
                                setSelectedPackagePricing((prev) => ({
                                  ...prev,
                                  [tierKey]: {
                                    packageId: tierKey,
                                    hours: h,
                                    title: `${h} Hours Package`,
                                    titleAr: `باقة ${h} ساعة تدريبية`,
                                    basePriceEgp: newBase,
                                    customerPriceEgp: calculateCustomerPrice(newBase, rate),
                                  },
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 rounded-[10px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Center Default Session Duration */}
                  <div className="p-3 rounded-[16px] bg-white border border-[#D6E0FF] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-bold text-[11px] text-[#0A1230] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                        <span>{isRtl ? 'مدة الحصة الافتراضية للمركز:' : 'Center Default Lesson Duration:'}</span>
                      </span>
                      <span className="font-mono font-bold text-[11px] text-[#0044FC]">
                        {formatSessionDurationLabel(selectedCenterSessionDuration, isRtl)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {SESSION_DURATION_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSelectedCenterSessionDuration(preset)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-[10px] border text-[11px] font-bold cursor-pointer ${
                            selectedCenterSessionDuration === preset
                              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                              : 'bg-[#F6F7FA] border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                          }`}
                        >
                          {formatSessionDurationLabel(preset, isRtl, true)}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={15}
                        max={240}
                        step={5}
                        value={selectedCenterSessionDuration}
                        onChange={(e) =>
                          setSelectedCenterSessionDuration(
                            normalizeSessionDurationMinutes(Number(e.target.value), 120)
                          )
                        }
                        className="w-20 min-h-[34px] px-2 py-1 rounded-[10px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-[11px] text-center ms-auto"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[#3D4466] font-semibold mb-1">
                      {isRtl ? 'شروط اتفاقية الشراكة:' : 'Partner Agreement Terms:'}
                    </label>
                    <input
                      type="text"
                      value={agreementTerms}
                      onChange={(e) => setAgreementTerms(e.target.value)}
                      className="w-full px-3 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-[#0A1230] text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>

                  <LogoUploadField
                    label={isRtl ? 'شعار المركز (رابط أو رفع صورة):' : 'Center Logo (URL or Upload Image):'}
                    value={selectedCenterLogoUrl}
                    onChange={setSelectedCenterLogoUrl}
                    presets={[]}
                    isRtl={isRtl}
                  />

                  <LocationPointsEditor
                    compact
                    title={isRtl ? 'موقع المركز على خرائط جوجل ونقاط التجمع للطلاب' : 'Center Google Maps Pin & Student Pickup Points'}
                    entityName={(isRtl ? selectedCenter.nameAr : selectedCenter.name) || 'Training Center'}
                    locationArea={selectedCenter.locationArea}
                    address={selectedCenterAddress}
                    addressAr={selectedCenterAddressAr}
                    coordinates={selectedCenterCoordinates}
                    points={selectedCenterPoints}
                    onChangeAddress={(addr, addrAr) => {
                      setSelectedCenterAddress(addr);
                      if (addrAr !== undefined) setSelectedCenterAddressAr(addrAr);
                    }}
                    onChangeCoordinates={setSelectedCenterCoordinates}
                    onChangePoints={setSelectedCenterPoints}
                    isRtl={isRtl}
                    showArabicAddress
                  />

                  <div>
                    <label className="block text-[#3D4466] font-semibold mb-1">
                      {isRtl ? 'ملاحظات الإدارة للمركز:' : 'Admin Review Note:'}
                    </label>
                    <input
                      type="text"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder={isRtl ? 'سبب الطلب أو ملاحظات التفعيل...' : 'Verification notes or missing doc reason...'}
                      className="w-full px-3 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-[#0A1230] text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D6E0FF]">
                    {selectedCenter.status === 'approved' ? (
                      <button
                        type="button"
                        disabled={savingAdminAction}
                        data-testid={`admin-toggle-center-status-${selectedCenter.id}`}
                        onClick={() => handleUpdateCenterStatus('suspended')}
                        className="px-4 py-2 min-h-[38px] rounded-[14px] bg-[#B42318] hover:bg-[#911C13] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs yd-press"
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>
                          {isRtl
                            ? 'تعطيل المركز وإيقاف جميع مدربيه'
                            : 'Set Center & All Drivers Inactive'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={savingAdminAction}
                        data-testid={`admin-toggle-center-status-${selectedCenter.id}`}
                        onClick={() => handleUpdateCenterStatus('approved')}
                        className="px-4 py-2 min-h-[38px] rounded-[14px] bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs yd-press"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {isRtl
                            ? 'تفعيل المركز وجميع مدربيه'
                            : 'Activate Center & All Drivers'}
                        </span>
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={savingAdminAction}
                      className="ms-auto px-4 py-2 min-h-[38px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
                    >
                      {isRtl ? 'حفظ التسعير والاتفاقية' : 'Save Pricing & Agreement'}
                    </button>
                  </div>
                </form>

                {/* Center Drivers Roster Control (Drevo Admin Exclusive) */}
                <div className="space-y-3 pt-2 border-t border-[#E4E7EF]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-[#0A1230] flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#0044FC]" />
                        <span>
                          {isRtl ? 'مدربو هذا المركز' : 'Center Instructor Roster'} ({centerDrivers.length})
                        </span>
                      </h4>
                      <p className="text-[11px] text-[#5F6582]">
                        {isRtl
                          ? 'تتم مزامنة أي مدرب يضيفه المركز من بوابتهم الخارجية مباشرة هنا.'
                          : 'Synced live across Admin Portal and the center’s external portal (/center).'}
                      </p>
                    </div>

                    <button
                      type="button"
                      data-testid={`admin-add-center-driver-${selectedCenter.id}`}
                      onClick={openAdminAddDriverModal}
                      className="px-3.5 py-2 min-h-[38px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'إضافة مدرب للمركز' : 'Add Instructor to Center'}</span>
                    </button>
                  </div>

                  {loadingDrivers ? (
                    <SkeletonList rows={2} />
                  ) : centerDrivers.length === 0 ? (
                    <div className="p-5 rounded-[16px] bg-[#F6F7FA] border border-dashed border-[#C9CEDB] text-center space-y-2.5 text-xs text-[#5F6582]">
                      <p>
                        {isRtl
                          ? 'لم تقم إدارة دريفو بإضافة مدربين لهذا المركز بعد.'
                          : 'No instructors have been added to this center by Drevo yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={openAdminAddDriverModal}
                        className="px-3.5 py-2 min-h-[36px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'إضافة أول مدرب للمركز' : 'Add First Instructor'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {centerDrivers.map((drv) => (
                        <div
                          key={drv.id}
                          className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <Avatar src={drv.avatar} name={isRtl ? drv.nameAr || drv.name : drv.name} size="sm" />
                            <div>
                              <span className="font-bold text-[#0A1230] block">
                                {isRtl ? drv.nameAr || drv.name : drv.name}
                              </span>
                              <span className="text-[11px] text-[#3D4466] tabular-nums block">
                                {drv.vehicleModel} ·{' '}
                                {isRtl
                                  ? drv.transmission === 'automatic'
                                    ? 'أوتوماتيك'
                                    : drv.transmission === 'manual'
                                    ? 'مانيوال'
                                    : 'كلاهما'
                                  : drv.transmission}{' '}
                                · {drv.hourlyRateEgp} {isRtl ? 'ج.م/س' : 'EGP/h'}
                              </span>
                              <span className="text-[10px] font-mono text-[#5F6582] flex items-center gap-1.5 flex-wrap tabular-nums">
                                <span dir="ltr">{drv.phone}</span>
                                <span>· {(drv.availableSlots || []).filter((s) => !s.isBooked).length} {isRtl ? 'مواعيد متاحة' : 'open slots'}</span>
                                <span>· {isRtl ? drv.locationAreaAr || drv.locationArea : drv.locationArea}</span>
                                <span className="inline-flex items-center gap-0.5 text-[#0B8A4E]">
                                  <ImageIcon className="w-3 h-3" /> {(drv.imageUrls?.length || drv.galleryPhotos?.length || 0)}
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-[#0044FC]">
                                  <Film className="w-3 h-3" /> {(drv.videoReels?.length || drv.videoLinks?.length || 0)}
                                </span>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openAdminEditDriverModal(drv)}
                              className="px-3 py-1.5 min-h-[34px] rounded-[12px] bg-white border border-[#E4E7EF] hover:bg-[#F0F2F7] text-[#0A1230] font-bold text-[11px] flex items-center gap-1 cursor-pointer yd-press"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>{isRtl ? 'تعديل' : 'Edit'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleCenterDriver(drv)}
                              className={`px-3 py-1.5 min-h-[34px] rounded-[12px] border font-bold text-[11px] cursor-pointer yd-press ${
                                drv.status === 'active'
                                  ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E] hover:bg-[#FDECEA] hover:border-[#F5C2C0] hover:text-[#B42318]'
                                  : 'bg-[#F0F2F7] border-[#E4E7EF] text-[#3D4466] hover:bg-[#0B8A4E] hover:border-[#0B8A4E] hover:text-white'
                              }`}
                            >
                              {drv.status === 'active'
                                ? isRtl
                                  ? 'نشط (تعليق)'
                                  : 'Active (Suspend)'
                                : isRtl
                                ? 'موقوف (تفعيل)'
                                : 'Suspended (Activate)'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-10 bg-white border border-dashed border-[#C9CEDB] rounded-[20px] yd-card-subtle text-center text-xs text-[#5F6582]">
                {isRtl ? 'اختر مركز تدريب لعرض التفاصيل' : 'Select a training center to inspect details.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: INCOMING & OUTGOING CENTER REQUESTS MONITOR + WHATSAPP ESCALATION */}
      {subTab === 'requests' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-2">
                <Inbox className="w-4 h-4 text-[#0044FC]" />
                <span>{isRtl ? 'مراقبة طلبات التدريب والتصعيد التلقائي بالواتساب' : 'All Drive Requests & Automatic WhatsApp SLA Monitor'}</span>
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-[#5F6582]">
                {isRtl ? `المهلة التلقائية: ${platformSettings?.centerSlaSeconds ?? 120}ث` : `Auto-WhatsApp SLA: ${platformSettings?.centerSlaSeconds ?? 120}s`}
              </span>
            </div>

            {centerRequests.length === 0 ? (
              <div className="p-8 text-center bg-[#F6F7FA] border border-dashed border-[#C9CEDB] rounded-[16px] text-xs text-[#5F6582]">
                {isRtl ? 'لا توجد طلبات مراكز مسجلة حتى الآن.' : 'No training center requests created yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[#F6F7FA] text-[#5F6582] border-b border-[#E4E7EF] text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3">{isRtl ? 'المعرف' : 'ID'}</th>
                      <th className="py-2.5 px-3">{isRtl ? 'المركز / هاتف المسؤول' : 'Center & Contact Phone'}</th>
                      <th className="py-2.5 px-3">{isRtl ? 'المتدرب' : 'Student'}</th>
                      <th className="py-2.5 px-3">{isRtl ? 'الحصص' : 'Sessions'}</th>
                      <th className="py-2.5 px-3">{isRtl ? 'الحالة' : 'Status'}</th>
                      <th className="py-2.5 px-3">{isRtl ? 'تصعيد الواتساب' : 'WhatsApp SLA'}</th>
                      <th className="py-2.5 px-3 text-end">{isRtl ? 'القيمة' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EF]">
                    {centerRequests.map((r) => {
                      const parentCenter = trainingCenters.find((c) => c.id === r.centerId);
                      const targetPhone = r.whatsappTargetPhone || parentCenter?.contactPersonPhone || parentCenter?.phone;
                      const doneSessions = r.completedSessions ?? 0;
                      const totalSessions = r.totalSessions ?? 5;
                      const reqStatusLabelAr: Record<string, string> = {
                        pending: 'قيد الانتظار',
                        accepted: 'مقبول',
                        awaiting_driver_selection: 'بانتظار ترشيح المدربين',
                        driver_proposed: 'تم ترشيح المدربين',
                        confirmed: 'مؤكد',
                        completed: 'مكتمل',
                        rejected: 'مرفوض',
                        cancelled: 'ملغي',
                        claimed_by_other: 'تم حجزه بواسطة شريك آخر',
                      };
                      return (
                        <tr key={r.id} className="hover:bg-[#F6F7FA]">
                          <td dir="ltr" className="py-3 px-3 font-mono font-bold text-[#0A1230]">{r.id}</td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-[#0044FC] block">{isRtl ? r.centerNameAr : r.centerName}</span>
                            {targetPhone && (
                              <span dir="ltr" className="text-[10px] font-mono text-[#5F6582]">{targetPhone}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-[#0A1230]">
                            <span className="font-semibold block">{r.studentName}</span>
                            <span className="text-[10px] text-[#5F6582]">
                              {isRtl ? r.locationAreaAr || r.locationArea : r.locationArea}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums font-bold text-[#3D4466]">
                            {doneSessions} / {totalSessions}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F0F2F7] border border-[#E4E7EF] text-[#3D4466] text-[10px] font-bold">
                              {isRtl ? reqStatusLabelAr[r.status] || r.status : r.status}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {r.whatsappEscalatedAt ? (
                                <span className="px-2 py-0.5 rounded-md bg-[#E6F6EE] border border-[#A6E2C4] text-[#0B8A4E] text-[10px] font-bold">
                                  {isRtl ? '✓ أُرسل واتساب' : `✓ Sent (${r.whatsappStatus || 'logged'})`}
                                </span>
                              ) : r.status === 'pending' ? (
                                <span className="px-2 py-0.5 rounded-md bg-[#FFF4DC] border border-[#F5DFA8] text-[#7A4D00] text-[10px] font-bold">
                                  {isRtl ? 'بانتظار رد المركز' : 'Pending SLA'}
                                </span>
                              ) : (
                                <span className="text-[10px] text-[#5F6582]">—</span>
                              )}

                              {r.whatsappLink && (
                                <a
                                  href={r.whatsappLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-0.5 rounded-md bg-[#E6F6EE] hover:bg-[#D1EFE0] text-[#0B8A4E] border border-[#A6E2C4] text-[10px] font-bold inline-flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>{isRtl ? 'واتساب' : 'wa.me'}</span>
                                </a>
                              )}

                              {r.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={escalatingRequestId === r.id}
                                  onClick={() => handleManualWhatsappEscalate(r.id)}
                                  className="px-2.5 py-1 min-h-[30px] rounded-[10px] bg-[#0B8A4E] hover:bg-[#08703E] disabled:opacity-50 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer yd-press"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>{isRtl ? 'إرسال واتساب الآن' : 'Escalate WhatsApp'}</span>
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-end font-mono tabular-nums font-bold text-[#0A1230]">
                            {r.amountEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* WhatsApp Escalation Audit Logs */}
          <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#0B8A4E]" />
                <span>{isRtl ? 'سجل رسائل الواتساب المرسلة لمسؤولي المراكز' : 'WhatsApp Outbound Escalation Logs'}</span>
              </h3>
              <span className="font-mono tabular-nums text-xs text-[#5F6582]">
                {whatsappLogs.length} {isRtl ? 'سجل' : 'logs'}
              </span>
            </div>

            {whatsappLogs.length === 0 ? (
              <div className="p-5 rounded-[16px] bg-[#F6F7FA] border border-dashed border-[#C9CEDB] text-center text-xs text-[#5F6582]">
                {isRtl
                  ? 'لم يتم إرسال أي رسائل تصعيد عبر الواتساب بعد.'
                  : 'No WhatsApp escalation alerts dispatched yet.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {whatsappLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] text-xs flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-[#0A1230]">{log.requestId}</span>
                        <span dir="ltr" className="font-mono text-[#0B8A4E] font-bold">{log.phone}</span>
                        <span className="px-2 py-0.5 rounded bg-[#E6F6EE] border border-[#A6E2C4] text-[#0B8A4E] text-[10px] font-bold">
                          {isRtl
                            ? log.deliveryMode === 'live_twilio_whatsapp'
                              ? 'إرسال مباشر عبر واتساب'
                              : 'رابط واتساب تجريبي'
                            : log.deliveryMode}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#3D4466] break-words">{log.messagePreview}</p>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span className="text-[10px] font-mono tabular-nums text-[#5F6582]">{formatWhen(log.createdAt, isRtl)}</span>
                      {log.whatsappLink && (
                        <a
                          href={log.whatsappLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 min-h-[28px] rounded-[10px] bg-[#0B8A4E] hover:bg-[#08703E] text-white text-[10px] font-bold inline-flex items-center gap-1 yd-press"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{isRtl ? 'فتح واتساب' : 'Open WhatsApp'}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: PARTNER PERFORMANCE & ACCEPTANCE/REJECTION COMPARISON */}
      {subTab === 'comparison' && (
        <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-3">
          <h3 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#0044FC]" />
            <span>{isRtl ? 'مقارنة أداء المراكز ونسب القبول والرفض' : 'Center Performance & Acceptance Comparison'}</span>
          </h3>

          {trainingCenters.length === 0 ? (
            <div className="p-8 text-center bg-[#F6F7FA] border border-dashed border-[#C9CEDB] rounded-[16px] text-xs text-[#5F6582]">
              {isRtl ? 'لا توجد بيانات مراكز للمقارنة بعد.' : 'No partner centers to compare yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-xs text-start">
                <thead className="bg-[#F6F7FA] text-[#5F6582] border-b border-[#E4E7EF] text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3">{isRtl ? 'المركز' : 'Center'}</th>
                    <th className="py-2.5 px-3 text-center">{isRtl ? 'المدربون' : 'Drivers'}</th>
                    <th className="py-2.5 px-3 text-center">{isRtl ? 'الطلبات' : 'Requests'}</th>
                    <th className="py-2.5 px-3 text-center">{isRtl ? 'معدل القبول' : 'Accept Rate'}</th>
                    <th className="py-2.5 px-3 text-center">{isRtl ? 'معدل الرفض' : 'Reject Rate'}</th>
                    <th className="py-2.5 px-3 text-center">{isRtl ? 'مؤكدة / مكتملة' : 'Confirmed / Done'}</th>
                    <th className="py-2.5 px-3 text-center">{isRtl ? 'العمولة' : 'Commission'}</th>
                    <th className="py-2.5 px-3 text-end">{isRtl ? 'الإيرادات' : 'Gross GMV'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EF]">
                  {trainingCenters.map((c) => {
                    const total = c.requestsCount || 0;
                    const acceptRate = total > 0 ? Math.round(((c.acceptedCount || 0) / total) * 100) : 0;
                    const rejectRate = total > 0 ? Math.round(((c.rejectedCount || 0) / total) * 100) : 0;
                    return (
                      <tr key={c.id} className="hover:bg-[#F6F7FA]">
                        <td className="py-3 px-3 font-bold text-[#0A1230]">
                          {isRtl ? c.nameAr : c.name}
                          <span dir="ltr" className="block text-[10px] font-mono text-[#0044FC]">{c.orgCode}</span>
                        </td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-[#0A1230]">
                          {c.activeDriversCount || 0}/{c.driversCount || 0}
                        </td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-[#3D4466]">{total}</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-[#0B8A4E]">{acceptRate}%</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-[#B42318]">{rejectRate}%</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-[#3D4466]">
                          {(c.confirmedCount || 0) + (c.completedCount || 0)}
                        </td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-[#3D4466]">
                          {Math.round((c.commissionRate ?? 0.15) * 100)}%
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums font-extrabold text-[#0A1230]">
                          {(c.totalRevenueEgp || 0).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ADMIN MODAL: ADD / ASSIGN / EDIT CENTER INSTRUCTOR */}
      {showDriverModal && selectedCenter && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/55 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveAdminCenterDriver}
            className="w-full max-w-lg bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow max-h-[90vh] overflow-y-auto space-y-4 yd-sheet sm:yd-fade"
          >
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto -mt-1 mb-1 sm:hidden" />
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E4E7EF]">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#0044FC]" />
                  <span>
                    {editingDriver
                      ? isRtl
                        ? `تعديل بيانات مدرب المركز (${selectedCenter.nameAr})`
                        : `Edit Instructor — ${selectedCenter.name}`
                      : isRtl
                      ? `إضافة مدرب إلى مركز ${selectedCenter.nameAr}`
                      : `Add Instructor to ${selectedCenter.name}`}
                  </span>
                </h3>
                <p className="text-[11px] text-[#5F6582]">
                  {isRtl
                    ? 'يتم ربط المدرب رسمياً بالمركز ومزامنته مباشرة مع بوابة المركز وتطبيق المتدربين.'
                    : 'Assigns or updates this instructor on the center roster and syncs live with the center portal.'}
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

            {!editingDriver && (
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#E9ECF3] rounded-[14px] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDriverModalMode('create')}
                  className={`py-2 min-h-[36px] rounded-[10px] cursor-pointer transition-all yd-press ${
                    driverModalMode === 'create'
                      ? 'bg-white text-[#0044FC] shadow-xs'
                      : 'text-[#5F6582] hover:text-[#0A1230]'
                  }`}
                >
                  {isRtl ? 'إنشاء مدرب جديد للمركز' : 'Create New Instructor'}
                </button>
                <button
                  type="button"
                  onClick={() => setDriverModalMode('assign')}
                  className={`py-2 min-h-[36px] rounded-[10px] cursor-pointer transition-all yd-press ${
                    driverModalMode === 'assign'
                      ? 'bg-white text-[#0044FC] shadow-xs'
                      : 'text-[#5F6582] hover:text-[#0A1230]'
                  }`}
                >
                  {isRtl ? 'تعيين مدرب حالي من دريفو' : 'Assign Existing Instructor'}
                </button>
              </div>
            )}

            {driverModalError && <ErrorBanner message={driverModalError} />}

            {!editingDriver && driverModalMode === 'assign' ? (
              <div className="space-y-3 text-xs">
                {assignableInstructors.length === 0 ? (
                  <div className="p-4 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] text-[#3D4466] text-center">
                    {isRtl
                      ? 'لا يوجد مدربون مستقلون متاحون للتعيين حالياً. استخدم "إنشاء مدرب جديد للمركز".'
                      : 'No unassigned independent instructors available. Switch to "Create New Instructor".'}
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1.5">
                      {isRtl ? 'اختر مدرباً من دريفو لتعيينه لهذا المركز:' : 'Select Instructor to Assign:'}
                    </label>
                    <select
                      value={selectedExistingInstructorId}
                      onChange={(e) => setSelectedExistingInstructorId(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] font-semibold text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    >
                      {assignableInstructors.map((ins) => (
                        <option key={ins.id} value={ins.id}>
                          {isRtl ? ins.nameAr || ins.name : ins.name} — {ins.vehicleModel} ({ins.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1">
                      {isRtl ? 'اسم المدرب (بالإنجليزية) *' : 'Driver Name (EN) *'}
                    </label>
                    <input
                      type="text"
                      value={driverForm.name}
                      onChange={(e) => setDriverForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder={isRtl ? 'كابتن مصطفى عادل' : 'Capt. Mostafa Adel'}
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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
                      placeholder="كابتن مصطفى عادل"
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1">
                      {isRtl ? 'رقم الهاتف *' : 'Phone Number *'}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={driverForm.phone}
                      onChange={(e) => setDriverForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="+20 100 123 4567"
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    >
                      <option value="automatic">{isRtl ? 'أوتوماتيك' : 'Automatic'}</option>
                      <option value="manual">{isRtl ? 'مانيوال' : 'Manual'}</option>
                      <option value="both">{isRtl ? 'كلاهما' : 'Both'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1">
                      {isRtl ? 'منطقة التدريب (نفس مناطق المتدرب)' : 'Teaching Area (Matches Student)'}
                    </label>
                    <select
                      value={driverForm.locationArea}
                      onChange={(e) => setDriverForm((f) => ({ ...f, locationArea: e.target.value }))}
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] cursor-pointer focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1">
                      {isRtl ? 'النوع' : 'Coach Gender'}
                    </label>
                    <select
                      value={driverForm.gender}
                      onChange={(e) =>
                        setDriverForm((f) => ({ ...f, gender: e.target.value as Gender }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                    >
                      <option value="male">{isRtl ? 'مدرب (ذكر)' : 'Male Coach'}</option>
                      <option value="female">{isRtl ? 'مدربة (أنثى)' : 'Female Coach'}</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <LogoUploadField
                      label={isRtl ? 'صورة / لوجو المدرب (رابط أو رفع صورة)' : 'Driver Logo / Avatar (URL or Upload Image)'}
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
                    className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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

                {/* Driver Session Duration */}
                <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#0A1230] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                      <span>{isRtl ? 'مدة الحصة لهذا المدرب:' : 'Driver Lesson Duration:'}</span>
                    </span>
                    <span className="font-mono font-bold text-[11px] text-[#0044FC]">
                      {formatSessionDurationLabel(driverForm.sessionDurationMinutes, isRtl)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SESSION_DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDriverForm((f) => ({ ...f, sessionDurationMinutes: preset }))}
                        className={`min-h-[34px] px-2.5 py-1 rounded-[10px] border text-[11px] font-bold cursor-pointer ${
                          driverForm.sessionDurationMinutes === preset
                            ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                            : 'bg-white border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                        }`}
                      >
                        {formatSessionDurationLabel(preset, isRtl, true)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Working Hours / Shifts Selection */}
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
                          className={`p-2 rounded-[14px] border text-start transition-all cursor-pointer yd-press ${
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
              </>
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
                disabled={savingDriver || (!editingDriver && driverModalMode === 'assign' && assignableInstructors.length === 0)}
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
                  : driverModalMode === 'assign'
                  ? isRtl
                    ? 'تعيين المدرب للمركز'
                    : 'Assign Instructor'
                  : isRtl
                  ? 'إضافة وتفعيل المدرب'
                  : 'Add Vetted Instructor'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Direct Create Training Center Modal */}
      {showCreateCenterModal && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          data-testid="admin-create-center-modal"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/55 backdrop-blur-xs overflow-y-auto"
        >
          <form
            onSubmit={handleCreateCenterByAdmin}
            className="w-full max-w-xl bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow space-y-4 my-auto yd-sheet sm:yd-fade"
          >
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto -mt-1 mb-1 sm:hidden" />
            <div className="flex items-center justify-between border-b border-[#E4E7EF] pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#0044FC]" />
                  <span>{isRtl ? 'إضافة مركز تدريب جديد' : 'Add New Training Center'}</span>
                </h3>
                <p className="text-[11px] text-[#5F6582] mt-0.5">
                  {isRtl
                    ? 'سجّل بيانات المركز وأنشئ حساب لوحة التحكم الخاصة به فورياً، ثم أضف مدربيه من هنا.'
                    : 'Register partner school details to provision its Center Dashboard immediately, then assign instructors.'}
                </p>
              </div>
              <button
                type="button"
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                onClick={() => setShowCreateCenterModal(false)}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] hover:bg-[#E4E7EF] flex items-center justify-center cursor-pointer yd-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createCenterError && <ErrorBanner message={createCenterError} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'اسم المركز (بالإنجليزية) *' : 'Center Name (EN) *'}
                </label>
                <input
                  type="text"
                  required
                  value={centerForm.name}
                  onChange={(e) => setCenterForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={isRtl ? 'أكاديمية القاهرة لتعليم القيادة' : 'Cairo Pro Driving Academy'}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'اسم المركز (بالعربية)' : 'Center Name (AR)'}
                </label>
                <input
                  type="text"
                  value={centerForm.nameAr}
                  onChange={(e) => setCenterForm((f) => ({ ...f, nameAr: e.target.value }))}
                  placeholder="أكاديمية القاهرة لتعليم القيادة"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'هاتف المركز الرسمي *' : 'Business Phone *'}
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={centerForm.phone}
                  onChange={(e) => setCenterForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+20 100 555 0190"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'البريد الإلكتروني' : 'Business Email'}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={centerForm.email}
                  onChange={(e) => setCenterForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="contact@academy.eg"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'اسم المسؤول الإداري' : 'Contact Person Name'}
                </label>
                <input
                  type="text"
                  value={centerForm.contactPersonName}
                  onChange={(e) => setCenterForm((f) => ({ ...f, contactPersonName: e.target.value }))}
                  placeholder={isRtl ? 'حسام الدين' : 'Hossam El-Din'}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'هاتف المسؤول' : 'Contact Person Phone'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={centerForm.contactPersonPhone}
                  onChange={(e) => setCenterForm((f) => ({ ...f, contactPersonPhone: e.target.value }))}
                  placeholder="+20 102 333 4411"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div className="sm:col-span-2">
                <LogoUploadField
                  label={isRtl ? 'شعار المركز (رابط أو رفع صورة)' : 'Center Logo (URL or Upload Image)'}
                  value={centerForm.logoUrl}
                  onChange={(val) => setCenterForm((f) => ({ ...f, logoUrl: val }))}
                  presets={[]}
                  isRtl={isRtl}
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'المنطقة / النطاق (نفس مناطق المتدرب)' : 'Region / Location Area'}
                </label>
                <select
                  value={centerForm.locationArea}
                  onChange={(e) => setCenterForm((f) => ({ ...f, locationArea: e.target.value }))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] cursor-pointer focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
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
                    {isRtl ? 'مدة الحصة الافتراضية' : 'Default Lesson Duration'}
                  </label>
                  <select
                    value={centerForm.sessionDurationMinutes}
                    onChange={(e) =>
                      setCenterForm((f) => ({
                        ...f,
                        sessionDurationMinutes: normalizeSessionDurationMinutes(Number(e.target.value), 120),
                      }))
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-semibold cursor-pointer focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                  >
                    {SESSION_DURATION_PRESETS.map((preset) => (
                      <option key={preset} value={preset}>
                        {formatSessionDurationLabel(preset, isRtl)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                <LocationPointsEditor
                  compact
                  title={isRtl ? 'تحديد موقع المركز ونقاط التجمع على خرائط جوجل' : 'Pin Center Location & Pickup Points on Google Maps'}
                  entityName={(isRtl ? centerForm.nameAr : centerForm.name) || 'New Training Center'}
                  locationArea={centerForm.locationArea}
                  address={centerForm.address}
                  coordinates={centerForm.coordinates}
                  points={centerForm.points}
                  onChangeAddress={(address) => setCenterForm((f) => ({ ...f, address }))}
                  onChangeCoordinates={(coordinates) => setCenterForm((f) => ({ ...f, coordinates }))}
                  onChangePoints={(points) => setCenterForm((f) => ({ ...f, points }))}
                  isRtl={isRtl}
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'سعر المركز الأساسي 10 س (ج.م) *' : 'Center Base 10h Price (EGP) *'}
                </label>
                <input
                  type="number"
                  min={500}
                  step={50}
                  value={centerForm.basePriceEgp}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCenterForm((f) => ({ ...f, basePriceEgp: val }));
                    const num = Math.max(0, Number(val) || 0);
                    const rate = (Number(centerForm.commissionPct) || 0) / 100;
                    setCreatePackagePricing((prev) => ({
                      ...prev,
                      '10h': {
                        ...(prev['10h'] || { packageId: '10h', hours: 10, title: '10 Hours Package', titleAr: 'باقة 10 ساعات' }),
                        basePriceEgp: num,
                        customerPriceEgp: calculateCustomerPrice(num, rate),
                      },
                    }));
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'نسبة الإدارة (%) *' : 'Admin Percentage (%) *'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={centerForm.commissionPct}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCenterForm((f) => ({ ...f, commissionPct: val }));
                    const rate = Math.max(0, Number(val) || 0) / 100;
                    setCreatePackagePricing((prev) => {
                      const updated: Record<string, CenterPackagePriceConfig> = {};
                      for (const [k, v] of Object.entries(prev)) {
                        updated[k] = {
                          ...v,
                          customerPriceEgp: calculateCustomerPrice(v.basePriceEgp, rate),
                        };
                      }
                      return updated;
                    });
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'السعر المعروض للعميل (10 س)' : 'Customer 10h Display (Auto)'}
                </label>
                <div className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#E6F6EE] border border-[#A6E2C4] font-mono tabular-nums font-black text-[#0B8A4E] flex items-center">
                  {calculateCustomerPrice(
                    Number(centerForm.basePriceEgp) || 0,
                    (Number(centerForm.commissionPct) || 0) / 100
                  ).toLocaleString()}{' '}
                  {isRtl ? 'ج.م' : 'EGP'}
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'حالة التفعيل' : 'Activation Status'}
                </label>
                <div className="w-full min-h-[44px] px-3 py-2 rounded-[14px] bg-[#E6F6EE] border border-[#A6E2C4] font-bold text-[#0B8A4E] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                  <span>{isRtl ? 'اعتماد وتفعيل تلقائي فوراً' : 'Auto-Approved Immediately'}</span>
                </div>
              </div>

              <div className="sm:col-span-2 p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#D6E0FF] space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <span className="font-bold text-[#0A1230] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[#0044FC]" />
                    <span>
                      {isRtl
                        ? 'بيانات حساب مدير المركز (للدخول عبر بوابة المراكز) *'
                        : 'Center Admin Account (External /center Login) *'}
                    </span>
                  </span>
                  <span className="text-[10px] text-[#5F6582]">
                    {isRtl ? 'يمكن لمدير المركز لاحقاً إنشاء مستخدمين فرعيين' : 'Can later create sub-users'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1">
                      {isRtl ? 'اسم المستخدم *' : 'Username *'}
                    </label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      data-testid="create-center-admin-username"
                      value={centerForm.adminUsername}
                      onChange={(e) => setCenterForm((f) => ({ ...f, adminUsername: e.target.value }))}
                      placeholder="cairo_academy_admin"
                      className="w-full min-h-[42px] px-3 py-2 rounded-[12px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1">
                      {isRtl ? 'كلمة المرور *' : 'Password *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showCreateCenterPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        dir="ltr"
                        data-testid="create-center-admin-password"
                        value={centerForm.adminPassword}
                        onChange={(e) => setCenterForm((f) => ({ ...f, adminPassword: e.target.value }))}
                        placeholder={isRtl ? '٦ أحرف على الأقل' : 'Min 6 chars'}
                        className="w-full min-h-[42px] px-3 pe-9 py-2 rounded-[12px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                      />
                      <button
                        type="button"
                        aria-label={isRtl ? 'إظهار أو إخفاء كلمة المرور' : 'Toggle password visibility'}
                        onClick={() => setShowCreateCenterPassword((v) => !v)}
                        className="absolute end-2.5 top-3 text-[#5F6582] hover:text-[#0A1230] cursor-pointer"
                      >
                        {showCreateCenterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3D4466] mb-1">
                      {isRtl ? 'الاسم المعروض للمدير' : 'Admin Display Name'}
                    </label>
                    <input
                      type="text"
                      value={centerForm.adminDisplayName}
                      onChange={(e) => setCenterForm((f) => ({ ...f, adminDisplayName: e.target.value }))}
                      placeholder={isRtl ? 'مدير الأكاديمية' : 'Center Manager'}
                      className="w-full min-h-[42px] px-3 py-2 rounded-[12px] bg-white border border-[#C9CEDB] text-[#0A1230] text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                    />
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2 p-3 rounded-[16px] bg-[#EBF0FF]/50 border border-[#D6E0FF] space-y-2">
                <span className="font-bold text-[#0A1230] block">
                  {isRtl ? 'أسعار باقات المركز (10 / 20 / 30 ساعة):' : 'Center Per-Package Tier Prices (10h / 20h / 30h):'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {packageTiers.map((h) => {
                    const tierKey = `${h}h`;
                    const rate = (Number(centerForm.commissionPct) || 0) / 100;
                    const tierBase =
                      createPackagePricing[tierKey]?.basePriceEgp ??
                      Math.round(((Number(centerForm.basePriceEgp) || 3000) * h) / 10);
                    const tierCust = calculateCustomerPrice(tierBase, rate);
                    return (
                      <div key={tierKey} className="p-2 rounded-[14px] bg-white border border-[#E4E7EF] space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-extrabold text-[#0A1230]">
                            {isRtl ? `${h} ساعة` : `${h} Hours`}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-[#0B8A4E]">
                            → {tierCust.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </span>
                        </div>
                        <input
                          type="number"
                          min={500}
                          step={50}
                          data-testid={`create-center-tier-base-${tierKey}`}
                          value={tierBase}
                          onChange={(e) => {
                            const newBase = Math.max(0, Number(e.target.value) || 0);
                            if (h === 10) setCenterForm((f) => ({ ...f, basePriceEgp: String(newBase) }));
                            setCreatePackagePricing((prev) => ({
                              ...prev,
                              [tierKey]: {
                                packageId: tierKey,
                                hours: h,
                                title: `${h} Hours Package`,
                                titleAr: `باقة ${h} ساعة تدريبية`,
                                basePriceEgp: newBase,
                                customerPriceEgp: calculateCustomerPrice(newBase, rate),
                              },
                            }));
                          }}
                          className="w-full px-2 py-1.5 rounded-[10px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E7EF]">
              <button
                type="button"
                onClick={() => setShowCreateCenterModal(false)}
                className="px-4 py-2 min-h-[44px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-bold cursor-pointer yd-press"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={creatingCenter}
                data-testid="submit-admin-create-center-btn"
                className="px-5 py-2 min-h-[44px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
              >
                {creatingCenter
                  ? isRtl
                    ? 'جاري الإنشاء...'
                    : 'Creating...'
                  : isRtl
                  ? 'إنشاء المركز وتفعيل الداشبورد'
                  : 'Create Center & Activate Dashboard'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
