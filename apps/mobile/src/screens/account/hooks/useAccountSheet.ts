import { Platform } from 'react-native';
import { useApp } from '../../../context/MobileAppContext';
import { isSignedIn } from '../../../core/client/useAccountActions';
import { usePushSettings } from '../../../core/client/usePushSettings';
import { translate } from '../../../helpers/translate';
import { isNativePlatform, triggerHaptic } from '../../../services/nativeBridge';

/** Who is signed in, and what the account sheet can do. */
export function useAccountSheet(onClose: () => void) {
  const app = useApp();
  const push = usePushSettings({
    enable: async () => {
      return translate((await app.requestNotificationPermission()) === 'granted' ? 'account.pushIsOn' : 'account.pushRefused');
    },
    testFailed: () => translate('account.testFailedMobile'),
  });
  const isCoach = app.role === 'instructor', isAllowed = app.notificationPermission === 'granted';

  return {
    isSignedIn: isSignedIn(app.accountKind),
    subtitle: isNativePlatform() ? translate('account.nativeApp', { platform: translate(Platform.OS === 'ios' ? 'account.ios' : 'account.android') }) : translate('account.webApp'),
    name: isCoach ? app.instructorProfile.name || translate('account.someCoach') : app.studentProfile.name || translate('account.someLearner'),
    phone: (isCoach ? app.instructorProfile.phone : app.studentProfile.phone) || translate('account.notSignedIn'),
    isVerified: app.studentProfile.idVerified || app.instructorProfile.verified,
    push: { ...push, isAllowed, status: translate(isAllowed ? 'account.pushActive' : app.notificationPermission === 'denied' ? 'account.pushDenied' : 'account.pushReady') },
    startStudent: () => { triggerHaptic('light'); onClose(); app.startStudentOnboarding(); },
    startCoach: () => { triggerHaptic('light'); onClose(); app.startInstructorOnboarding(); },
    openSignIn: () => { onClose(); app.setAuthScreen('login'); },
    signOut: () => { onClose(); void app.signOutUser(); },
  };
}
export type AccountSheet = ReturnType<typeof useAccountSheet>;
