import { useState } from 'react';
import { useApp } from '../../../context/MobileAppContext';
import { profileSummary } from '../../../core/client/profileSummary';
import { useProfileEditor } from '../../../core/client/useProfileEditor';
import { translate } from '../../../helpers/translate';
import { useLanguageSwitch } from '../../../hooks/useLanguageSwitch';
import { useMobileNavigation } from '../../../navigation/MobileNavigationContext';
import { triggerHaptic } from '../../../services/nativeBridge';

export type ProfileWindow = 'payments' | 'notifications' | 'help' | 'guide';

/** What the profile page shows and where its rows lead. */
export function useProfile() {
  const app = useApp();
  const { setActiveTab, setShowAccountSheet, triggerSpotlightGuide } = useMobileNavigation();
  const [openWindow, setOpenWindow] = useState<ProfileWindow | null>(null);
  const summary = profileSummary({ isRtl: app.isRtl, student: app.studentProfile, packagePass: app.packagePass, activeSession: app.activeSession, notifications: app.partnerNotifications });

  const editor = useProfileEditor({
    isRtl: app.isRtl,
    student: app.studentProfile,
    keep: async (student, gender) => {
      app.setStudentProfile(student);
      app.updateStudentGender(gender);
      await app.saveAccountSession(student);
    },
    done: () => {
      triggerHaptic('success');
      app.setShowBookingSuccessToast(translate('profile.saved'));
    },
  });
  const closeWindow = () => setOpenWindow(null);
  const isLocked = app.isAppLockOn;
  const toggleLock = async () => {
    triggerHaptic('light');
    if (isLocked) {
      const ok = await app.turnOffAppLock();
      app.setShowBookingSuccessToast(translate(ok ? 'profile.lockTurnedOff' : 'profile.lockStillOn'));
    } else {
      const ok = await app.turnOnAppLock();
      app.setShowBookingSuccessToast(translate(ok ? 'profile.lockTurnedOn' : 'profile.lockFailed'));
    }
  };

  return {
    summary, editor, openWindow, closeWindow, isLocked,
    show: (next: ProfileWindow) => () => setOpenWindow(next),
    openCoach: () => setActiveTab(summary.coachTab),
    openCoachFromNotification: () => { closeWindow(); setActiveTab(summary.coachTab); },
    openSettings: () => setShowAccountSheet(true),
    switchLanguage: useLanguageSwitch(true),
    toggleLock: () => void toggleLock(),
    signOut: () => { void app.signOutUser(); },
    replayTour: () => {
      closeWindow();
      setTimeout(() => { triggerSpotlightGuide(); }, 80); // after the window has closed
    },
  };
}
