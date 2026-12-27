import { useApp } from '@core/store/AppContext';
import { triggerHaptic } from '@platform/nativeBridge';

export interface WelcomeActions {
  onGetStarted: () => void;
  onAlreadyHaveAccount: () => void;
  onContinueAsGuest: () => void;
}
/** What the buttons of the welcome screen do. */
export function useWelcome({ onGetStarted, onAlreadyHaveAccount, onContinueAsGuest }: WelcomeActions) {
  const { setRole } = useApp();
  return {
    getStarted: () => { triggerHaptic('medium'); onGetStarted(); },
    openSignIn: () => { triggerHaptic('light'); onAlreadyHaveAccount(); },
    browseAsGuest: onContinueAsGuest,
    openCentrePitch: () => { triggerHaptic('light'); window.dispatchEvent(new CustomEvent('drevo-open-demo')); },
    openCentreSignIn: () => { triggerHaptic('light'); setRole('center'); },
  };
}
