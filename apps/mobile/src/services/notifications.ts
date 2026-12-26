import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { apiFetch } from '../core/api/apiBase';
import { getEasProjectId } from '../core/config/mobileEnv';
import { storageGet, storageSet } from './nativeBridge';

const TOKEN_KEY = 'drevo_push_token';
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** The token this phone registered, so signing out can remove it. */
export const getDeviceToken = async () => (await storageGet(TOKEN_KEY)) || undefined;

/** Links this phone to the signed-in account. It asks for permission only when `ask` is true. */
export async function registerForPush(language: 'en' | 'ar', ask = false): Promise<boolean> {
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('drevo_lessons', { name: 'Drevo', importance: Notifications.AndroidImportance.HIGH, lightColor: '#0044FC' });
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && ask) ({ status } = await Notifications.requestPermissionsAsync());
    const projectId = getEasProjectId();
    if (status !== 'granted' || !projectId) return false;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const res = await apiFetch('/api/push/register-token', {
      loader: false, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ platform: Platform.OS, token, language, deviceName: Platform.OS === 'ios' ? 'iPhone' : 'Android' }),
    });
    if (res.ok) await storageSet(TOKEN_KEY, token);
    return res.ok;
  } catch {
    return false;
  }
}
/** Runs when a push arrives or is tapped, so the screens can load the new state. */
export function onPushActivity(callback: () => void): () => void {
  const a = Notifications.addNotificationReceivedListener(callback);
  const b = Notifications.addNotificationResponseReceivedListener(callback);
  return () => { a.remove(); b.remove(); };
}
