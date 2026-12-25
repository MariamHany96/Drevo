import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { useMobileNavigation } from '@navigation/MobileNavigationContext';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels, doesAreaMatch } from '@core/booking/areaMatcher';
import { ApiService } from '@core/api/apiService';
import {
  normalizeEgyptianMobile,
  validateEgyptianPersonName,
  validateGenderValue,
  validateTransmissionValue,
} from '@core/validation/egyptianValidation';
import { Avatar, Button, DrevoLogo, ErrorBanner, Modal } from '@shared/ui';
import { EscrowLedgerDrawer } from '@features/learn/EscrowLedgerDrawer';
import { DrevoNotificationsOverlay } from '@features/notifications/NotificationsModalOrDrawer';
import { SUPPORT_PHONE } from '@core/config';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
import { isNativePlatform, triggerHaptic } from '@platform/nativeBridge';
import markWhiteImg from '@assets/drevo/markWhite.png';
import {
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
  User,
} from 'lucide-react';
import type { Gender, TransmissionType } from '@core/types';

export const StudentProfileView: React.FC = () => {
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
    saveAccountSession,
    signOutUser,
    setShowBookingSuccessToast,
  } = useApp();

  const { setActiveTab, setShowAccountSheet } = useMobileNavigation();
  const isNative = isNativePlatform();

  // Sub-modals / Drawers matching Drevo Profile sub-screens (09_editProfile, 25_payments, 20_notifications, 11_help, Guide)
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showEscrowLedger, setShowEscrowLedger] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  // Edit profile form state
  const [editName, setEditName] = useState(studentProfile.name);
  const [editPhone, setEditPhone] = useState(studentProfile.phone);
  const [editGender, setEditGender] = useState<Gender | ''>(studentProfile.gender || '');
  const [editArea, setEditArea] = useState(studentProfile.area);
  const [editTransmission, setEditTransmission] = useState<TransmissionType>(studentProfile.transmission);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileEditError, setProfileEditError] = useState<string | null>(null);

  const studentNotifications = partnerNotifications.filter((n) => n.recipientRole === 'student');
  const unreadCount = studentNotifications.filter((n) => !n.isRead).length;

  const openEditProfileModal = () => {
    setEditName(studentProfile.name);
    setEditPhone(studentProfile.phone);
    setEditGender(studentProfile.gender || '');
    setEditArea(studentProfile.area);
    setEditTransmission(studentProfile.transmission);
    setProfileEditError(null);
    setShowEditProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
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
        isRtl ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح' : phoneCheck.errorEn || 'Invalid mobile number'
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
      const areaKeys = areaStr.split(/[,،]+/).map((s) => s.trim()).filter(Boolean);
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
    setActiveTab('home');
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('drevo-replay-guide'));
    }, 80);
  };

  return (
    <div data-testid="student-profile-view" className="bg-[#F6F7FA] min-h-full pb-8 space-y-4">
      {/* Drevo Cobalt Hero Header (cardBg + Waves + markWhite + Logo) */}
      <div className="yd-herohead text-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-14 relative rounded-b-[28px] overflow-hidden shrink-0">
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
                className="h-9 px-3 rounded-full bg-white/14 hover:bg-white/24 border border-white/35 text-white text-[12px] font-bold cursor-pointer yd-press"
              >
                {language === 'en' ? 'عربي' : 'English'}
              </button>
            </div>
          </div>

          <div>
            <h1 className="text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-white">
              {isRtl ? 'حسابي' : 'Profile'}
            </h1>
            <p className="text-[14px] leading-[20px] font-medium text-[#DCE4FF] mt-0.5">
              {isRtl ? 'إدارة الحساب، المدفوعات، والإعدادات' : 'Account, payments & preferences'}
            </p>
          </div>
        </div>
      </div>

      <div className="-mt-10 px-5 max-w-lg mx-auto space-y-4 relative z-10">
        {/* White Clickable User Card */}
        <button
          type="button"
          onClick={openEditProfileModal}
          className="w-full text-start bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors cursor-pointer yd-press yd-card-shadow"
        >
        <div className="w-[60px] h-[60px] rounded-full bg-[#0044FC] text-white flex items-center justify-center shrink-0 overflow-hidden">
          <Avatar
            name={studentProfile.name || 'DM'}
            size="lg"
            verified={studentProfile.idVerified}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[18px] leading-6 font-extrabold text-[#0A1230] truncate">
            {studentProfile.name?.trim() || (isRtl ? 'متدرب دريفو' : 'Drevo Learner')}
          </h2>
          <p dir="ltr" className="text-[13px] font-mono tabular-nums text-[#5F6582] mt-0.5 text-start">
            {studentProfile.phone || (isRtl ? 'لم يتم تسجيل رقم هاتف' : 'No phone registered')}
          </p>
          <p className="text-[12px] font-semibold text-[#5F6582] mt-0.5 truncate">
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
            <span className="font-mono tabular-nums text-[#0044FC]">
              {studentProfile.completedHours}/{studentProfile.totalRequiredHours} {isRtl ? 'س' : 'h'}
            </span>
          </p>
        </div>
        <div className="w-9 h-9 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
          <Edit3 className="w-4 h-4" />
        </div>
      </button>

      {!isNative && <PWAInstallButton variant="banner" />}

      {/* Group 1: My Coach */}
      <div className="bg-white border border-[#E4E7EF] rounded-[20px] divide-y divide-[#E4E7EF] overflow-hidden">
        <button
          type="button"
          onClick={() => setActiveTab(packagePass || activeSession ? 'lessons' : 'coaches')}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
            <Award className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block">
              {isRtl ? 'مدربي' : 'My coach'}
            </span>
            <span className="text-[13px] font-medium text-[#5F6582] block truncate">
              {packagePass
                ? `${isRtl ? packagePass.instructorNameAr : packagePass.instructorName} · ${packagePass.sessions.filter((s) => s.status === 'completed').length}/${packagePass.totalSessions}`
                : activeSession
                ? `${isRtl ? activeSession.instructorNameAr || activeSession.instructorName : activeSession.instructorName}`
                : isRtl
                ? 'لم يتم اختيار مدرب بعد'
                : 'Not chosen yet · Browse verified coaches'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#5F6582] rtl:rotate-180 shrink-0" />
        </button>
      </div>

      {/* Group 2: Payments, Notifications, Language */}
      <div className="bg-white border border-[#E4E7EF] rounded-[20px] divide-y divide-[#E4E7EF] overflow-hidden">
        <button
          type="button"
          data-testid="profile-payments-btn"
          onClick={() => setShowEscrowLedger(true)}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
            <CreditCard className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block">
              {isRtl ? 'المدفوعات' : 'Payments'}
            </span>
            <span className="text-[13px] font-medium text-[#5F6582] block tabular-nums">
              {isRtl
                ? 'سجل الدفع والمبالغ المستردة'
                : 'Payments and refunds'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#5F6582] rtl:rotate-180 shrink-0" />
        </button>

        <button
          type="button"
          data-testid="profile-notifications-btn"
          onClick={() => setShowNotificationsModal(true)}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
            <Bell className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block">
              {isRtl ? 'الإشعارات' : 'Notifications'}
            </span>
            <span className="text-[13px] font-medium text-[#5F6582] block">
              {unreadCount > 0
                ? isRtl
                  ? `${unreadCount} غير مقروءة`
                  : `${unreadCount} unread updates`
                : isRtl
                ? 'تذكير الحصص وتنبيهات الدفع'
                : 'Lesson reminders and payout updates'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {unreadCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#0044FC] text-white text-[11px] font-mono font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-[#5F6582] rtl:rotate-180" />
          </div>
        </button>

        <button
          type="button"
          data-testid="profile-language-toggle"
          onClick={() => {
            triggerHaptic('light');
            setLanguage(isRtl ? 'en' : 'ar');
          }}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
            <Globe className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block">
              {isRtl ? 'اللغة' : 'Language'}
            </span>
            <span className="text-[13px] font-medium text-[#5F6582] block">
              {isRtl ? 'العربية' : 'English'}
            </span>
          </div>
          <span className="text-[13px] font-bold text-[#0044FC] shrink-0">
            {isRtl ? 'English' : 'العربية'}
          </span>
        </button>
      </div>

      {/* Group 3: App guide, Help */}
      <div className="bg-white border border-[#E4E7EF] rounded-[20px] divide-y divide-[#E4E7EF] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
            <BookOpen className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block">
              {isRtl ? 'دليل التطبيق' : 'App guide'}
            </span>
            <span className="text-[13px] font-medium text-[#5F6582] block">
              {isRtl ? 'عرض الجولة السريعة للتطبيق' : 'Replay the quick tour'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#5F6582] rtl:rotate-180 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setShowHelpModal(true)}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
            <HelpCircle className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block">
              {isRtl ? 'المساعدة والدعم' : 'Help & support'}
            </span>
            <span className="text-[13px] font-medium text-[#5F6582] block">
              {isRtl ? 'الأسئلة الشائعة والتواصل' : 'Questions and contact'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#5F6582] rtl:rotate-180 shrink-0" />
        </button>
      </div>

      {/* Group 4: Switch Portal & Sign out */}
      <div className="bg-white border border-[#E4E7EF] rounded-[20px] divide-y divide-[#E4E7EF] overflow-hidden">
        <button
          type="button"
          data-testid="profile-switch-mode-btn"
          onClick={() => setShowAccountSheet(true)}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
            <Repeat className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block truncate">
              {isRtl ? 'إعدادات الحساب' : 'Account settings'}
            </span>
            <span className="text-[13px] font-medium text-[#5F6582] block truncate">
              {isRtl ? 'الإشعارات، الإبلاغ عن مشكلة، حذف الحساب' : 'Notifications, report a problem, delete account'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#5F6582] rtl:rotate-180 shrink-0" />
        </button>

        <button
          type="button"
          data-testid="profile-sign-out-btn"
          onClick={signOutUser}
          className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3.5 hover:bg-[#FFF5F5] transition-colors text-start cursor-pointer"
        >
          <div className="w-10 h-10 rounded-[12px] bg-[#FDECEA] text-[#B42318] flex items-center justify-center shrink-0">
            <LogOut className="w-[18px] h-[18px]" />
          </div>
          <span className="text-[15px] font-bold text-[#B42318] flex-1">
            {isRtl ? 'تسجيل الخروج' : 'Sign out'}
          </span>
        </button>
      </div>
      </div>

      {/* Modal 1: Edit Profile (09_editProfile) */}
      <Modal
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        title={isRtl ? 'تعديل الملف الشخصي' : 'Edit Profile'}
        subtitle={isRtl ? 'بيانات المتدرب ومنطقة التدريب' : 'Update your learner details and zone'}
        icon={<User className="w-4 h-4" />}
        maxWidth="md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          {profileEditError && <ErrorBanner message={profileEditError} />}
          <div>
            <label className="block text-[13px] font-semibold text-[#0A1230] mb-1.5">
              {isRtl ? 'الاسم الكامل' : 'Full name'}
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
              className="w-full min-h-[52px] px-4 rounded-[14px] bg-white border-[1.5px] border-[#C9CEDB] text-[15px] font-medium text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]/55"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#0A1230] mb-1.5">
              {isRtl ? 'رقم الهاتف' : 'Phone number'}
            </label>
            <input
              type="tel"
              dir="ltr"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full min-h-[52px] px-4 rounded-[14px] bg-white border-[1.5px] border-[#C9CEDB] text-[15px] font-mono tabular-nums font-medium text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]/55"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#0A1230] mb-1.5">
              {isRtl ? 'النوع (لتخصيص قائمة المدربين)' : 'Gender'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['male', 'female'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setEditGender(g)}
                  className={`min-h-[48px] px-3 py-2 rounded-[14px] border text-xs font-bold cursor-pointer transition-colors yd-press ${
                    editGender === g
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:bg-[#F6F7FA]'
                  }`}
                >
                  {g === 'male' ? (isRtl ? 'ذكر' : 'Male') : isRtl ? 'أنثى' : 'Female'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#0A1230] mb-1.5">
              {isRtl ? 'ناقل الحركة' : 'Transmission'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['automatic', 'manual'] as const).map((tr) => (
                <button
                  key={tr}
                  type="button"
                  onClick={() => setEditTransmission(tr)}
                  className={`min-h-[48px] px-3 py-2 rounded-[14px] border text-xs font-bold cursor-pointer transition-colors yd-press ${
                    editTransmission === tr
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white text-[#0A1230] border-[#E4E7EF] hover:bg-[#F6F7FA]'
                  }`}
                >
                  {tr === 'automatic' ? (isRtl ? 'أوتوماتيك' : 'Automatic') : isRtl ? 'مانيوال' : 'Manual'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#0A1230] mb-1.5">
              {isRtl ? 'مناطق التدريب' : 'Training zones'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CANONICAL_EGYPT_REGIONS.map((reg) => {
                const selected = doesAreaMatch([reg.en, reg.ar], [editArea]);
                return (
                  <button
                    key={reg.key}
                    type="button"
                    onClick={() => {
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
                    className={`min-h-[38px] px-3 rounded-full border text-xs font-bold cursor-pointer transition-colors ${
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

          <div className="flex items-center gap-2.5 pt-2">
            <Button type="button" variant="secondary" size="lg" fullWidth onClick={() => setShowEditProfile(false)}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" size="lg" fullWidth loading={savingProfile}>
              {isRtl ? 'حفظ التعديلات' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Escrow Ledger Drawer (25_payments) */}
      {showEscrowLedger && <EscrowLedgerDrawer onClose={() => setShowEscrowLedger(false)} />}

      {/* Modal 3: Prototype-Matched Notifications Screen (scr.notifications) */}
      <DrevoNotificationsOverlay
        isOpen={showNotificationsModal}
        onClose={() => setShowNotificationsModal(false)}
        roleFilter="student"
        onOpenCoachOrSession={() => {
          setShowNotificationsModal(false);
          setActiveTab(packagePass || activeSession ? 'lessons' : 'coaches');
        }}
      />

      {/* Modal 4: Help & Support (11_help) */}
      <Modal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        title={isRtl ? 'مركز المساعدة والدعم' : 'Help & Support'}
        subtitle={isRtl ? 'أسئلة شائعة' : 'Frequently asked questions'}
        icon={<HelpCircle className="w-4 h-4" />}
        maxWidth="md"
      >
        <div className="space-y-3">
          {SUPPORT_PHONE && (
            <a href={`tel:${SUPPORT_PHONE}`} className="p-3.5 rounded-2xl bg-[#EBF0FF] border border-[#D6E0FF] flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#0044FC] text-white flex items-center justify-center shrink-0"><Phone className="w-4 h-4" /></span>
              <span className="text-xs font-extrabold text-[#0A1230]">{isRtl ? 'اتصل بالدعم' : 'Call support'} <span dir="ltr" className="font-mono text-[#0044FC]">{SUPPORT_PHONE}</span></span>
            </a>
          )}

          <div className="space-y-2">
            {faqs.map((f, idx) => {
              const open = openFaqIndex === idx;
              return (
                <div key={idx} className="border border-[#E4E7EF] rounded-xl overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(open ? -1 : idx)}
                    className="w-full px-3.5 py-3 text-start text-xs font-bold text-[#0A1230] flex items-center justify-between gap-2 cursor-pointer hover:bg-[#F6F7FA]"
                  >
                    <span>{isRtl ? f.qAr : f.qEn}</span>
                    <ChevronRight
                      className={`w-4 h-4 text-[#5F6582] transition-transform shrink-0 ${
                        open ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-3.5 pb-3 text-[11px] text-[#5F6582] leading-relaxed border-t border-[#E4E7EF] pt-2 bg-[#F6F7FA]">
                      {isRtl ? f.aAr : f.aEn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* Modal 5: App Walkthrough Guide */}
      <Modal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        title={isRtl ? 'دليل رحلة التعلم في دريفو' : 'Drevo App Guide'}
        subtitle={isRtl ? '٣ خطوات واضحة للقيادة بثقة' : '3 clear steps to driving mastery'}
        icon={<BookOpen className="w-4 h-4" />}
        maxWidth="md"
      >
        <div className="space-y-2.5 text-xs">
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
            <div key={g.step} className="p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] flex gap-3">
              <span className="font-mono font-extrabold text-[#0044FC] shrink-0">{g.step}</span>
              <div>
                <span className="font-extrabold text-[#0A1230] block">
                  {isRtl ? g.titleAr : g.titleEn}
                </span>
                <p className="text-[11px] text-[#5F6582] mt-0.5 leading-snug">
                  {isRtl ? g.descAr : g.descEn}
                </p>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleReplaySpotlight}
          >
            {isRtl ? 'تشغيل الجولة التفاعلية الآن' : 'Replay Interactive Tour Now'}
          </Button>
        </div>
      </Modal>

    </div>
  );
};
