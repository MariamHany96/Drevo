import { useCallback, useEffect, useState } from 'react';
import { ApiService } from '../api/apiService';

export interface SosPosition { lat: number; lng: number; accuracyMeters?: number }
export type SosState = 'sending' | 'saved' | 'failed';
/** Public emergency numbers in Egypt. They are never dialled automatically. */
export const EMERGENCY_NUMBERS = [
  { id: 'police', phone: '122', nameEn: 'Police', nameAr: 'شرطة النجدة' },
  { id: 'ambulance', phone: '123', nameEn: 'Ambulance', nameAr: 'الإسعاف' },
] as const;

/** Saves one alert each time the screen opens. It reports only what really happened. */
export function useSosAlert(isOpen: boolean, locate: () => Promise<SosPosition>) {
  const [position, setPosition] = useState<SosPosition | null>(null);
  const [state, setState] = useState<SosState>('sending');
  const [alertId, setAlertId] = useState<string | null>(null);
  const send = useCallback(async (isLive: () => boolean) => {
    setState('sending');
    // The alert is sent even when the location cannot be read within a few seconds.
    const here = await Promise.race([locate().catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
    if (!isLive()) return;
    setPosition(here);
    const r = await ApiService.triggerEmergencySos(here ? { ...here, emergencyType: 'safety_panic' } : { emergencyType: 'safety_panic' });
    if (!isLive()) return;
    setAlertId(r?.success ? r.id : null);
    setState(r?.success ? 'saved' : 'failed');
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    let live = true;
    setAlertId(null); setPosition(null);
    void send(() => live);
    return () => { live = false; };
  }, [isOpen, send]);
  return { position, state, alertId, retry: () => void send(() => true), close: async () => { if (alertId) await ApiService.resolveEmergencySos(alertId); } };
}
export const sosStateText = (state: SosState, ar: boolean) => ({
  sending: ar ? 'جارٍ إرسال بلاغك إلى فريق دريفو...' : 'Sending your alert to the Drevo team...',
  saved: ar ? 'تم حفظ بلاغك لدى فريق دريفو. إذا كنت في خطر فاتصل بالشرطة أو الإسعاف الآن.' : 'Your alert was saved for the Drevo team. If you are in danger, call the police or an ambulance now.',
  failed: ar ? 'لم يُرسل البلاغ. اتصل بالشرطة أو الإسعاف مباشرة.' : 'The alert was not sent. Call the police or an ambulance directly.',
}[state]);
export const sosShareText = (p: SosPosition, ar: boolean) => {
  const url = `https://maps.google.com/?q=${p.lat},${p.lng}`;
  return ar ? `أحتاج إلى مساعدة أثناء حصة قيادة. موقعي: ${url}` : `I need help during a driving lesson. My location: ${url}`;
};
