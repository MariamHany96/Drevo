import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  ChevronRight,
  CreditCard,
  Edit3,
  Globe,
  HelpCircle,
  LogOut,
  Phone,
  Repeat,
  ScanFace,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { useMobileNavigation } from '../../navigation/MobileNavigationContext';
import {
  CANONICAL_EGYPT_REGIONS,
  doesAreaMatch,
  resolveAreaBilingualLabels,
} from '../../core/booking/areaMatcher';
import { ApiService } from '../../core/api/apiService';
import {
  normalizeEgyptianMobile,
  validateEgyptianPersonName,
  validateGenderValue,
  validateTransmissionValue,
} from '../../core/validation/egyptianValidation';
import type { Gender, TransmissionType } from '../../core/types';
import {
  Avatar,
  CobaltWaveHeader,
  DrevoButton,
  DrevoLogo,
  DrevoModal,
  NotificationsOverlayModal,
  TextInputField,
} from '../../components';
import { SUPPORT_PHONE } from '../../core/config';
import { EscrowLedgerDrawer } from '../modals/EscrowLedgerDrawer';
import { triggerHaptic, openExternalUrl } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

export const StudentProfileScreen: React.FC = () => {
  const {
    language,
    setLanguage,
    isRtl,
    studentProfile,
    setStudentProfile,
    updateStudentGender,
    packagePass,
    activeSession,
    partnerNotifications,
    faceIdEnabledPhone,
    enableFaceIdForPhone,
    disableFaceId,
    saveAccountSession,
    signOutUser,
    setShowBookingSuccessToast,
  } = useApp();

  const { setActiveTab, setShowAccountSheet, triggerSpotlightGuide } = useMobileNavigation();

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showEscrowLedger, setShowEscrowLedger] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  const [editName, setEditName] = useState(studentProfile.name);
  const [editPhone, setEditPhone] = useState(studentProfile.phone);
  const [editGender, setEditGender] = useState<Gender | ''>(studentProfile.gender || '');
  const [editArea, setEditArea] = useState(studentProfile.area);
  const [editTransmission, setEditTransmission] = useState<TransmissionType>(
    studentProfile.transmission
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileEditError, setProfileEditError] = useState<string | null>(null);

  const studentNotifications = partnerNotifications.filter((n) => n.recipientRole === 'student');
  const unreadCount = studentNotifications.filter((n) => !n.isRead).length;
  const isFaceIdActive = Boolean(faceIdEnabledPhone);

  const openEditProfileModal = () => {
    setEditName(studentProfile.name);
    setEditPhone(studentProfile.phone);
    setEditGender(studentProfile.gender || '');
    setEditArea(studentProfile.area);
    setEditTransmission(studentProfile.transmission);
    setProfileEditError(null);
    setShowEditProfile(true);
  };

  const handleSaveProfile = async () => {
    setProfileEditError(null);

    const nameCheck = validateEgyptianPersonName(editName, 'student');
    if (!nameCheck.valid) {
      setProfileEditError(
        isRtl ? nameCheck.errorAr || 'الاسم غير صحيح' : nameCheck.errorEn || 'Invalid full name'
      );
      return;
    }

    const phoneCheck = normalizeEgyptianMobile(editPhone);
    if (!phoneCheck.valid) {
      setProfileEditError(
        isRtl
          ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح'
          : phoneCheck.errorEn || 'Invalid mobile number'
      );
      return;
    }

    const genderCheck = validateGenderValue(editGender || studentProfile.gender || '', true);
    if (!genderCheck.valid) {
      setProfileEditError(
        isRtl ? genderCheck.errorAr || 'يرجى تحديد النوع' : genderCheck.errorEn || 'Please select gender'
      );
      return;
    }

    const transCheck = validateTransmissionValue(editTransmission, false);
    if (!transCheck.valid) {
      setProfileEditError(
        isRtl ? transCheck.errorAr || 'اختر ناقل الحركة' : transCheck.errorEn || 'Invalid transmission'
      );
      return;
    }

    setSavingProfile(true);
    try {
      const areaStr = editArea || CANONICAL_EGYPT_REGIONS[0].en;
      const labels = resolveAreaBilingualLabels(areaStr);
      const areaKeys = areaStr
        .split(/[,،]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const areasEnList = areaKeys.map((a) => resolveAreaBilingualLabels(a).en);
      const areasArList = areaKeys.map((a) => resolveAreaBilingualLabels(a).ar);
      const resolvedGender: Gender = genderCheck.value === 'female' ? 'female' : 'male';
      const nextProfile = {
        ...studentProfile,
        id: studentProfile.id || '',
        name: nameCheck.value,
        phone: phoneCheck.e164,
        gender: resolvedGender,
        area: labels.en,
        areaAr: labels.ar,
        areas: areasEnList,
        areasAr: areasArList,
        transmission: transCheck.value as TransmissionType,
        onboarded: true,
      };

      const saveRes = await ApiService.saveStudentWithResult(nextProfile);
      if (!saveRes.success) {
        setProfileEditError(
          isRtl
            ? saveRes.errorAr || saveRes.error || 'تعذر حفظ تعديلات الملف الشخصي'
            : saveRes.error || 'Could not update profile'
        );
        return;
      }

      const mergedProfile = { ...nextProfile, ...(saveRes.student || {}) };
      setStudentProfile(mergedProfile);
      updateStudentGender(resolvedGender);
      await saveAccountSession(mergedProfile);
      setShowEditProfile(false);
      triggerHaptic('success');
      setShowBookingSuccessToast(
        isRtl ? 'تم تحديث بيانات ملفك الشخصي بنجاح ✓' : 'Profile updated successfully ✓'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleFaceId = async () => {
    triggerHaptic('light');
    if (isFaceIdActive) {
      await disableFaceId();
      setShowBookingSuccessToast(
        isRtl ? 'تم إيقاف قفل التطبيق' : 'App lock is off'
      );
    } else {
      const ok = await enableFaceIdForPhone(studentProfile.phone);
      setShowBookingSuccessToast(
        ok
          ? isRtl ? 'تم تفعيل قفل التطبيق.' : 'App lock is on.'
          : isRtl ? 'لم يتم التفعيل. فعّل بصمة الوجه أو الإصبع في إعدادات الهاتف ثم حاول مرة أخرى.' : 'Not turned on. Set up face or fingerprint unlock in your phone settings, then try again.'
      );
    }
  };

  const faqs = [
    {
      qEn: 'How is my package payment protected?',
      qAr: 'كيف تتم حماية مبلغ الباقة؟',
      aEn: 'Drevo keeps your package payment. The coach earns each lesson only after it is completed.',
      aAr: 'يحتفظ دريفو بمبلغ الباقة، ولا يستحق المدرب أجر أي حصة إلا بعد إتمامها.',
    },
    {
      qEn: 'What is the cancellation & reschedule policy?',
      qAr: 'ما هي سياسة إلغاء وتعديل مواعيد الحصص؟',
      aEn: 'Free cancel or reschedule 6+ hours before your lesson (100% credit restored). Cancelling 2–6 hours before refunds 50% of the lesson price; under 2 hours is locked.',
      aAr: 'إلغاء وتعديل مجاني قبل الحصة بـ ٦ ساعات على الأقل (استرداد كامل الرصيد). الإلغاء قبل ٢ إلى ٦ ساعات يعيد ٥٠٪ من سعر الحصة، وتُغلق التعديلات قبل ساعتين من البدء.',
    },
  ];

  const handleReplaySpotlight = () => {
    setShowGuideModal(false);
    setTimeout(() => {
      triggerSpotlightGuide();
    }, 80);
  };

  const myCoachSubtitle = packagePass
    ? `${isRtl ? packagePass.instructorNameAr : packagePass.instructorName} · ${
        packagePass.sessions.filter((s) => s.status === 'completed').length
      }/${packagePass.totalSessions}`
    : activeSession
    ? `${isRtl ? activeSession.instructorNameAr || activeSession.instructorName : activeSession.instructorName}`
    : isRtl
    ? 'لم يتم اختيار مدرب بعد'
    : 'Not chosen yet · Browse verified coaches';

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Drevo Cobalt Hero Header */}
        <CobaltWaveHeader variant="hero" paddingBottom={56} isRtl={isRtl}>
          <View style={styles.heroInner}>
            <View style={[styles.heroTopBar, rtlRow(isRtl)]}>
              <DrevoLogo variant="light" size="xs" />
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.82}
                onPress={() => {
                  triggerHaptic('light');
                  setLanguage(language === 'en' ? 'ar' : 'en');
                }}
                style={styles.langPillBtn}
              >
                <Text style={styles.langPillText}>
                  {language === 'en' ? 'عربي' : 'English'}
                </Text>
              </TouchableOpacity>
            </View>

            <View>
              <Text style={[styles.heroTitle, rtlText(isRtl)]}>
                {isRtl ? 'حسابي' : 'Profile'}
              </Text>
              <Text style={[styles.heroSubtitle, rtlText(isRtl)]}>
                {isRtl ? 'إدارة الحساب، المدفوعات، والإعدادات' : 'Account, payments & preferences'}
              </Text>
            </View>
          </View>
        </CobaltWaveHeader>

        {/* Overlapping Content Container */}
        <View style={styles.bodyOverlap}>
          {/* White Clickable User Card */}
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.86}
            onPress={openEditProfileModal}
            style={[styles.userCard, DREVO_SHADOWS.card, rtlRow(isRtl)]}
          >
            <Avatar
              name={studentProfile.name || 'DM'}
              size="lg"
              verified={studentProfile.idVerified}
            />

            <View style={styles.userInfo}>
              <Text style={[styles.userName, rtlText(isRtl)]} numberOfLines={1}>
                {studentProfile.name?.trim() || (isRtl ? 'متدرب دريفو' : 'Drevo Learner')}
              </Text>
              <Text
                style={[styles.userPhone, isRtl && { textAlign: 'right' }]}
                numberOfLines={1}
              >
                {studentProfile.phone || (isRtl ? 'لم يتم تسجيل رقم هاتف' : 'No phone registered')}
              </Text>
              <Text style={[styles.userMeta, rtlText(isRtl)]} numberOfLines={1}>
                {isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}
                {' · '}
                {studentProfile.transmission === 'manual'
                  ? isRtl
                    ? 'مانيوال'
                    : 'Manual'
                  : isRtl
                  ? 'أوتوماتيك'
                  : 'Automatic'}
                {' · '}
                <Text style={styles.userHours}>
                  {studentProfile.completedHours}/{studentProfile.totalRequiredHours}{' '}
                  {isRtl ? 'س' : 'h'}
                </Text>
              </Text>
            </View>

            <View style={styles.editIconBox}>
              <Edit3 size={16} color={DREVO_COLORS.cobalt} />
            </View>
          </TouchableOpacity>

          {/* Group 1: My Coach */}
          <View style={styles.menuGroup}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => setActiveTab(packagePass || activeSession ? 'lessons' : 'coaches')}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={styles.menuIconBox}>
                <Award size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]}>
                  {isRtl ? 'مدربي' : 'My coach'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]} numberOfLines={1}>
                  {myCoachSubtitle}
                </Text>
              </View>
              <View style={rtlFlip(isRtl)}>
                <ChevronRight size={16} color={DREVO_COLORS.inkMuted} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Group 2: Payments, Notifications, Language */}
          <View style={styles.menuGroup}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => setShowEscrowLedger(true)}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={styles.menuIconBox}>
                <CreditCard size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]}>
                  {isRtl ? 'المدفوعات' : 'Payments'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl
                    ? 'سجل الدفع والمبالغ المستردة'
                    : 'Payments and refunds'}
                </Text>
              </View>
              <View style={rtlFlip(isRtl)}>
                <ChevronRight size={16} color={DREVO_COLORS.inkMuted} />
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => setShowNotificationsModal(true)}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={styles.menuIconBox}>
                <Bell size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]}>
                  {isRtl ? 'الإشعارات' : 'Notifications'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]} numberOfLines={1}>
                  {unreadCount > 0
                    ? isRtl
                      ? `${unreadCount} غير مقروءة`
                      : `${unreadCount} unread updates`
                    : isRtl
                    ? 'تذكير الحصص وتنبيهات الدفع'
                    : 'Lesson reminders and payout updates'}
                </Text>
              </View>
              <View style={[styles.notifTrailing, rtlRow(isRtl)]}>
                {unreadCount > 0 ? (
                  <View style={styles.unreadPill}>
                    <Text style={styles.unreadPillText}>{unreadCount}</Text>
                  </View>
                ) : null}
                <View style={rtlFlip(isRtl)}>
                  <ChevronRight size={16} color={DREVO_COLORS.inkMuted} />
                </View>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => {
                triggerHaptic('light');
                setLanguage(isRtl ? 'en' : 'ar');
              }}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={styles.menuIconBox}>
                <Globe size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]}>
                  {isRtl ? 'اللغة' : 'Language'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]}>
                  {isRtl ? 'العربية' : 'English'}
                </Text>
              </View>
              <Text style={styles.langActionText}>
                {isRtl ? 'English' : 'العربية'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Group 3: Face ID (56x32 switch), App guide, Help */}
          <View style={styles.menuGroup}>
            <View style={[styles.menuRow, rtlRow(isRtl)]}>
              <View style={styles.menuIconBox}>
                <ScanFace size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]}>
                  {isRtl ? 'قفل التطبيق بالبصمة' : 'Lock the app'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]}>
                  {isFaceIdActive
                    ? isRtl
                      ? 'مفعّل على هذا الجهاز'
                      : 'On for this device'
                    : isRtl
                    ? 'اطلب بصمة الوجه أو الإصبع عند فتح التطبيق'
                    : 'Ask for face or fingerprint when the app opens'}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleToggleFaceId}
                accessibilityRole="switch"
                accessibilityState={{ checked: isFaceIdActive }}
                accessibilityLabel={isRtl ? 'قفل التطبيق بالبصمة' : 'Lock the app'}
                style={styles.switchHitArea}
              >
                <View
                  style={[
                    styles.switchTrack,
                    { backgroundColor: isFaceIdActive ? DREVO_COLORS.cobalt : DREVO_COLORS.borderStrong },
                  ]}
                >
                  <View
                    style={[
                      styles.switchThumb,
                      { transform: [{ translateX: isFaceIdActive ? 24 : 0 }] },
                    ]}
                  />
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => setShowGuideModal(true)}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={styles.menuIconBox}>
                <BookOpen size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]}>
                  {isRtl ? 'دليل التطبيق' : 'App guide'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]}>
                  {isRtl ? 'عرض الجولة السريعة للتطبيق' : 'Replay the quick tour'}
                </Text>
              </View>
              <View style={rtlFlip(isRtl)}>
                <ChevronRight size={16} color={DREVO_COLORS.inkMuted} />
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => setShowHelpModal(true)}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={styles.menuIconBox}>
                <HelpCircle size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]}>
                  {isRtl ? 'المساعدة والدعم' : 'Help & support'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]}>
                  {isRtl ? 'الأسئلة الشائعة والتواصل' : 'Questions and contact'}
                </Text>
              </View>
              <View style={rtlFlip(isRtl)}>
                <ChevronRight size={16} color={DREVO_COLORS.inkMuted} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Group 4: Switch Portal & Sign out */}
          <View style={styles.menuGroup}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => setShowAccountSheet(true)}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={styles.menuIconBox}>
                <Repeat size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[styles.menuTitle, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? 'إعدادات الحساب' : 'Account settings'}
                </Text>
                <Text style={[styles.menuSubtitle, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? 'الإشعارات، الإبلاغ عن مشكلة، حذف الحساب' : 'Notifications, report a problem, delete account'}
                </Text>
              </View>
              <View style={rtlFlip(isRtl)}>
                <ChevronRight size={16} color={DREVO_COLORS.inkMuted} />
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={signOutUser}
              style={[styles.menuRow, rtlRow(isRtl)]}
            >
              <View style={[styles.menuIconBox, { backgroundColor: DREVO_COLORS.crimsonSoft }]}>
                <LogOut size={18} color={DREVO_COLORS.crimson} />
              </View>
              <Text style={[styles.signOutText, rtlText(isRtl)]}>
                {isRtl ? 'تسجيل الخروج' : 'Sign out'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Modal 1: Edit Profile */}
      <DrevoModal
        visible={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        isRtl={isRtl}
        title={isRtl ? 'تعديل الملف الشخصي' : 'Edit Profile'}
        subtitle={isRtl ? 'بيانات المتدرب ومنطقة التدريب' : 'Update your learner details and zone'}
      >
        {profileEditError ? (
          <View style={[styles.errorBanner, rtlRow(isRtl)]}>
            <AlertCircle size={16} color={DREVO_COLORS.crimson} />
            <Text style={[styles.errorBannerText, rtlText(isRtl)]}>{profileEditError}</Text>
          </View>
        ) : null}

        <TextInputField
          label={isRtl ? 'الاسم الكامل' : 'Full name'}
          value={editName}
          onChangeText={setEditName}
          placeholder={isRtl ? 'الاسم الكامل' : 'Full name'}
          isRtl={isRtl}
        />

        <TextInputField
          label={isRtl ? 'رقم الهاتف' : 'Phone number'}
          value={editPhone}
          onChangeText={setEditPhone}
          keyboardType="phone-pad"
          placeholder="+20 100 000 0000"
          isRtl={isRtl}
          ltrValue
        />

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'النوع (لتخصيص قائمة المدربين)' : 'Gender'}
          </Text>
          <View style={[styles.twoColGrid, rtlRow(isRtl)]}>
            {(['male', 'female'] as const).map((g) => {
              const active = editGender === g;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={g}
                  activeOpacity={0.82}
                  onPress={() => setEditGender(g)}
                  style={[styles.choiceBtn, active && styles.choiceBtnActive]}
                >
                  <Text style={[styles.choiceBtnText, active && styles.choiceBtnTextActive]}>
                    {g === 'male' ? (isRtl ? 'ذكر' : 'Male') : isRtl ? 'أنثى' : 'Female'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'ناقل الحركة' : 'Transmission'}
          </Text>
          <View style={[styles.twoColGrid, rtlRow(isRtl)]}>
            {(['automatic', 'manual'] as const).map((tr) => {
              const active = editTransmission === tr;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={tr}
                  activeOpacity={0.82}
                  onPress={() => setEditTransmission(tr)}
                  style={[styles.choiceBtn, active && styles.choiceBtnActive]}
                >
                  <Text style={[styles.choiceBtnText, active && styles.choiceBtnTextActive]}>
                    {tr === 'automatic'
                      ? isRtl
                        ? 'أوتوماتيك'
                        : 'Automatic'
                      : isRtl
                      ? 'مانيوال'
                      : 'Manual'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'مناطق التدريب' : 'Training zones'}
          </Text>
          <View style={[styles.zonesWrap, rtlRow(isRtl)]}>
            {CANONICAL_EGYPT_REGIONS.map((reg) => {
              const selected = doesAreaMatch([reg.en, reg.ar], [editArea]);
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={reg.key}
                  activeOpacity={0.8}
                  onPress={() => {
                    const currentList = CANONICAL_EGYPT_REGIONS.filter((r) =>
                      doesAreaMatch([r.en, r.ar], [editArea])
                    ).map((r) => r.en);
                    const exists = currentList.includes(reg.en);
                    const nextList = exists
                      ? currentList.length > 1
                        ? currentList.filter((item) => item !== reg.en)
                        : currentList
                      : [...currentList, reg.en];
                    setEditArea(nextList.join(', '));
                  }}
                  style={[styles.zonePill, selected && styles.zonePillActive]}
                >
                  <Text style={[styles.zonePillText, selected && styles.zonePillTextActive]}>
                    {isRtl ? reg.ar : reg.en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={[styles.modalBtnsRow, rtlRow(isRtl)]}>
          <View style={{ flex: 1 }}>
            <DrevoButton
              variant="secondary"
              size="lg"
              fullWidth
              onPress={() => setShowEditProfile(false)}
              isRtl={isRtl}
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </DrevoButton>
          </View>
          <View style={{ flex: 1 }}>
            <DrevoButton
              variant="primary"
              size="lg"
              fullWidth
              loading={savingProfile}
              onPress={handleSaveProfile}
              isRtl={isRtl}
            >
              {isRtl ? 'حفظ التعديلات' : 'Save Changes'}
            </DrevoButton>
          </View>
        </View>
      </DrevoModal>

      {/* Modal 2: Escrow Ledger Drawer */}
      {showEscrowLedger ? (
        <EscrowLedgerDrawer onClose={() => setShowEscrowLedger(false)} />
      ) : null}

      {/* Modal 3: Notifications Overlay */}
      <NotificationsOverlayModal
        visible={showNotificationsModal}
        onClose={() => setShowNotificationsModal(false)}
      />

      {/* Modal 4: Help & Support */}
      <DrevoModal
        visible={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        isRtl={isRtl}
        title={isRtl ? 'مركز المساعدة والدعم' : 'Help & Support'}
        subtitle={isRtl ? 'أسئلة شائعة' : 'Frequently asked questions'}
      >
        {SUPPORT_PHONE ? (
          <DrevoButton isRtl={isRtl} onPress={() => void openExternalUrl(`tel:${SUPPORT_PHONE}`)} leftIcon={<Phone size={16} color="#FFFFFF" />}>
            {`${isRtl ? 'اتصل بالدعم' : 'Call support'} ${SUPPORT_PHONE}`}
          </DrevoButton>
        ) : null}

        <View style={styles.faqList}>
          {faqs.map((f, idx) => {
            const open = openFaqIndex === idx;
            return (
              <View key={idx} style={styles.faqCard}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => setOpenFaqIndex(open ? -1 : idx)}
                  style={[styles.faqBtn, rtlRow(isRtl)]}
                >
                  <Text style={[styles.faqQ, rtlText(isRtl)]}>
                    {isRtl ? f.qAr : f.qEn}
                  </Text>
                  <View style={open ? { transform: [{ rotate: '90deg' }] } : rtlFlip(isRtl)}>
                    <ChevronRight size={16} color={DREVO_COLORS.inkMuted} />
                  </View>
                </TouchableOpacity>
                {open ? (
                  <View style={styles.faqAnswerWrap}>
                    <Text style={[styles.faqAnswer, rtlText(isRtl)]}>
                      {isRtl ? f.aAr : f.aEn}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </DrevoModal>

      {/* Modal 5: App Walkthrough Guide */}
      <DrevoModal
        visible={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        isRtl={isRtl}
        title={isRtl ? 'دليل رحلة التعلم في دريفو' : 'Drevo App Guide'}
        subtitle={isRtl ? '٣ خطوات واضحة للقيادة بثقة' : '3 clear steps to driving mastery'}
      >
        <View style={styles.guideList}>
          {[
            {
              step: '01',
              titleEn: 'Pick your regional package & coach',
              titleAr: 'اختر باقة منطقتك والمدرب المناسب',
              descEn: 'Compare verified coaches, reels, and schedule shifts strictly in your zone.',
              descAr: 'قارن المدربين المعتمدين والفيديوهات والمواعيد في منطقتك فقط.',
            },
            {
              step: '02',
              titleEn: 'Pay once, protected per lesson',
              titleAr: 'ادفع مرة واحدة بأمان',
              descEn: 'InstaPay, Visa/Meeza, Vodafone Cash or Fawry — the coach is paid lesson by lesson.',
              descAr: 'إنستاباي أو البطاقات أو المحافظ أو فوري بأمان كامل حصة بحصة.',
            },
            {
              step: '03',
              titleEn: 'Practise and fill your Skill Passport',
              titleAr: 'تدرب واملأ جواز المهارات',
              descEn: 'Track completed hours, master driving skills, and prepare with Moroor mock exams.',
              descAr: 'تابع الساعات المتقنة وتجهيز اختبار المرور النظري والعملي.',
            },
          ].map((g) => (
            <View key={g.step} style={[styles.guideCard, rtlRow(isRtl)]}>
              <Text style={styles.guideStepNum}>{g.step}</Text>
              <View style={styles.guideStepBody}>
                <Text style={[styles.guideStepTitle, rtlText(isRtl)]}>
                  {isRtl ? g.titleAr : g.titleEn}
                </Text>
                <Text style={[styles.guideStepDesc, rtlText(isRtl)]}>
                  {isRtl ? g.descAr : g.descEn}
                </Text>
              </View>
            </View>
          ))}

          <DrevoButton
            variant="primary"
            size="lg"
            fullWidth
            isRtl={isRtl}
            onPress={handleReplaySpotlight}
          >
            {isRtl ? 'تشغيل الجولة التفاعلية الآن' : 'Replay Interactive Tour Now'}
          </DrevoButton>
        </View>
      </DrevoModal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  heroInner: {
    gap: 12,
  },
  heroTopBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  langPillBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: '#DCE4FF',
    marginTop: 2,
  },
  bodyOverlap: {
    marginTop: -40,
    paddingHorizontal: 20,
    gap: 16,
    zIndex: 10,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    alignItems: 'center',
    gap: 14,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  userPhone: {
    ...DREVO_TYPE.mono,
    fontSize: 13,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
    writingDirection: 'ltr',
  },
  userMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  userHours: {
    ...DREVO_TYPE.mono,
    color: DREVO_COLORS.cobalt,
    fontWeight: '700',
  },
  editIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuGroup: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    overflow: 'hidden',
  },
  menuRow: {
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 14,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowText: {
    flex: 1,
    minWidth: 0,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  menuSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: DREVO_COLORS.border,
  },
  notifTrailing: {
    alignItems: 'center',
    gap: 8,
  },
  unreadPill: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadPillText: {
    ...DREVO_TYPE.mono,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  langActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  switchHitArea: {
    width: 56,
    height: 44,
    justifyContent: 'center',
  },
  switchTrack: {
    width: 56,
    height: 32,
    borderRadius: 16,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    ...DREVO_SHADOWS.soft,
  },
  signOutText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
  },
  errorBanner: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  twoColGrid: {
    gap: 10,
  },
  choiceBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  choiceBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  choiceBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  choiceBtnTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  zonesWrap: {
    flexWrap: 'wrap',
    gap: 6,
  },
  zonePill: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zonePillActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  zonePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  zonePillTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  modalBtnsRow: {
    gap: 10,
    paddingTop: 6,
  },
  hotlineBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hotlineLeft: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  hotlineIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotlineTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  hotlineNum: {
    ...DREVO_TYPE.mono,
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  faqList: {
    gap: 8,
  },
  faqCard: {
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  faqBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  faqQ: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  faqAnswerWrap: {
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
  },
  faqAnswer: {
    fontSize: 11,
    lineHeight: 17,
    color: DREVO_COLORS.inkMuted,
  },
  guideList: {
    gap: 10,
  },
  guideCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
    alignItems: 'flex-start',
  },
  guideStepNum: {
    ...DREVO_TYPE.mono,
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  guideStepBody: {
    flex: 1,
    gap: 2,
  },
  guideStepTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  guideStepDesc: {
    fontSize: 11,
    lineHeight: 16,
    color: DREVO_COLORS.inkMuted,
  },
});
