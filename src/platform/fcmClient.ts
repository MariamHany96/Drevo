import { apiFetch } from '@core/api/apiBase';
import { requestWebFcmToken } from '@core/firebase/firebaseClient';
import { requestNativeNotificationPermission, storageGet, storageSet } from '@platform/nativeBridge';

export type FcmPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';
export interface FcmClientSnapshot {
  permissionStatus: FcmPermissionState;
  /** True once the server accepted this browser's push token. */
  registered: boolean;
}

const TOKEN_KEY = 'drivemate_fcm_token';
const permission = (): FcmPermissionState => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission === 'default' ? 'prompt' : window.Notification.permission;
};
let state: FcmClientSnapshot = { permissionStatus: permission(), registered: false };
const listeners = new Set<(next: FcmClientSnapshot) => void>();
const update = (next: Partial<FcmClientSnapshot>) => { state = { ...state, ...next }; listeners.forEach((l) => l(state)); };

export const getFcmClientState = () => state;
export function subscribeFcmClientState(cb: (next: FcmClientSnapshot) => void): () => void {
  listeners.add(cb);
  cb(state);
  return () => { listeners.delete(cb); };
}
/** The token this browser registered, so signing out can remove it. */
export const getDeviceToken = async () => (await storageGet(TOKEN_KEY)) || undefined;

/** Call after sign-in. The server links the token to the signed-in account. */
export async function initFcmPush(language: 'en' | 'ar'): Promise<FcmClientSnapshot> {
  update({ permissionStatus: permission() });
  if (state.permissionStatus !== 'granted') return state;
  const token = await requestWebFcmToken();
  if (!token) return state;
  try {
    const res = await apiFetch('/api/push/register-token', {
      loader: false, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ platform: 'web', token, language, deviceName: 'Web browser' }),
    });
    if (res.ok) await storageSet(TOKEN_KEY, token);
    update({ registered: res.ok });
  } catch {
    update({ registered: false });
  }
  return state;
}
export async function requestAndRegisterFcmPush(language: 'en' | 'ar'): Promise<FcmClientSnapshot> {
  update({ permissionStatus: await requestNativeNotificationPermission() });
  return initFcmPush(language);
}
