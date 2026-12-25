import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { PREVIEW_FEATURES } from '@core/config';
import { AccountActions } from './AccountActions';
import { getNativePlatform, isNativePlatform, triggerHaptic } from '@platform/nativeBridge';
import {
  getFcmClientState,
  requestAndRegisterFcmPush,
  subscribeFcmClientState,
  type FcmClientSnapshot,
} from '@platform/fcmClient';
import { ApiService } from '@core/api/apiService';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
import { Avatar, Button, Modal } from '@shared/ui';
import {
  BellRing,
  Car,
  GraduationCap,
  LogOut,
  Presentation,
  Send,
  UserPlus,
} from 'lucide-react';

interface AccountSwitcherSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccountSwitcherSheet: React.FC<AccountSwitcherSheetProps> = ({ isOpen, onClose }) => {
  const {
    role,
    language,
    isRtl,
    studentProfile,
    instructorProfile,
    accountKind,
    setAuthScreen,
    startStudentOnboarding,
    startInstructorOnboarding,
    signOutUser,
  } = useApp();

  const [fcmState, setFcmState] = useState<FcmClientSnapshot>(() => getFcmClientState());
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    return subscribeFcmClientState(setFcmState);
  }, []);

  const platform = getNativePlatform();
  const isNative = isNativePlatform();

  const activeName =
    role === 'instructor'
      ? instructorProfile.name || (isRtl ? 'كابتن مدرب' : 'Driving Coach')
      : studentProfile.name || (isRtl ? 'مستخدم دريفو' : 'Drevo Learner');

  const activePhone =
    role === 'instructor' ? instructorProfile.phone : studentProfile.phone;

  const signedIn = accountKind === 'student' || accountKind === 'instructor';

  const mobileRoles: {
    id: 'student' | 'instructor';
    labelEn: string;
    labelAr: string;
    descEn: string;
    descAr: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'student',
      labelEn: 'Student App',
      labelAr: 'تطبيق المتدرب',
      descEn: 'Book lessons and track your progress',
      descAr: 'حجز الحصص ومتابعة التقدم',
      icon: <GraduationCap className="w-4 h-4" />,
    },
    {
      id: 'instructor',
      labelEn: 'Coach App',
      labelAr: 'تطبيق الكابتن المدرب',
      descEn: 'Apply to teach, manage lessons and payouts',
      descAr: 'إدارة الجدول، الطلبات والأرباح',
      icon: <Car className="w-4 h-4" />,
    },
  ];

  const handleSelectRole = (next: 'student' | 'instructor') => {
    triggerHaptic('light');
    onClose();
    if (next === 'instructor') startInstructorOnboarding();
    else startStudentOnboarding();
  };

  const handleEnablePush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    const next = await requestAndRegisterFcmPush(language);
    setPushBusy(false);
    setPushFeedback(
      next.registered
        ? isRtl
          ? 'تم تفعيل الإشعارات.'
          : 'Notifications are on.'
        : next.permissionStatus === 'granted'
        ? isRtl
          ? 'ستصلك الإشعارات أثناء فتح التطبيق فقط.'
          : 'You will get notifications only while the app is open.'
        : isRtl
        ? 'تم رفض إذن الإشعارات من المتصفح/الجهاز'
        : 'Notification permission was denied'
    );
  };

  const handleSendTestPush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    const res = await ApiService.sendTestPush();
    setPushBusy(false);
    setPushFeedback(
      res.success
        ? isRtl
          ? 'تم إرسال الإشعار التجريبي.'
          : 'Test notification sent.'
        : res.error || (isRtl ? 'تعذر إرسال الإشعار التجريبي' : 'Failed to send test push')
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isRtl ? 'الحساب' : 'Account'}
      subtitle={
        isNative
          ? isRtl
            ? `تطبيق الموبايل (${platform === 'ios' ? 'آيفون' : platform === 'android' ? 'أندرويد' : 'الويب'})`
            : `Mobile App (${platform.toUpperCase()})`
          : isRtl
          ? 'تطبيق المتدرب والكابتن'
          : 'Student & Coach Mobile Modes'
      }
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* User Card */}
        <div className="p-4 rounded-[20px] bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={activeName} size="md" verified={studentProfile.idVerified || instructorProfile.verified} />
            <div className="min-w-0">
              <span className="font-extrabold text-sm text-[#0A1230] block truncate">
                {activeName}
              </span>
              <span dir="ltr" className="text-[11px] font-mono tabular-nums text-[#5F6582] block">
                {activePhone || (isRtl ? 'لم تسجل الدخول بعد' : 'Not signed in')}
              </span>
            </div>
          </div>
        </div>

        {/* One phone number has one kind of account, so this choice is only for people who are signed out. */}
        {!signedIn && <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6582] block">
            {isRtl ? 'إنشاء حساب' : 'Create an account'}
          </span>

          <div className="space-y-2">
            {mobileRoles.map((r) => {
              const active = false;
              return (
                <button
                  key={r.id}
                  type="button"
                  data-testid={`role-btn-${r.id}`}
                  onClick={() => handleSelectRole(r.id)}
                  className={`w-full p-3.5 rounded-[20px] border text-start flex items-center justify-between gap-3 transition-all cursor-pointer yd-press ${
                    active
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230] ring-2 ring-[#0044FC]/15'
                      : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:bg-[#F6F7FA] yd-card-subtle'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${
                        active ? 'bg-[#0044FC] text-white' : 'bg-[#F0F2F7] text-[#5F6582]'
                      }`}
                    >
                      {r.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold block">
                          {isRtl ? r.labelAr : r.labelEn}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5F6582] block truncate">
                        {isRtl ? r.descAr : r.descEn}
                      </span>
                    </div>
                  </div>
                  
                </button>
              );
            })}
          </div>
        </div>}

        {/* Onboarding & Web Install */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {!signedIn && <Button
            variant="secondary"
            size="md"
            fullWidth
            data-testid="open-sign-in-btn"
            onClick={() => { onClose(); setAuthScreen('login'); }}
            leftIcon={<UserPlus className="w-4 h-4 text-[#0044FC]" />}
          >
            {isRtl ? 'لدي حساب بالفعل' : 'I already have an account'}
          </Button>}

          {!isNative && (
            <div className="flex items-center justify-center">
              <PWAInstallButton />
            </div>
          )}
        </div>

        {PREVIEW_FEATURES && <button
          type="button"
          data-testid="open-center-pitch-demo-btn"
          onClick={() => {
            onClose();
            window.dispatchEvent(new CustomEvent('drevo-open-demo'));
          }}
          className="w-full p-3.5 rounded-[20px] bg-[#0A1230] hover:bg-[#141E46] text-white flex items-center justify-between gap-3 cursor-pointer yd-press transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0 text-start">
            <div className="w-10 h-10 rounded-[14px] bg-[#0044FC] text-white flex items-center justify-center shrink-0">
              <Presentation className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-extrabold block">
                {isRtl ? 'عرض السنتر التفاعلي (PowerPoint + فيديو)' : 'Center Pitch Deck & Demo Video'}
              </span>
              <span className="text-[11px] text-white/75 block truncate">
                {isRtl
                  ? 'تشغيل العرض أو تنزيل PPTX و MP4 ونسخة أوفلاين للموبايل'
                  : 'Auto-play demo or download PPTX, MP4 & offline deck'}
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#FFB020] text-[#0A1230] text-[10px] font-extrabold shrink-0">
            {isRtl ? 'فتح' : 'Open'}
          </span>
        </button>}

        {signedIn && <div className="p-4 rounded-[20px] bg-[#EBF0FF] border border-[#D6E0FF] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5">
              <BellRing className="w-3.5 h-3.5 text-[#0044FC]" />
              <span>{isRtl ? 'الإشعارات الفورية للهاتف' : 'Phone notifications'}</span>
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                fcmState.permissionStatus === 'granted'
                  ? 'bg-[#E6F6EE] text-[#0B8A4E]'
                  : 'bg-white border border-[#E4E7EF] text-[#5F6582]'
              }`}
            >
              {fcmState.permissionStatus === 'granted'
                ? isRtl
                  ? 'مفعّل'
                  : 'Active'
                : fcmState.permissionStatus === 'denied'
                ? isRtl
                  ? 'مرفوض'
                  : 'Denied'
                : fcmState.permissionStatus === 'unsupported'
                ? isRtl
                  ? 'غير مدعوم'
                  : 'Unsupported'
                : isRtl
                ? 'غير مفعّل'
                : 'Default'}
            </span>
          </div>

          <p className="text-[11px] text-[#3D4466] leading-relaxed">
            {isRtl
              ? 'يصلك إشعار عند تأكيد حصتك أو تغييرها.'
              : 'Get a notification when your lesson is confirmed or changed.'}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <Button size="xs" variant="primary" loading={pushBusy} onClick={handleEnablePush}>
              {isRtl ? 'تفعيل الإشعارات' : 'Enable Push Alerts'}
            </Button>
            <Button
              size="xs"
              variant="outline"
              loading={pushBusy}
              onClick={handleSendTestPush}
              leftIcon={<Send className="w-3 h-3" />}
            >
              {isRtl ? 'تجربة إشعار التأكيد' : 'Test Lesson Push'}
            </Button>
          </div>

          {pushFeedback && (
            <span className="text-[11px] font-semibold text-[#0044FC] block">{pushFeedback}</span>
          )}
        </div>}

        <AccountActions />

        {signedIn && (
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            data-testid="sign-out-btn"
            onClick={() => {
              onClose();
              void signOutUser();
            }}
            leftIcon={<LogOut className="w-3.5 h-3.5 text-[#0044FC]" />}
          >
            {isRtl ? 'تسجيل الخروج' : 'Sign out'}
          </Button>
        )}
      </div>
    </Modal>
  );
};
