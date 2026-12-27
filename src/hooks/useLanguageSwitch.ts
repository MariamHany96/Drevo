import { useApp } from '@core/store/AppContext';
import { triggerHaptic } from '@platform/nativeBridge';

/** Switches between Arabic and English. */
export function useLanguageSwitch(vibrate = false) {
  const { language, setLanguage } = useApp();
  return () => {
    if (vibrate) triggerHaptic('light');
    setLanguage(language === 'en' ? 'ar' : 'en');
  };
}
