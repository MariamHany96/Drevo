import { useState } from 'react';
import { profileSummary } from '@core/client/profileSummary';
import { useProfileEditor } from '@core/client/useProfileEditor';
import { useApp } from '@core/store/AppContext';
import { translate } from '@helpers/translate';
import { useLanguageSwitch } from '@hooks/useLanguageSwitch';
import { useMobileNavigation } from '@navigation/MobileNavigationContext';
import { isNativePlatform, triggerHaptic } from '@platform/nativeBridge';

export type ProfileWindow = 'payments' | 'notifications' | 'help' | 'guide';

/** What the profile page shows and where its rows lead. */
export function useProfile() {
  const app = useApp();
  const { setActiveTab, setShowAccountSheet } = useMobileNavigation();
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

  return {
    summary, editor, openWindow, closeWindow,
    isInstalled: isNativePlatform(),
    show: (next: ProfileWindow) => () => setOpenWindow(next),
    openCoach: () => setActiveTab(summary.coachTab),
    openCoachFromNotification: () => { closeWindow(); setActiveTab(summary.coachTab); },
    openSettings: () => setShowAccountSheet(true),
    switchLanguage: useLanguageSwitch(),
    switchLanguageFromRow: useLanguageSwitch(true),
    signOut: () => { void app.signOutUser(); },
    replayTour: () => {
      closeWindow();
      setActiveTab('home');
      setTimeout(() => { window.dispatchEvent(new CustomEvent('drevo-replay-guide')); }, 80); // the home page has to be there first
    },
  };
}
