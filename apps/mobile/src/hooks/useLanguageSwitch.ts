import { useApp } from '../context/MobileAppContext';
import { triggerHaptic } from '../services/nativeBridge';

/** Switches between Arabic and English. */
export function useLanguageSwitch(vibrate = false) {
  const { language, setLanguage } = useApp();
  return () => {
    if (vibrate) triggerHaptic('light');
    setLanguage(language === 'en' ? 'ar' : 'en');
  };
}
