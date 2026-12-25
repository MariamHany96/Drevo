import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Award,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Inbox,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react-native';
import {
  CobaltWaveHeader,
  DrevoButton,
  DrevoLogo,
  DrevoModal,
  LocationPointsEditor,
  TextInputField,
} from '../../components';
import { useApp } from '../../context/MobileAppContext';
import { ApiService } from '../../core/api/apiService';
import type {
  CenterAuthSession,
  CenterBookingRequest,
  CenterPackage,
  CenterPoint,
  CenterUser,
  Gender,
  Instructor,
  TrainingCenter,
  TransmissionType,
} from '../../core/types';
import {
  CANONICAL_EGYPT_REGIONS,
  resolveAreaBilingualLabels,
} from '../../core/booking/areaMatcher';
import { BookingMeetingPointChatModal } from '../modals/BookingMeetingPointChatModal';
import {
  CenterPackagesMobileSection,
  DriverPackagesMobileModal,
} from './CenterPackagesMobileSection';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { errorText } from '../../core/utils/errorText';

type CenterTab = 'overview' | 'requests' | 'drivers' | 'packages' | 'bookings' | 'team' | 'profile';

export const CenterPortalScreen: React.FC = () => {
  const {
    setRole,
    language,
    setLanguage,
    refreshCenterEcosystem,
    partnerNotifications,
    setShowBookingSuccessToast,
    trainingCenters,
    centerRequests,
    instructors,
  } = useApp();

  const isRtl = language === 'ar';

  // Auth State (real DB authentication only — no hardcoded demo credentials)
  const [centerSession, setCenterSession] = useState<CenterAuthSession | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Register Center Form State (matches POST /api/centers/register requirements)
  const [regName, setRegName] = useState('');
  const [regNameAr, setRegNameAr] = useState('');
  const [regContactName, setRegContactName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regLocationArea, setRegLocationArea] = useState('New Cairo');
  const [regAdminUsername, setRegAdminUsername] = useState('');
  const [regAdminPassword, setRegAdminPassword] = useState('');
  const [registeringCenter, setRegisteringCenter] = useState(false);

  // Active Tab
  const [activeTab, setActiveTab] = useState<CenterTab>('overview');
  const [selectedCenterId, setSelectedCenterId] = useState<string | null>(null);
  const [syncingCenter, setSyncingCenter] = useState(false);

  // Live center-scoped DB collections
  const [centerDriversLive, setCenterDriversLive] = useState<Instructor[]>([]);
  const [centerBookingsLive, setCenterBookingsLive] = useState<any[]>([]);
  const [centerUsersLive, setCenterUsersLive] = useState<CenterUser[]>([]);
  const [centerRequestsLive, setCenterRequestsLive] = useState<CenterBookingRequest[]>([]);
  const [centerPackagesLive, setCenterPackagesLive] = useState<CenterPackage[]>([]);
  const [packagesModalDriver, setPackagesModalDriver] = useState<Instructor | null>(null);

  // Editable Profile State
  const [profileNameAr, setProfileNameAr] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profilePoints, setProfilePoints] = useState<CenterPoint[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);

  // Modals
  const [showAddDriverModal, setShowAddDriverModal] = useState(false);
  const [savingDriver, setSavingDriver] = useState(false);
  const [confirmDeleteDriverId, setConfirmDeleteDriverId] = useState<string | null>(null);
  const [deletingDriverId, setDeletingDriverId] = useState<string | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigningDriver, setAssigningDriver] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<CenterBookingRequest | null>(null);
  const [selectedDriverIdForAssign, setSelectedDriverIdForAssign] = useState<string>('');
  const [activeChatSessionId, setActiveChatSessionId] = useState<string | null>(null);
  const [activeChatPartnerName, setActiveChatPartnerName] = useState<string>('Student');
  const [showAddTeamModal, setShowAddTeamModal] = useState(false);
  const [savingTeamUser, setSavingTeamUser] = useState(false);

  // Driver Form
  const [driverName, setDriverName] = useState('');
  const [driverNameAr, setDriverNameAr] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverVehicle, setDriverVehicle] = useState('Hyundai Elantra CN7');
  const [driverYear, setDriverYear] = useState('2024');
  const [driverTransmission, setDriverTransmission] = useState<TransmissionType>('automatic');
  const [driverRateEgp, setDriverRateEgp] = useState('350');
  const [driverArea, setDriverArea] = useState<string>(CANONICAL_EGYPT_REGIONS[0].en);
  const [driverGender, setDriverGender] = useState<Gender>('male');

  // Team Form
  const [teamUsername, setTeamUsername] = useState('');
  const [teamPassword, setTeamPassword] = useState('');
  const [teamDisplayName, setTeamDisplayName] = useState('');
  const [teamRole, setTeamRole] = useState<'center_admin' | 'center_staff'>('center_staff');

  const activeCenter: TrainingCenter | undefined =
    trainingCenters.find((c) => c.id === selectedCenterId) ||
    centerSession?.center ||
    trainingCenters[0];

  useEffect(() => {
    if (trainingCenters.length > 0 && !selectedCenterId) {
      setSelectedCenterId(centerSession?.center?.id || trainingCenters[0].id);
    }
  }, [trainingCenters, selectedCenterId, centerSession]);

  useEffect(() => {
    if (activeCenter) {
      setProfileNameAr(activeCenter.nameAr || activeCenter.name || '');
      setProfilePhone(activeCenter.phone || activeCenter.contactPersonPhone || '');
      setProfileAddress(activeCenter.address || '');
      setProfilePoints(Array.isArray(activeCenter.points) ? activeCenter.points : []);
      if (activeCenter.locationArea) {
        setDriverArea(resolveAreaBilingualLabels(activeCenter.locationArea).en);
      }
    }
  }, [activeCenter?.id]);

  const loadCenterLiveData = async (centerId: string) => {
    setSyncingCenter(true);
    try {
      const [driversRes, bookingsRes, usersRes, reqsRes, pkgsRes] = await Promise.all([
        ApiService.getCenterDrivers(centerId, 'center_manager'),
        ApiService.getCenterBookings(centerId, 'center_manager'),
        ApiService.getCenterUsers(centerId, 'center_manager'),
        ApiService.getCenterRequests({ centerId }, 'center_manager'),
        ApiService.getCenterPackages(centerId, 'center_manager'),
      ]);
      if (Array.isArray(driversRes)) setCenterDriversLive(driversRes);
      if (Array.isArray(bookingsRes)) setCenterBookingsLive(bookingsRes);
      if (Array.isArray(usersRes)) setCenterUsersLive(usersRes);
      if (Array.isArray(reqsRes)) setCenterRequestsLive(reqsRes);
      if (Array.isArray(pkgsRes)) setCenterPackagesLive(pkgsRes);
    } catch (err) {
      console.warn('Center live sync failed:', errorText(err));
    } finally {
      setSyncingCenter(false);
    }
  };

  useEffect(() => {
    const cid = selectedCenterId || centerSession?.center?.id;
    if (centerSession && cid) {
      void loadCenterLiveData(cid);
    }
  }, [centerSession?.token, selectedCenterId]);

  const handleLogin = async () => {
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setLoginError(isRtl ? 'برجاء إدخال اسم المستخدم وكلمة المرور' : 'Please enter username and password.');
      return;
    }
    setLoggingIn(true);
    setLoginError(null);

    try {
      const res = await ApiService.loginCenterUser(loginUsername.trim(), loginPassword);
      if (res.success && res.token && res.user) {
        const session: CenterAuthSession = {
          token: res.token,
          user: res.user,
          center: res.center || activeCenter,
        };
        setCenterSession(session);
        const cid = res.center?.id || res.user.centerId;
        if (cid) {
          setSelectedCenterId(cid);
          await loadCenterLiveData(cid);
        }
        await refreshCenterEcosystem();
        setShowBookingSuccessToast(
          isRtl ? 'تم تسجيل الدخول بنجاح إلى بورتال السنتر' : 'Logged in to Center Portal'
        );
      } else {
        setLoginError(
          isRtl
            ? res.errorAr || res.error || 'بيانات الدخول غير صحيحة أو تعذر الاتصال بالخادم.'
            : res.error || 'Invalid credentials or backend server unreachable.'
        );
      }
    } catch (e: any) {
      setLoginError(
        isRtl
          ? 'فشل تسجيل الدخول، تحقق من اتصال الخادم وبيانات الدخول.'
          : e?.message || 'Login failed. Check server connection and credentials.'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleRegisterCenter = async () => {
    if (!regName.trim() || !regContactName.trim() || !regPhone.trim()) {
      Alert.alert(
        isRtl ? 'خطأ' : 'Error',
        isRtl
          ? 'برجاء إدخال اسم السنتر، اسم المسؤول، ورقم الهاتف الرسمي.'
          : 'Please enter center name, contact person name, and official phone.'
      );
      return;
    }
    setRegisteringCenter(true);
    setLoginError(null);
    try {
      const payload: any = {
        name: regName.trim(),
        nameAr: regNameAr.trim() || regName.trim(),
        contactPersonName: regContactName.trim(),
        contactPersonPhone: regPhone.trim(),
        phone: regPhone.trim(),
        address: regAddress.trim(),
        locationArea: regLocationArea.trim() || 'New Cairo',
      };
      if (regAdminUsername.trim() && regAdminPassword) {
        payload.adminAccount = {
          username: regAdminUsername.trim(),
          password: regAdminPassword,
          displayName: regContactName.trim(),
        };
      }
      const res = await ApiService.registerTrainingCenter(payload, 'center');
      if (res.success) {
        await refreshCenterEcosystem();
        setShowBookingSuccessToast(
          isRtl
            ? 'تم تسجيل السنتر في قاعدة البيانات وإرساله لمراجعة الإدارة بنجاح.'
            : 'Center application saved to database and submitted for admin review.'
        );
        if (regAdminUsername.trim()) {
          setLoginUsername(regAdminUsername.trim());
        }
        setRegName('');
        setRegNameAr('');
        setRegContactName('');
        setRegPhone('');
        setRegAddress('');
        setRegAdminPassword('');
        setAuthMode('login');
      } else {
        setLoginError(
          isRtl
            ? res.errorAr || res.error || 'تعذر تسجيل السنتر'
            : res.error || 'Failed to register center'
        );
      }
    } catch (e: any) {
      Alert.alert(
        isRtl ? 'خطأ' : 'Error',
        isRtl ? 'تعذر إرسال الطلب إلى الخادم' : e?.message || 'Failed to reach server'
      );
    } finally {
      setRegisteringCenter(false);
    }
  };

  const handleAddCenterDriver = async () => {
    const cid = activeCenter?.id || centerSession?.user.centerId;
    if (!cid) {
      Alert.alert(isRtl ? 'خطأ' : 'Error', isRtl ? 'لم يتم تحديد السنتر' : 'No active center selected');
      return;
    }
    if (!driverName.trim() || !driverPhone.trim()) {
      Alert.alert(
        isRtl ? 'خطأ' : 'Error',
        isRtl ? 'برجاء إدخال اسم المدرب ورقم الهاتف' : 'Please enter coach name and phone number.'
      );
      return;
    }
    setSavingDriver(true);
    try {
      const resolvedDriverArea = resolveAreaBilingualLabels(driverArea || activeCenter?.locationArea);
      const res = await ApiService.addCenterDriver(
        cid,
        {
          name: driverName.trim(),
          nameAr: driverNameAr.trim() || driverName.trim(),
          phone: driverPhone.trim(),
          gender: driverGender,
          vehicleModel: driverVehicle.trim() || 'Hyundai Elantra CN7',
          vehicleYear: Number(driverYear) || 2024,
          transmission: driverTransmission,
          locationArea: resolvedDriverArea.en,
          locationAreaAr: resolvedDriverArea.ar,
          hourlyRateEgp: Number(driverRateEgp) || 350,
          providerType: 'center_driver',
          isCenterManaged: true,
          centerId: cid,
        },
        'center_manager'
      );
      if (res.success) {
        await Promise.all([loadCenterLiveData(cid), refreshCenterEcosystem()]);
        setShowBookingSuccessToast(
          isRtl
            ? `تمت إضافة المدرب "${driverNameAr || driverName}" وحفظه بقاعدة البيانات!`
            : `Saved coach ${driverName} to database!`
        );
        setDriverName('');
        setDriverNameAr('');
        setDriverPhone('');
        setShowAddDriverModal(false);
      } else {
        Alert.alert(
          isRtl ? 'خطأ' : 'Error',
          isRtl
            ? res.errorAr || res.error || 'تعذر حفظ المدرب'
            : res.error || 'Failed to save coach to database.'
        );
      }
    } finally {
      setSavingDriver(false);
    }
  };

  const handleDeleteDriver = async (driver: Instructor) => {
    const cid = activeCenter?.id || centerSession?.user.centerId;
    if (!cid) return;
    setDeletingDriverId(driver.id);
    try {
      const res = await ApiService.deleteCenterDriver(cid, driver.id, 'center_manager');
      if (res.success) {
        setConfirmDeleteDriverId(null);
        await Promise.all([loadCenterLiveData(cid), refreshCenterEcosystem()]);
        setShowBookingSuccessToast(
          isRtl
            ? `تم حذف المدرب "${driver.nameAr || driver.name}" بنجاح.`
            : `Removed instructor ${driver.name}.`
        );
      } else {
        setShowBookingSuccessToast(
          isRtl
            ? res.errorAr || res.error || 'تعذر حذف المدرب'
            : res.error || 'Failed to remove instructor.'
        );
      }
    } finally {
      setDeletingDriverId(null);
    }
  };

  const handleAssignDriver = async () => {
    const cid = activeCenter?.id || centerSession?.user.centerId;
    if (!selectedRequest || !selectedDriverIdForAssign || !cid) return;
    setAssigningDriver(true);
    try {
      const driver = displayDrivers.find((i) => i.id === selectedDriverIdForAssign);
      const proposedDate =
        selectedRequest.preferredDate || new Date().toISOString().slice(0, 10);
      const proposedTime = selectedRequest.preferredTime || '10:00 AM - 12:00 PM';
      const res = await ApiService.proposeCenterDrivers(selectedRequest.id, cid, [
        {
          driverId: selectedDriverIdForAssign,
          confirmedSlots: [
            {
              slotId: `slot-${Date.now()}`,
              date: proposedDate,
              timeSlot: proposedTime,
              confirmedAvailable: true,
            },
          ],
        },
      ]);
      if (res.success) {
        await Promise.all([loadCenterLiveData(cid), refreshCenterEcosystem()]);
        setShowBookingSuccessToast(
          isRtl
            ? `تم تعيين المدرب "${driver?.nameAr || driver?.name || ''}" وإرسال العرض للطلب #${selectedRequest.id}`
            : `Assigned coach ${driver?.name || ''} to request #${selectedRequest.id}`
        );
        setShowAssignModal(false);
      } else {
        Alert.alert(
          isRtl ? 'خطأ' : 'Error',
          isRtl
            ? res.errorAr || res.error || 'تعذر تعيين المدرب'
            : res.error || 'Failed to assign coach to request.'
        );
      }
    } finally {
      setAssigningDriver(false);
    }
  };

  const handleCreateTeamUser = async () => {
    const cid = activeCenter?.id || centerSession?.user.centerId;
    if (!cid) return;
    if (!teamUsername.trim() || !teamPassword.trim()) {
      Alert.alert(
        isRtl ? 'خطأ' : 'Error',
        isRtl ? 'برجاء إدخال اسم المستخدم وكلمة المرور للموظف.' : 'Please enter username and password.'
      );
      return;
    }
    setSavingTeamUser(true);
    try {
      const res = await ApiService.createCenterUser(
        cid,
        {
          username: teamUsername.trim(),
          password: teamPassword,
          displayName: teamDisplayName.trim() || teamUsername.trim(),
          role: teamRole,
        },
        'center_manager'
      );
      if (res.success) {
        await loadCenterLiveData(cid);
        setTeamUsername('');
        setTeamPassword('');
        setTeamDisplayName('');
        setShowAddTeamModal(false);
        setShowBookingSuccessToast(
          isRtl ? 'تم إضافة الموظف وحفظه في قاعدة البيانات.' : 'Staff account created in database.'
        );
      } else {
        Alert.alert(
          isRtl ? 'خطأ' : 'Error',
          isRtl
            ? res.errorAr || res.error || 'تعذر إنشاء حساب الموظف.'
            : res.error || 'Failed to create staff account.'
        );
      }
    } finally {
      setSavingTeamUser(false);
    }
  };

  const handleSaveProfile = async () => {
    const cid = activeCenter?.id || centerSession?.user.centerId;
    if (!cid) return;
    setSavingProfile(true);
    try {
      const res = await ApiService.updateTrainingCenterProfile(
        cid,
        {
          nameAr: profileNameAr.trim(),
          phone: profilePhone.trim(),
          address: profileAddress.trim(),
          points: profilePoints,
        },
        'center_manager'
      );
      if (res.success) {
        await refreshCenterEcosystem();
        setShowBookingSuccessToast(
          isRtl ? 'تم حفظ بيانات السنتر في قاعدة البيانات بنجاح' : 'Center profile saved to database'
        );
      } else {
        Alert.alert(
          isRtl ? 'خطأ' : 'Error',
          res.error || (isRtl ? 'تعذر حفظ تعديلات السنتر.' : 'Failed to save center profile.')
        );
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const activeRequests =
    centerRequestsLive.length > 0
      ? centerRequestsLive
      : centerRequests.filter((r) => !activeCenter?.id || r.centerId === activeCenter.id);

  const centerDriversFromContext = instructors.filter(
    (i) => i.centerId === activeCenter?.id
  );
  const displayDrivers =
    centerDriversLive.length > 0 ? centerDriversLive : centerDriversFromContext;

  const completedBookingsCount = centerBookingsLive.filter((b) => b.status === 'completed').length;
  const respondedRequestsCount = activeRequests.filter((r) => r.status !== 'pending').length;
  const responseRatePct =
    activeRequests.length > 0
      ? `${Math.round((respondedRequestsCount / activeRequests.length) * 100)}%`
      : '—';

  // If not logged in, render Mobile Auth Gate
  if (!centerSession) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.authContainer}
        keyboardShouldPersistTaps="handled"
      >
        <CobaltWaveHeader variant="auth" isRtl={isRtl} style={styles.authHeader}>
          <View style={[styles.headerTopRow, rtlRow(isRtl)]}>
            <DrevoLogo variant="light" size="xs" />
            <TouchableOpacity accessibilityRole="button"
              onPress={() => setLanguage(isRtl ? 'en' : 'ar')}
              style={styles.langBtn}
            >
              <Globe size={13} color="#FFFFFF" />
              <Text style={styles.langBtnText}>{isRtl ? 'English' : 'عربي'}</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.authTitleRow, rtlRow(isRtl)]}>
            <Building2 size={24} color={DREVO_COLORS.amber} />
            <Text style={[styles.authHeading, rtlText(isRtl)]}>
              {isRtl ? 'بوابة مراكز تعليم القيادة' : 'Drevo Driving Center Portal'}
            </Text>
          </View>
          <Text style={[styles.authSubtitle, rtlText(isRtl)]}>
            {isRtl
              ? 'لوحة إدارة الأسطول والمدربين، استقبال حجوزات الطلاب، وتقارير الأرباح الفورية.'
              : 'Fleet & coach dispatching, student bookings queue, and automated payouts.'}
          </Text>
        </CobaltWaveHeader>

        <View style={styles.authCard}>
          {/* Mode Switcher */}
          <View style={styles.segmentWrap}>
            <TouchableOpacity accessibilityRole="button"
              onPress={() => setAuthMode('login')}
              style={[styles.segmentBtn, authMode === 'login' && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, authMode === 'login' && styles.segmentTextActive]}>
                {isRtl ? 'تسجيل الدخول' : 'Sign In'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button"
              onPress={() => setAuthMode('register')}
              style={[styles.segmentBtn, authMode === 'register' && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, authMode === 'register' && styles.segmentTextActive]}>
                {isRtl ? 'تسجيل سنتر جديد' : 'New Center'}
              </Text>
            </TouchableOpacity>
          </View>

          {loginError && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{loginError}</Text>
            </View>
          )}

          {authMode === 'login' ? (
            <View style={styles.formWrap}>
              <TextInputField
                label={isRtl ? 'اسم مستخدم السنتر:' : 'Center Username:'}
                value={loginUsername}
                onChangeText={setLoginUsername}
                placeholder="e.g. cairo_academy"
                ltrValue
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'كلمة المرور:' : 'Password:'}
                value={loginPassword}
                onChangeText={setLoginPassword}
                password
                placeholder="••••••••"
                ltrValue
                isRtl={isRtl}
              />

              <DrevoButton
                fullWidth
                loading={loggingIn}
                onPress={handleLogin}
                variant="primary"
                leftIcon={<Building2 size={16} color="#FFFFFF" />}
                isRtl={isRtl}
              >
                {isRtl ? 'دخول لوحة السنتر' : 'Access Center Portal'}
              </DrevoButton>
            </View>
          ) : (
            <View style={styles.formWrap}>
              <TextInputField
                label={isRtl ? 'اسم السنتر (عربي):' : 'Center Name (Arabic):'}
                value={regNameAr}
                onChangeText={setRegNameAr}
                placeholder="أكاديمية القيادة الحديثة"
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'اسم السنتر (إنجليزي):' : 'Center Name (English):'}
                value={regName}
                onChangeText={setRegName}
                placeholder="Modern Driving Academy"
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'اسم المسؤول عن المركز:' : 'Contact Person Name:'}
                value={regContactName}
                onChangeText={setRegContactName}
                placeholder={isRtl ? 'أحمد محمود' : 'Ahmed Mahmoud'}
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'رقم الهاتف للتواصل الرسمي:' : 'Official Contact Phone:'}
                value={regPhone}
                onChangeText={setRegPhone}
                placeholder="+20 100 000 0000"
                keyboardType="phone-pad"
                ltrValue
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'المنطقة / المدينة:' : 'Service Area:'}
                value={regLocationArea}
                onChangeText={setRegLocationArea}
                placeholder="New Cairo"
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'عنوان المركز والفرع الرئيسي:' : 'Headquarters Address:'}
                value={regAddress}
                onChangeText={setRegAddress}
                placeholder="القاهرة الجديدة - التجمع الخامس"
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'اسم مستخدم مدير المركز (اختياري):' : 'Center Admin Username (Optional):'}
                value={regAdminUsername}
                onChangeText={setRegAdminUsername}
                placeholder="e.g. modern_admin"
                ltrValue
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'كلمة مرور مدير المركز (اختياري):' : 'Center Admin Password (Optional):'}
                value={regAdminPassword}
                onChangeText={setRegAdminPassword}
                password
                placeholder="••••••••"
                ltrValue
                isRtl={isRtl}
              />

              <DrevoButton
                fullWidth
                loading={registeringCenter}
                onPress={handleRegisterCenter}
                variant="emerald"
                leftIcon={<Plus size={16} color="#FFFFFF" />}
                isRtl={isRtl}
              >
                {isRtl ? 'تقديم طلب تسجيل السنتر' : 'Submit Center Application'}
              </DrevoButton>
            </View>
          )}

          <DrevoButton
            variant="ghost"
            onPress={() => setRole('student')}
            isRtl={isRtl}
          >
            {isRtl ? 'الرجوع إلى وضع المتدرب' : 'Return to Student Mode'}
          </DrevoButton>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <CobaltWaveHeader variant="compact" isRtl={isRtl} style={styles.portalHeader}>
        <View style={[styles.headerTopRow, rtlRow(isRtl)]}>
          <View style={[styles.centerBrandWrap, rtlRow(isRtl)]}>
            <View style={styles.centerIconSmall}>
              <Building2 size={16} color="#FFFFFF" />
            </View>
            <View style={styles.centerTitles}>
              <Text style={[styles.centerHeadName, rtlText(isRtl)]} numberOfLines={1}>
                {isRtl ? activeCenter?.nameAr || activeCenter?.name : activeCenter?.name}
              </Text>
              <Text style={styles.centerHeadRole}>
                {centerSession.user.displayName} ({centerSession.user.role})
              </Text>
            </View>
          </View>

          <View style={[styles.headerControlsRow, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              onPress={() => {
                const cid = activeCenter?.id || centerSession.user.centerId;
                void refreshCenterEcosystem();
                if (cid) void loadCenterLiveData(cid);
              }}
              style={styles.logoutBtn}
            >
              <RefreshCw size={14} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              onPress={() => setLanguage(isRtl ? 'en' : 'ar')}
              style={styles.langBtnSmall}
            >
              <Globe size={13} color="#FFFFFF" />
              <Text style={styles.langTextSmall}>{isRtl ? 'EN' : 'عربي'}</Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              onPress={() => {
                void ApiService.signOut();
                setCenterSession(null);
              }}
              style={styles.logoutBtn}
            >
              <LogOut size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Center Picker if multiple */}
        {trainingCenters.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.centerPickerScroll, rtlRow(isRtl)]}
          >
            {trainingCenters.map((c) => (
              <TouchableOpacity accessibilityRole="button"
                key={c.id}
                onPress={() => setSelectedCenterId(c.id)}
                style={[
                  styles.centerPill,
                  selectedCenterId === c.id && styles.centerPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.centerPillText,
                    selectedCenterId === c.id && styles.centerPillTextActive,
                  ]}
                >
                  {isRtl ? c.nameAr || c.name : c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* 6 Tabs Scrollable Ribbon */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.tabsRibbon, rtlRow(isRtl)]}
        >
          {[
            { id: 'overview' as const, label: isRtl ? 'نظرة عامة' : 'Overview', icon: BarChart3Icon },
            { id: 'requests' as const, label: isRtl ? 'طلبات الطلاب' : 'Requests', count: activeRequests.length },
            { id: 'drivers' as const, label: isRtl ? 'المدربين والأسطول' : 'Fleet & Drivers', count: displayDrivers.length },
            { id: 'packages' as const, label: isRtl ? 'الباقات' : 'Packages', count: centerPackagesLive.filter((p) => p.active).length },
            { id: 'bookings' as const, label: isRtl ? 'الحصص الجارية' : 'Bookings', count: centerBookingsLive.length },
            { id: 'team' as const, label: isRtl ? 'فريق العمل' : 'Team', count: centerUsersLive.length },
            { id: 'profile' as const, label: isRtl ? 'بيانات الفرع' : 'Profile' },
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[styles.portalTabBtn, isSelected && styles.portalTabBtnActive]}
              >
                <Text
                  style={[
                    styles.portalTabText,
                    isSelected && styles.portalTabTextActive,
                  ]}
                >
                  {tab.label}
                  {tab.count !== undefined ? ` (${tab.count})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </CobaltWaveHeader>

      {/* Main Tab Content */}
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <View style={styles.tabSection}>
            {/* KPI Cards */}
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <Users size={16} color={DREVO_COLORS.cobalt} />
                <Text style={styles.kpiNum}>{displayDrivers.length}</Text>
                <Text style={styles.kpiLabel}>
                  {isRtl ? 'المدربين النشطين' : 'Active Drivers'}
                </Text>
              </View>

              <View style={styles.kpiCard}>
                <Inbox size={16} color={DREVO_COLORS.amberIcon} />
                <Text style={[styles.kpiNum, { color: DREVO_COLORS.amberTextDeep }]}>
                  {activeRequests.length}
                </Text>
                <Text style={styles.kpiLabel}>
                  {isRtl ? 'طلبات بانتظار التعيين' : 'Pending Requests'}
                </Text>
              </View>

              <View style={styles.kpiCard}>
                <CheckCircle2 size={16} color={DREVO_COLORS.emeraldBright} />
                <Text style={[styles.kpiNum, { color: DREVO_COLORS.emeraldBright }]}>
                  {completedBookingsCount}
                </Text>
                <Text style={styles.kpiLabel}>
                  {isRtl ? 'حصص مكتملة بالقاعدة' : 'Completed Lessons'}
                </Text>
              </View>

              <View style={styles.kpiCard}>
                <Clock size={16} color={DREVO_COLORS.cobalt} />
                <Text style={styles.kpiNum}>{responseRatePct}</Text>
                <Text style={styles.kpiLabel}>
                  {isRtl ? 'معدل الاستجابة للطلبات' : 'Response Rate'}
                </Text>
              </View>
            </View>

            {/* Quick Actions Bar */}
            <View style={[styles.quickActionsBar, rtlRow(isRtl)]}>
              <DrevoButton
                size="sm"
                variant="primary"
                onPress={() => setShowAddDriverModal(true)}
                leftIcon={<Plus size={14} color="#FFFFFF" />}
                isRtl={isRtl}
              >
                {isRtl ? 'إضافة مدرب' : 'Add Coach'}
              </DrevoButton>

              <DrevoButton
                size="sm"
                variant="secondary"
                onPress={() => setActiveTab('requests')}
                leftIcon={<Inbox size={14} color={DREVO_COLORS.cobalt} />}
                isRtl={isRtl}
              >
                {isRtl ? 'استعراض الطلبات' : 'View Requests'}
              </DrevoButton>
            </View>

            {/* Notifications Ribbon */}
            {partnerNotifications.length > 0 && (
              <View style={styles.notifCard}>
                <View style={[styles.notifHeader, rtlRow(isRtl)]}>
                  <Bell size={14} color={DREVO_COLORS.cobalt} />
                  <Text style={styles.notifTitle}>
                    {isRtl ? 'إشعارات النظام والعمليات:' : 'Operational Alerts:'}
                  </Text>
                </View>
                {partnerNotifications.slice(0, 3).map((n) => (
                  <View key={n.id} style={[styles.notifItem, rtlRow(isRtl)]}>
                    <Text style={styles.notifDot}>•</Text>
                    <Text style={[styles.notifText, rtlText(isRtl)]}>
                      {isRtl ? n.messageAr || n.messageEn : n.messageEn}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Tab 2: Requests */}
        {activeTab === 'requests' && (
          <View style={styles.tabSection}>
            <Text style={[styles.sectionHeading, rtlText(isRtl)]}>
              {isRtl ? 'طلبات المتدربين بانتظار تعيين المدرب:' : 'Incoming Student Booking Requests:'}
            </Text>

            {activeRequests.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Inbox size={32} color={DREVO_COLORS.inkMuted} />
                <Text style={styles.emptyTitle}>
                  {isRtl ? 'لا توجد طلبات جديدة حالياً' : 'No Pending Requests'}
                </Text>
                <Text style={styles.emptyDesc}>
                  {isRtl
                    ? 'سيتم إشعارك فور قيام متدرب جديد بطلب حجز في نطاق فروع السنتر.'
                    : 'You will be notified immediately when a new learner requests your center.'}
                </Text>
              </View>
            ) : (
              <View style={styles.requestsList}>
                {activeRequests.map((req) => (
                  <View key={req.id} style={styles.requestCard}>
                    <View style={[styles.requestTopRow, rtlRow(isRtl)]}>
                      <View style={styles.reqStudentInfo}>
                        <Text style={[styles.reqStudentName, rtlText(isRtl)]}>
                          {req.studentName}
                        </Text>
                        <Text style={styles.reqPhone}>{req.studentPhone}</Text>
                      </View>
                      <View style={styles.reqPill}>
                        <Text style={styles.reqPillText}>
                          {isRtl ? req.packageTitleAr || req.packageTitle : req.packageTitle} · {req.transmission}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.reqAddressRow, rtlRow(isRtl)]}>
                      <MapPin size={13} color={DREVO_COLORS.crimson} />
                      <Text style={[styles.reqAddressText, rtlText(isRtl)]} numberOfLines={1}>
                        {isRtl ? req.locationAreaAr || req.locationArea : req.locationArea}
                      </Text>
                    </View>

                    <View style={[styles.requestActionsRow, rtlRow(isRtl)]}>
                      <DrevoButton
                        size="sm"
                        variant="primary"
                        style={styles.flexBtn}
                        onPress={() => {
                          setSelectedRequest(req);
                          setSelectedDriverIdForAssign(displayDrivers[0]?.id || '');
                          setShowAssignModal(true);
                        }}
                        leftIcon={<UserCheck size={14} color="#FFFFFF" />}
                        isRtl={isRtl}
                      >
                        {isRtl ? 'تعيين مدرب وسيارة' : 'Assign Coach & Car'}
                      </DrevoButton>

                      <TouchableOpacity accessibilityRole="button"
                        onPress={() => {
                          const wa = `https://wa.me/${req.studentPhone.replace(/[^0-9]/g, '')}`;
                          void Linking.openURL(wa);
                        }}
                        style={styles.waBtn}
                      >
                        <MessageCircle size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Tab 3: Fleet & Drivers */}
        {activeTab === 'drivers' && (
          <View style={styles.tabSection}>
            <View style={[styles.sectionHeadingRow, rtlRow(isRtl)]}>
              <Text style={styles.sectionHeading}>
                {isRtl ? 'أسطول المدربين والسيارات المعتمدة:' : 'Certified Fleet & Coaches:'}
              </Text>
              <DrevoButton
                size="xs"
                variant="primary"
                onPress={() => setShowAddDriverModal(true)}
                leftIcon={<Plus size={12} color="#FFFFFF" />}
                isRtl={isRtl}
              >
                {isRtl ? 'إضافة مدرب' : 'Add Driver'}
              </DrevoButton>
            </View>

            <View style={styles.driversList}>
              {displayDrivers.map((driver) => (
                <View key={driver.id} style={styles.driverCard}>
                  <View style={[styles.driverTopRow, rtlRow(isRtl)]}>
                    <View style={styles.driverInfo}>
                      <View style={[styles.driverNameRow, rtlRow(isRtl)]}>
                        <Text style={styles.driverNameText}>
                          {isRtl ? driver.nameAr : driver.name}
                        </Text>
                        {(() => {
                          const statusStr = String(driver.status || '').toLowerCase();
                          const isDriverActive = driver.verified !== false && statusStr === 'active';
                          const isDriverSuspended = statusStr === 'suspended' || statusStr === 'rejected';
                          return (
                            <View
                              style={[
                                styles.verifiedTag,
                                !isDriverActive &&
                                  (isDriverSuspended ? styles.suspendedTag : styles.pendingTag),
                              ]}
                            >
                              <ShieldCheck
                                size={12}
                                color={
                                  isDriverActive
                                    ? DREVO_COLORS.emeraldBright
                                    : isDriverSuspended
                                    ? '#DC2626'
                                    : '#D97706'
                                }
                              />
                              <Text
                                style={[
                                  styles.verifiedTagText,
                                  !isDriverActive &&
                                    (isDriverSuspended
                                      ? styles.suspendedTagText
                                      : styles.pendingTagText),
                                ]}
                              >
                                {isDriverActive
                                  ? isRtl
                                    ? 'نشط ومعتمد'
                                    : 'Active & Verified'
                                  : isDriverSuspended
                                  ? isRtl
                                    ? 'موقوف'
                                    : 'Suspended'
                                  : isRtl
                                  ? 'بانتظار الاعتماد'
                                  : 'Pending Approval'}
                              </Text>
                            </View>
                          );
                        })()}
                      </View>
                      <Text style={styles.driverCarText}>
                        {driver.vehicleModel} ({driver.vehicleYear}) ·{' '}
                        {driver.transmission.toUpperCase()}
                      </Text>
                      {Boolean(driver.locationArea || driver.locationAreaAr) && (
                        <View style={[styles.driverAreaRow, rtlRow(isRtl)]}>
                          <MapPin size={11} color={DREVO_COLORS.cobalt} />
                          <Text style={styles.driverAreaText} numberOfLines={1}>
                            {isRtl
                              ? driver.locationAreaAr || driver.locationArea
                              : driver.locationArea || driver.locationAreaAr}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.driverScoreWrap}>
                      <Star size={12} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
                      <Text style={styles.driverScoreNum}>{driver.rating}</Text>
                    </View>
                  </View>

                  <View style={[styles.driverMetaBar, rtlRow(isRtl)]}>
                    <Text style={styles.driverMetaText}>
                      {driver.completedLessons} {isRtl ? 'حصة مكتملة' : 'lessons'} ·{' '}
                      {driver.hourlyRateEgp} {isRtl ? 'ج.م/س' : 'EGP/hr'}
                    </Text>
                    <Text style={styles.driverPhoneText}>{driver.phone}</Text>
                  </View>

                  <View style={[styles.driverActionsRow, rtlRow(isRtl)]}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setPackagesModalDriver(driver)}
                      style={[styles.driverPackagesBtn, rtlRow(isRtl)]}
                    >
                      <Package size={13} color="#059669" />
                      <Text style={styles.driverPackagesBtnText}>
                        {isRtl ? 'الباقات' : 'Packages'}
                      </Text>
                    </TouchableOpacity>
                    {confirmDeleteDriverId === driver.id ? (
                      <View style={[styles.driverConfirmRow, rtlRow(isRtl)]}>
                        <TouchableOpacity accessibilityRole="button"
                          activeOpacity={0.85}
                          disabled={deletingDriverId === driver.id}
                          onPress={() => handleDeleteDriver(driver)}
                          style={[styles.driverConfirmDeleteBtn, rtlRow(isRtl)]}
                        >
                          <Trash2 size={13} color="#FFFFFF" />
                          <Text style={styles.driverConfirmDeleteText}>
                            {deletingDriverId === driver.id
                              ? isRtl
                                ? 'جاري الحذف...'
                                : 'Removing...'
                              : isRtl
                              ? 'تأكيد الحذف'
                              : 'Confirm Remove'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity accessibilityRole="button"
                          activeOpacity={0.85}
                          disabled={deletingDriverId === driver.id}
                          onPress={() => setConfirmDeleteDriverId(null)}
                          style={styles.driverCancelDeleteBtn}
                        >
                          <Text style={styles.driverCancelDeleteText}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() => setConfirmDeleteDriverId(driver.id)}
                        style={[styles.driverDeleteBtn, rtlRow(isRtl)]}
                      >
                        <Trash2 size={13} color="#DC2626" />
                        <Text style={styles.driverDeleteBtnText}>
                          {isRtl ? 'حذف المدرب' : 'Remove Instructor'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Tab 3.5: Center Training Packages */}
        {activeTab === 'packages' && (selectedCenterId || centerSession?.center?.id) && (
          <View style={styles.tabSection}>
            <CenterPackagesMobileSection
              centerId={(selectedCenterId || centerSession?.center?.id) as string}
              packages={centerPackagesLive}
              driversCount={displayDrivers.length}
              isRtl={isRtl}
              onPackagesChanged={async () => {
                const cid = selectedCenterId || centerSession?.center?.id;
                if (cid) await Promise.all([loadCenterLiveData(cid), refreshCenterEcosystem()]);
              }}
              onToast={(msg) => setShowBookingSuccessToast(msg)}
            />
          </View>
        )}

        {/* Tab 4: Bookings History & Chat */}
        {activeTab === 'bookings' && (
          <View style={styles.tabSection}>
            <Text style={[styles.sectionHeading, rtlText(isRtl)]}>
              {isRtl ? 'سجل الحصص الجارية والمجدولة:' : 'Scheduled & Active Sessions:'}
            </Text>

            {centerBookingsLive.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Calendar size={32} color={DREVO_COLORS.inkMuted} />
                <Text style={styles.emptyTitle}>
                  {isRtl ? 'لا توجد حصص مسجلة بعد' : 'No Center Bookings Yet'}
                </Text>
                <Text style={styles.emptyDesc}>
                  {isRtl
                    ? 'ستظهر هنا الحصص الحقيقية فور تأكيد حجوزات الطلاب مع مدربي السنتر.'
                    : 'Confirmed student sessions with your center coaches will appear here.'}
                </Text>
              </View>
            ) : (
              <View style={styles.requestsList}>
                {centerBookingsLive.map((booking: any) => (
                  <View key={booking.id} style={styles.bookingCard}>
                    <View style={[styles.bookingTopRow, rtlRow(isRtl)]}>
                      <View>
                        <Text style={styles.bookingStudentName}>
                          {booking.studentName || booking.student_name || (isRtl ? 'متدرب' : 'Student')}
                        </Text>
                        <Text style={styles.bookingCoach}>
                          {booking.instructorName || booking.driverName || '—'}
                        </Text>
                      </View>
                      <View style={styles.bookingStatusPill}>
                        <Text style={styles.bookingStatusText}>
                          {booking.status || (isRtl ? 'مجدولة' : 'Scheduled')}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.bookingTimeRow, rtlRow(isRtl)]}>
                      <Clock size={13} color={DREVO_COLORS.inkMuted} />
                      <Text style={styles.bookingTimeText}>
                        {booking.scheduledDate || booking.preferredDate || '—'}{' '}
                        {booking.scheduledTime || booking.preferredTime || ''}
                      </Text>
                    </View>

                    <DrevoButton
                      size="sm"
                      variant="secondary"
                      onPress={() => {
                        setActiveChatPartnerName(
                          booking.studentName || booking.student_name || 'Student'
                        );
                        setActiveChatSessionId(String(booking.id));
                      }}
                      leftIcon={<MessageCircle size={14} color={DREVO_COLORS.cobalt} />}
                      isRtl={isRtl}
                    >
                      {isRtl ? 'فتح محادثة نقطة الالتقاء' : 'Meeting Point Chat'}
                    </DrevoButton>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Tab 5: Team */}
        {activeTab === 'team' && (
          <View style={styles.tabSection}>
            <View style={[styles.sectionHeadingRow, rtlRow(isRtl)]}>
              <Text style={styles.sectionHeading}>
                {isRtl ? 'طاقم عمل لوحة السنتر:' : 'Center Staff & Dispatchers:'}
              </Text>
              <DrevoButton
                size="xs"
                variant="primary"
                onPress={() => setShowAddTeamModal(true)}
                leftIcon={<UserPlus size={12} color="#FFFFFF" />}
                isRtl={isRtl}
              >
                {isRtl ? 'إضافة موظف' : 'Add Staff'}
              </DrevoButton>
            </View>

            {centerUsersLive.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Users size={32} color={DREVO_COLORS.inkMuted} />
                <Text style={styles.emptyTitle}>
                  {isRtl ? 'لا يوجد موظفون إضافيون' : 'No Team Members Loaded'}
                </Text>
              </View>
            ) : (
              <View style={styles.teamList}>
                {centerUsersLive.map((staff) => (
                  <View key={staff.id} style={[styles.staffRow, rtlRow(isRtl)]}>
                    <View style={styles.staffIconWrap}>
                      <Users size={16} color={DREVO_COLORS.cobalt} />
                    </View>
                    <View style={styles.staffInfo}>
                      <Text style={[styles.staffName, rtlText(isRtl)]}>
                        {staff.displayName || staff.username}
                      </Text>
                      <Text style={[styles.staffRole, rtlText(isRtl)]}>
                        {staff.role} · @{staff.username}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Tab 6: Profile & Pickup Points */}
        {activeTab === 'profile' && (
          <View style={styles.tabSection}>
            <Text style={[styles.sectionHeading, rtlText(isRtl)]}>
              {isRtl ? 'بيانات المركز ونقاط الالتقاء:' : 'Center Profile & Pickup Zones:'}
            </Text>

            <View style={styles.profileCard}>
              <TextInputField
                label={isRtl ? 'اسم السنتر (عربي):' : 'Center Name (Arabic):'}
                value={profileNameAr}
                onChangeText={setProfileNameAr}
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'رقم الهاتف الرسمي:' : 'Official Phone:'}
                value={profilePhone}
                onChangeText={setProfilePhone}
                ltrValue
                isRtl={isRtl}
              />
              <TextInputField
                label={isRtl ? 'عنوان الفرع:' : 'Branch Address:'}
                value={profileAddress}
                onChangeText={setProfileAddress}
                isRtl={isRtl}
              />

              {/* Location Points Editor */}
              <View style={styles.editorWrap}>
                <LocationPointsEditor
                  entityName={activeCenter?.name || 'Center'}
                  address={profileAddress || 'Cairo, Egypt'}
                  coordinates={activeCenter?.coordinates}
                  points={profilePoints}
                  onChangeAddress={setProfileAddress}
                  onChangeCoordinates={() => {}}
                  onChangePoints={(newPoints: CenterPoint[]) => setProfilePoints(newPoints)}
                  isRtl={isRtl}
                />
              </View>

              <DrevoButton
                variant="primary"
                loading={savingProfile}
                onPress={handleSaveProfile}
                isRtl={isRtl}
              >
                {isRtl ? 'حفظ التعديلات' : 'Save Profile Changes'}
              </DrevoButton>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Add Driver Modal */}
      <DrevoModal
        visible={showAddDriverModal}
        onClose={() => setShowAddDriverModal(false)}
        title={isRtl ? 'إضافة مدرب جديد للسنتر' : 'Add New Coach to Center'}
        subtitle={isRtl ? 'تسجيل بيانات المدرب والسيارة الملحقة' : 'Register coach & dual-pedal vehicle'}
        isRtl={isRtl}
        footer={
          <DrevoButton
            fullWidth
            variant="primary"
            loading={savingDriver}
            onPress={handleAddCenterDriver}
            isRtl={isRtl}
          >
            {isRtl ? 'حفظ وإضافة المدرب' : 'Save Coach'}
          </DrevoButton>
        }
      >
        <View style={styles.modalForm}>
          <TextInputField
            label={isRtl ? 'اسم المدرب (عربي):' : 'Coach Name (Arabic):'}
            value={driverNameAr}
            onChangeText={setDriverNameAr}
            placeholder="كابتن كريم سامي"
            isRtl={isRtl}
          />
          <TextInputField
            label={isRtl ? 'اسم المدرب (إنجليزي):' : 'Coach Name (English):'}
            value={driverName}
            onChangeText={setDriverName}
            placeholder="Capt. Karim Samy"
            isRtl={isRtl}
          />
          <TextInputField
            label={isRtl ? 'رقم الهاتف:' : 'Phone Number:'}
            value={driverPhone}
            onChangeText={setDriverPhone}
            placeholder="+20 100 000 0000"
            keyboardType="phone-pad"
            ltrValue
            isRtl={isRtl}
          />
          <TextInputField
            label={isRtl ? 'موديل سيارة التدريب:' : 'Training Vehicle Model:'}
            value={driverVehicle}
            onChangeText={setDriverVehicle}
            placeholder="Nissan Sunny (Dual Controls)"
            isRtl={isRtl}
          />
          <View style={styles.formFieldGroup}>
            <Text style={[styles.formFieldLabel, rtlText(isRtl)]}>
              {isRtl ? 'منطقة التدريب المخصصة للمدرب:' : 'Assigned Training Area:'}
            </Text>
            <View style={[styles.areaChipsWrap, rtlRow(isRtl)]}>
              {CANONICAL_EGYPT_REGIONS.map((region) => {
                const selected = driverArea === region.en;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={region.key}
                    activeOpacity={0.8}
                    onPress={() => setDriverArea(region.en)}
                    style={[styles.areaChipBtn, selected && styles.areaChipBtnActive]}
                  >
                    <Text
                      style={[styles.areaChipText, selected && styles.areaChipTextActive]}
                    >
                      {isRtl ? region.ar : region.en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          <View style={styles.formFieldGroup}>
            <Text style={[styles.formFieldLabel, rtlText(isRtl)]}>
              {isRtl ? 'نوع المدرب:' : 'Coach Gender:'}
            </Text>
            <View style={[styles.areaChipsWrap, rtlRow(isRtl)]}>
              {(['male', 'female'] as Gender[]).map((g) => {
                const selected = driverGender === g;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={g}
                    activeOpacity={0.8}
                    onPress={() => setDriverGender(g)}
                    style={[styles.areaChipBtn, selected && styles.areaChipBtnActive]}
                  >
                    <Text
                      style={[styles.areaChipText, selected && styles.areaChipTextActive]}
                    >
                      {g === 'male'
                        ? isRtl
                          ? 'مدرب (ذكر)'
                          : 'Male Coach'
                        : isRtl
                        ? 'مدربة (أنثى)'
                        : 'Female Coach'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </DrevoModal>

      {/* Add Team Member Modal */}
      <DrevoModal
        visible={showAddTeamModal}
        onClose={() => setShowAddTeamModal(false)}
        title={isRtl ? 'إضافة موظف جديد' : 'Add Center Staff'}
        isRtl={isRtl}
        footer={
          <DrevoButton
            fullWidth
            variant="primary"
            loading={savingTeamUser}
            onPress={handleCreateTeamUser}
            isRtl={isRtl}
          >
            {isRtl ? 'إنشاء حساب الموظف' : 'Create Staff Account'}
          </DrevoButton>
        }
      >
        <View style={styles.modalForm}>
          <TextInputField
            label={isRtl ? 'الاسم المعروض:' : 'Display Name:'}
            value={teamDisplayName}
            onChangeText={setTeamDisplayName}
            placeholder={isRtl ? 'سارة عادل' : 'Sarah Adel'}
            isRtl={isRtl}
          />
          <TextInputField
            label={isRtl ? 'اسم المستخدم:' : 'Username:'}
            value={teamUsername}
            onChangeText={setTeamUsername}
            placeholder="sarah_dispatch"
            ltrValue
            isRtl={isRtl}
          />
          <TextInputField
            label={isRtl ? 'كلمة المرور:' : 'Password:'}
            value={teamPassword}
            onChangeText={setTeamPassword}
            password
            placeholder="••••••••"
            ltrValue
            isRtl={isRtl}
          />
        </View>
      </DrevoModal>

      {/* Assign Driver Modal */}
      <DrevoModal
        visible={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title={isRtl ? 'تخصيص مدرب وسيارة للطلب' : 'Dispatch Coach & Vehicle'}
        subtitle={selectedRequest ? `${selectedRequest.studentName} · ${selectedRequest.packageTitle}` : ''}
        isRtl={isRtl}
        footer={
          <DrevoButton
            fullWidth
            variant="emerald"
            loading={assigningDriver}
            onPress={handleAssignDriver}
            leftIcon={<CheckCircle2 size={16} color="#FFFFFF" />}
            isRtl={isRtl}
          >
            {isRtl ? 'تأكيد التعيين وإرسال إشعار للطالب' : 'Confirm Dispatch & Notify Student'}
          </DrevoButton>
        }
      >
        <View style={styles.modalForm}>
          <Text style={[styles.assignLabel, rtlText(isRtl)]}>
            {isRtl ? 'اختر المدرب المتاح من أسطول السنتر:' : 'Select Available Coach:'}
          </Text>
          {displayDrivers.map((d) => (
            <TouchableOpacity accessibilityRole="button"
              key={d.id}
              onPress={() => setSelectedDriverIdForAssign(d.id)}
              style={[
                styles.driverPickItem,
                selectedDriverIdForAssign === d.id && styles.driverPickItemSelected,
                rtlRow(isRtl),
              ]}
            >
              <View style={styles.flexOne}>
                <Text style={[styles.driverPickName, rtlText(isRtl)]}>
                  {isRtl ? d.nameAr : d.name}
                </Text>
                <Text style={styles.driverPickSub}>
                  {d.vehicleModel} · {d.transmission.toUpperCase()}
                </Text>
              </View>
              {selectedDriverIdForAssign === d.id && (
                <CheckCircle2 size={18} color={DREVO_COLORS.cobalt} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </DrevoModal>

      {/* Meeting Point Chat Modal */}
      {activeChatSessionId && (
        <BookingMeetingPointChatModal
          isOpen={true}
          bookingId={activeChatSessionId}
          currentRole="center_manager"
          currentUserName={centerSession.user.displayName}
          partnerName={activeChatPartnerName}
          pickupLocation={activeCenter?.address || 'Cairo, Egypt'}
          onClose={() => setActiveChatSessionId(null)}
        />
      )}

      {(selectedCenterId || centerSession?.center?.id) && (
        <DriverPackagesMobileModal
          centerId={(selectedCenterId || centerSession?.center?.id) as string}
          driver={packagesModalDriver}
          isRtl={isRtl}
          onClose={() => setPackagesModalDriver(null)}
          onSaved={async () => {
            const cid = selectedCenterId || centerSession?.center?.id;
            if (cid) await Promise.all([loadCenterLiveData(cid), refreshCenterEcosystem()]);
          }}
          onToast={(msg) => setShowBookingSuccessToast(msg)}
        />
      )}
    </View>
  );
};

// Simple Fallback Icon Component for BarChart3
const BarChart3Icon: React.FC<{ size?: number; color?: string }> = ({ size = 16, color = '#FFFFFF' }) => (
  <Award size={size} color={color} />
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  authContainer: {
    paddingBottom: 60,
  },
  authHeader: {
    paddingHorizontal: 20,
    marginBottom: -20,
  },
  headerTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  langBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  authTitleRow: {
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  authHeading: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  authSubtitle: {
    fontSize: 12,
    color: '#DCE4FF',
    lineHeight: 18,
    marginTop: 4,
  },
  authCard: {
    marginHorizontal: 16,
    padding: 20,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 16,
    ...DREVO_SHADOWS.card,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: DREVO_COLORS.well,
    borderRadius: DREVO_RADII.pillSegmentWrap,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DREVO_RADII.pillSegment,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    ...DREVO_SHADOWS.soft,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  segmentTextActive: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '800',
  },
  formWrap: {
    gap: 12,
  },
  errorBanner: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  errorText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
    textAlign: 'center',
  },
  portalHeader: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  centerBrandWrap: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  centerIconSmall: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTitles: {
    flex: 1,
    gap: 1,
  },
  centerHeadName: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  centerHeadRole: {
    fontSize: 10,
    color: '#DCE4FF',
  },
  headerControlsRow: {
    alignItems: 'center',
    gap: 6,
  },
  langBtnSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  langTextSmall: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  logoutBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPickerScroll: {
    gap: 6,
    paddingVertical: 6,
  },
  centerPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  centerPillActive: {
    backgroundColor: '#FFFFFF',
  },
  centerPillText: {
    fontSize: 11,
    color: '#DCE4FF',
    fontWeight: '600',
  },
  centerPillTextActive: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '800',
  },
  tabsRibbon: {
    gap: 8,
    paddingTop: 8,
    paddingBottom: 4,
  },
  portalTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  portalTabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  portalTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DCE4FF',
  },
  portalTabTextActive: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '900',
  },
  mainScroll: {
    flex: 1,
  },
  mainScrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  tabSection: {
    gap: 14,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 4,
    ...DREVO_SHADOWS.cardSubtle,
  },
  kpiNum: {
    fontSize: 20,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  kpiLabel: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    fontWeight: '600',
  },
  quickActionsBar: {
    gap: 8,
  },
  notifCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 6,
  },
  notifHeader: {
    alignItems: 'center',
    gap: 6,
  },
  notifTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  notifItem: {
    alignItems: 'flex-start',
    gap: 6,
  },
  notifDot: {
    color: DREVO_COLORS.cobalt,
    fontSize: 12,
  },
  notifText: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 16,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  sectionHeadingRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  requestsList: {
    gap: 10,
  },
  requestCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
    ...DREVO_SHADOWS.cardSubtle,
  },
  requestTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  reqStudentInfo: {
    flex: 1,
    gap: 2,
  },
  reqStudentName: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  reqPhone: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  reqPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  reqPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  reqAddressRow: {
    alignItems: 'center',
    gap: 4,
  },
  reqAddressText: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    flex: 1,
  },
  requestActionsRow: {
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  flexBtn: {
    flex: 1,
  },
  waBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#25D366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    padding: 24,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  emptyDesc: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  driversList: {
    gap: 10,
  },
  driverCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
    ...DREVO_SHADOWS.cardSubtle,
  },
  driverTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  driverInfo: {
    flex: 1,
    gap: 2,
  },
  driverNameRow: {
    alignItems: 'center',
    gap: 6,
  },
  driverNameText: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  pendingTag: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  suspendedTag: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
  },
  pendingTagText: {
    color: '#D97706',
  },
  suspendedTagText: {
    color: '#DC2626',
  },
  driverCarText: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  driverAreaRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  driverAreaText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.cobalt,
    flexShrink: 1,
  },
  formFieldGroup: {
    gap: 6,
  },
  formFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  areaChipsWrap: {
    flexWrap: 'wrap',
    gap: 6,
  },
  areaChipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  areaChipBtnActive: {
    borderColor: DREVO_COLORS.cobalt,
    backgroundColor: '#EBF0FF',
  },
  areaChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  areaChipTextActive: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '700',
  },
  driverScoreWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  driverScoreNum: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.amberIcon,
  },
  driverMetaBar: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  driverMetaText: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  driverPhoneText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  driverActionsRow: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    justifyContent: 'flex-end',
    gap: 8,
    flexWrap: 'wrap',
  },
  driverPackagesBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  driverPackagesBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  driverDeleteBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  driverDeleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  driverConfirmRow: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  driverConfirmDeleteBtn: {
    flex: 1,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  driverConfirmDeleteText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  driverCancelDeleteBtn: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverCancelDeleteText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  bookingCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
  },
  bookingTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  bookingStudentName: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  bookingCoach: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  bookingStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
  },
  bookingStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
  },
  bookingTimeRow: {
    alignItems: 'center',
    gap: 6,
  },
  bookingTimeText: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  teamList: {
    gap: 8,
  },
  staffRow: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  staffIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffInfo: {
    flex: 1,
    gap: 2,
  },
  staffName: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  staffRole: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  profileCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
  },
  editorWrap: {
    marginVertical: 4,
  },
  modalForm: {
    gap: 12,
  },
  assignLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    marginBottom: 4,
  },
  driverPickItem: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  driverPickItemSelected: {
    borderColor: DREVO_COLORS.cobalt,
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  flexOne: {
    flex: 1,
  },
  driverPickName: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  driverPickSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
});
