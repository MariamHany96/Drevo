import { useEffect, useState } from 'react';
import { isSignedIn } from '@core/client/useAccountActions';
import { usePushSettings } from '@core/client/usePushSettings';
import { useApp } from '@core/store/AppContext';
import { translate } from '@helpers/translate';
import { getFcmClientState, requestAndRegisterFcmPush, subscribeFcmClientState } from '@platform/fcmClient';
import { getNativePlatform, isNativePlatform, triggerHaptic } from '@platform/nativeBridge';

const PERMISSION = { granted: 'account.pushActive', denied: 'account.pushDenied', unsupported: 'account.pushUnsupported', prompt: 'account.pushDefault' } as const;

/** Who is signed in, and what the account sheet can do. */
export function useAccountSheet(onClose: () => void) {
  const app = useApp();
  const [pushState, setPushState] = useState(getFcmClientState);
  useEffect(() => subscribeFcmClientState(setPushState), []);

  const push = usePushSettings({
    enable: async () => {
      const next = await requestAndRegisterFcmPush(app.language);
      return translate(next.registered ? 'account.pushIsOn' : next.permissionStatus === 'granted' ? 'account.pushWhileOpen' : 'account.pushRefused');
    },
    testFailed: () => translate('account.testFailed'),
  });
  const isCoach = app.role === 'instructor', isInstalled = isNativePlatform();
  const closeAnd = (next: () => void) => () => { onClose(); next(); };

  return {
    isInstalled, isSignedIn: isSignedIn(app.accountKind),
    subtitle: isInstalled ? translate('account.nativeApp', { platform: translate(`account.${getNativePlatform()}`) }) : translate('account.webApp'),
    name: isCoach ? app.instructorProfile.name || translate('account.someCoach') : app.studentProfile.name || translate('account.someLearner'),
    phone: (isCoach ? app.instructorProfile.phone : app.studentProfile.phone) || translate('account.notSignedIn'),
    isVerified: app.studentProfile.idVerified || app.instructorProfile.verified,
    push: { ...push, isAllowed: pushState.permissionStatus === 'granted', status: translate(PERMISSION[pushState.permissionStatus]) },
    startStudent: () => { triggerHaptic('light'); onClose(); app.startStudentOnboarding(); },
    startCoach: () => { triggerHaptic('light'); onClose(); app.startInstructorOnboarding(); },
    openSignIn: closeAnd(() => app.setAuthScreen('login')),
    openDemo: closeAnd(() => { window.dispatchEvent(new CustomEvent('drevo-open-demo')); }),
    signOut: closeAnd(() => { void app.signOutUser(); }),
  };
}
export type AccountSheet = ReturnType<typeof useAccountSheet>;
