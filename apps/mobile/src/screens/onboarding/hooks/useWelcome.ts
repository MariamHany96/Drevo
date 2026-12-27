import { useApp } from '../../../context/MobileAppContext';
import { triggerHaptic } from '../../../services/nativeBridge';

export interface WelcomeActions {
  onGetStarted: () => void;
  onAlreadyHaveAccount: () => void;
  onContinueAsGuest: () => void;
  onOpenPitch?: () => void;
}
/** What the buttons of the welcome screen do. */
export function useWelcome({ onGetStarted, onAlreadyHaveAccount, onContinueAsGuest, onOpenPitch }: WelcomeActions) {
  const { setRole } = useApp();
  return {
    getStarted: () => { triggerHaptic('medium'); onGetStarted(); },
    openSignIn: () => { triggerHaptic('light'); onAlreadyHaveAccount(); },
    browseAsGuest: () => { triggerHaptic('light'); onContinueAsGuest(); },
    openCentrePitch: onOpenPitch && (() => { triggerHaptic('light'); onOpenPitch(); }),
    openCentreSignIn: () => { triggerHaptic('light'); setRole('center'); },
  };
}
