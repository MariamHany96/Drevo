import { useCallback, useEffect, useState } from 'react';
import { ApiService } from '../api/apiService';
import { translate, type TextKey } from '../../helpers/translate';

export interface SosPosition { lat: number; lng: number; accuracyMeters?: number }
export type SosState = 'sending' | 'saved' | 'failed';
/** Public emergency numbers in Egypt. They are never dialled automatically. */
export const EMERGENCY_NUMBERS = [
  { id: 'police', phone: '122', nameKey: 'common.ui_emergency_police' as const },
  { id: 'ambulance', phone: '123', nameKey: 'common.ui_emergency_ambulance' as const },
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
const SOS_STATE_TEXT: Record<SosState, TextKey> = {
  sending: 'common.ui_sos_sending',
  saved: 'common.ui_sos_saved',
  failed: 'common.ui_sos_failed',
};
export const sosStateText = (state: SosState) => translate(SOS_STATE_TEXT[state]);
export const sosShareText = (p: SosPosition) => {
  const url = `https://maps.google.com/?q=${p.lat},${p.lng}`;
  return translate('common.ui_sos_share_text', { value0: url });
};
