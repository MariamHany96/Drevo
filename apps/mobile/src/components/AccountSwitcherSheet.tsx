import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  BellRing,
  Car,
  GraduationCap,
  LogOut,
  Presentation,
  Send,
  UserPlus,
} from 'lucide-react-native';
import { useApp } from '../context/MobileAppContext';
import { AccountActions } from './AccountActions';
import { ApiService } from '../core/api/apiService';
import { isNativePlatform, triggerHaptic } from '../services/nativeBridge';
import { DREVO_COLORS, DREVO_TYPE, rtlRow, rtlText } from '../theme/drevoTheme';
import { Avatar } from './Avatar';
import { DrevoModal } from './DrevoModal';
import { DrevoButton } from './UiControls';

interface AccountSwitcherSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPitchDemo?: () => void;
}

export const AccountSwitcherSheet: React.FC<AccountSwitcherSheetProps> = ({
  isOpen,
  onClose,
  onOpenPitchDemo,
}) => {
  const {
    role,
    isRtl,
    studentProfile,
    instructorProfile,
    accountKind,
    setAuthScreen,
    startStudentOnboarding,
    startInstructorOnboarding,
    signOutUser,
    notificationPermission,
    requestNotificationPermission,
  } = useApp();

  const signedIn = accountKind === 'student' || accountKind === 'instructor';
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  const isNative = isNativePlatform();
  const activeName =
    role === 'instructor'
      ? instructorProfile.name || (isRtl ? 'كابتن مدرب' : 'Driving Coach')
      : studentProfile.name || (isRtl ? 'مستخدم دريفو' : 'Drevo Learner');

  const activePhone =
    role === 'instructor' ? instructorProfile.phone : studentProfile.phone;

  const mobileRoles: Array<{
    id: 'student' | 'instructor';
    labelEn: string;
    labelAr: string;
    descEn: string;
    descAr: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'student',
      labelEn: 'Student App',
      labelAr: 'تطبيق المتدرب',
      descEn: 'Book lessons and track your progress',
      descAr: 'حجز الحصص ومتابعة التقدم',
      icon: <GraduationCap size={18} color={DREVO_COLORS.inkMuted} />,
    },
    {
      id: 'instructor',
      labelEn: 'Coach App',
      labelAr: 'تطبيق الكابتن المدرب',
      descEn: 'Apply to teach, manage lessons and payouts',
      descAr: 'إدارة الجدول، الطلبات والأرباح',
      icon: <Car size={18} color={DREVO_COLORS.inkMuted} />,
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
    await requestNotificationPermission();
    setPushBusy(false);
    setPushFeedback(
      isRtl ? 'تم حفظ اختيارك للإشعارات.' : 'Your notification choice was saved.'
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
        : res.error ||
            (isRtl
              ? 'تعذر إرسال الإشعار. حاول مرة أخرى.'
              : 'Could not send the notification. Try again.')
    );
  };

  return (
    <DrevoModal
      visible={isOpen}
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'الحساب' : 'Account'}
      subtitle={
        isNative
          ? isRtl
            ? `تطبيق الموبايل (${Platform.OS === 'ios' ? 'آيفون' : 'أندرويد'})`
            : `Mobile App (${Platform.OS.toUpperCase()})`
          : isRtl
          ? 'تطبيق المتدرب والكابتن'
          : 'Student & Coach Mobile Modes'
      }
    >
      {/* Active User Card */}
      <View style={[styles.userCard, rtlRow(isRtl)]}>
        <Avatar
          name={activeName}
          size="md"
          verified={studentProfile.idVerified || instructorProfile.verified}
        />
        <View style={styles.userInfo}>
          <Text style={[styles.userName, rtlText(isRtl)]} numberOfLines={1}>
            {activeName}
          </Text>
          <Text style={styles.userPhone} numberOfLines={1}>
            {activePhone || (isRtl ? 'لم تسجل الدخول بعد' : 'Not signed in')}
          </Text>
        </View>
      </View>

      {/* One phone number has one kind of account, so this choice is only for people who are signed out. */}
      {!signedIn ? <View style={styles.section}>
        <Text style={[styles.sectionEyebrow, rtlText(isRtl)]}>
          {isRtl ? 'إنشاء حساب' : 'Create an account'}
        </Text>
        {mobileRoles.map((r) => {
          const active = false;
          return (
            <TouchableOpacity accessibilityRole="button"
              key={r.id}
              activeOpacity={0.8}
              onPress={() => handleSelectRole(r.id)}
              style={[
                styles.roleCard,
                rtlRow(isRtl),
                active ? styles.roleCardActive : styles.roleCardIdle,
              ]}
            >
              <View style={[styles.roleLeft, rtlRow(isRtl)]}>
                <View style={[styles.roleIconBox, active ? styles.roleIconActive : styles.roleIconIdle]}>
                  {r.icon}
                </View>
                <View style={styles.roleTextCol}>
                  <View style={[styles.roleTitleRow, rtlRow(isRtl)]}>
                    <Text style={[styles.roleTitle, rtlText(isRtl)]}>
                      {isRtl ? r.labelAr : r.labelEn}
                    </Text>
                  </View>
                  <Text style={[styles.roleDesc, rtlText(isRtl)]} numberOfLines={1}>
                    {isRtl ? r.descAr : r.descEn}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View> : null}

      {!signedIn ? (
        <DrevoButton variant="secondary" fullWidth isRtl={isRtl} onPress={() => { onClose(); setAuthScreen('login'); }} leftIcon={<UserPlus size={16} color={DREVO_COLORS.cobalt} />}>
          {isRtl ? 'لدي حساب بالفعل' : 'I already have an account'}
        </DrevoButton>
      ) : null}

      {/* Center Pitch Demo */}
      {onOpenPitchDemo && (
        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.85}
          onPress={() => {
            onClose();
            onOpenPitchDemo();
          }}
          style={[styles.pitchCard, rtlRow(isRtl)]}
        >
          <View style={[styles.pitchLeft, rtlRow(isRtl)]}>
            <View style={styles.pitchIconBox}>
              <Presentation size={18} color="#FFFFFF" />
            </View>
            <View style={styles.pitchTextCol}>
              <Text style={[styles.pitchTitle, rtlText(isRtl)]}>
                {isRtl ? 'عرض السنتر التفاعلي' : 'Center Pitch Deck & Demo'}
              </Text>
              <Text style={[styles.pitchSub, rtlText(isRtl)]} numberOfLines={1}>
                {isRtl ? 'استعراض شرائح الشراكة التفاعلية' : 'Interactive partner presentation slides'}
              </Text>
            </View>
          </View>
          <View style={styles.pitchBadge}>
            <Text style={styles.pitchBadgeText}>{isRtl ? 'فتح' : 'Open'}</Text>
          </View>
        </TouchableOpacity>
      )}

      {signedIn ? <View style={styles.pushCard}>
        <View style={[styles.pushHeader, rtlRow(isRtl)]}>
          <View style={[styles.pushTitleRow, rtlRow(isRtl)]}>
            <BellRing size={15} color={DREVO_COLORS.cobalt} />
            <Text style={styles.pushTitle}>
              {isRtl ? 'الإشعارات الفورية للهاتف' : 'Phone notifications'}
            </Text>
          </View>
          <View
            style={[
              styles.pushStatusChip,
              notificationPermission === 'granted' && styles.pushStatusActive,
            ]}
          >
            <Text
              style={[
                styles.pushStatusText,
                notificationPermission === 'granted' && { color: DREVO_COLORS.emeraldBright },
              ]}
            >
              {notificationPermission === 'granted'
                ? isRtl
                  ? 'مفعّل'
                  : 'Active'
                : isRtl
                ? 'جاهز'
                : 'Ready'}
            </Text>
          </View>
        </View>
        <Text style={[styles.pushDesc, rtlText(isRtl)]}>
          {isRtl
            ? 'يصلك إشعار عند تأكيد حصتك أو تغييرها.'
            : 'Get a notification when your lesson is confirmed or changed.'}
        </Text>
        <View style={[styles.pushActions, rtlRow(isRtl)]}>
          <DrevoButton size="xs" loading={pushBusy} onPress={handleEnablePush} isRtl={isRtl}>
            {isRtl ? 'تفعيل الإشعارات' : 'Enable Push'}
          </DrevoButton>
          <DrevoButton
            size="xs"
            variant="outline"
            loading={pushBusy}
            onPress={handleSendTestPush}
            isRtl={isRtl}
            leftIcon={<Send size={12} color={DREVO_COLORS.ink} />}
          >
            {isRtl ? 'تجربة إشعار' : 'Test Push'}
          </DrevoButton>
        </View>
        {pushFeedback ? (
          <Text style={[styles.pushFeedback, rtlText(isRtl)]}>{pushFeedback}</Text>
        ) : null}
      </View> : null}

      <AccountActions />

      {signedIn ? (
        <DrevoButton variant="secondary" size="sm" fullWidth isRtl={isRtl} onPress={() => { onClose(); void signOutUser(); }} leftIcon={<LogOut size={15} color={DREVO_COLORS.cobalt} />}>
          {isRtl ? 'تسجيل الخروج' : 'Sign out'}
        </DrevoButton>
      ) : null}
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  userCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 12,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  userPhone: {
    fontSize: 11,
    ...DREVO_TYPE.mono,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  section: {
    gap: 8,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
    textTransform: 'uppercase',
  },
  roleCard: {
    padding: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  roleCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  roleCardIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.border,
  },
  roleLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 12,
  },
  roleIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconActive: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  roleIconIdle: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  roleTextCol: {
    flex: 1,
    minWidth: 0,
  },
  roleTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  roleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  gradDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DREVO_COLORS.emeraldBright,
  },
  roleDesc: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  portalRow: {
    gap: 8,
  },
  portalCardCenter: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 10,
  },
  portalCardAdmin: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 10,
  },
  portalCenterIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portalAdminIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portalTextCol: {
    flex: 1,
    minWidth: 0,
  },
  portalTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  portalSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  pitchCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pitchLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 12,
  },
  pitchIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pitchTextCol: {
    flex: 1,
    minWidth: 0,
  },
  pitchTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pitchSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  pitchBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.amber,
  },
  pitchBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pushCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 8,
  },
  pushHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pushTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  pushTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pushStatusChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  pushStatusActive: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  pushStatusText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  pushDesc: {
    fontSize: 11,
    lineHeight: 16,
    color: DREVO_COLORS.inkSecondary,
  },
  pushActions: {
    gap: 8,
    flexWrap: 'wrap',
  },
  pushFeedback: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  serverCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
  },
  serverHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  serverTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  serverTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  savedLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  serverRow: {
    alignItems: 'center',
    gap: 8,
  },
  serverInputWrap: {
    flex: 1,
  },
  applyBtn: {
    minHeight: 46,
  },
  footerActions: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    gap: 8,
  },
  confirmResetBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  confirmResetText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
  },
  confirmResetBtns: {
    gap: 6,
  },
});
