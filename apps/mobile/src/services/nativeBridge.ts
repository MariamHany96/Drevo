import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { isOpenableUrl } from '../core/utils/safeUrl';

export interface NativeCoords {
  lat: number;
  lng: number;
  accuracyMeters: number;
  source: 'gps';
}

export async function storageGet(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function storageSet(key: string, value: string): Promise<void> {
  try {
    if (value === '') {
      await AsyncStorage.removeItem(key);
    } else {
      await AsyncStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage write errors
  }
}

export function triggerHaptic(type: 'light' | 'medium' | 'success' | 'warning' | 'error' = 'light'): void {
  try {
    if (type === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (type === 'warning') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (type === 'error') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } else if (type === 'medium') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Ignore unsupported haptic environments
  }
}

export function isNativePlatform(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

/** What the person chose before, without asking. */
export async function getNativeNotificationPermission(): Promise<'granted' | 'denied' | 'default'> {
  try {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    return status === 'granted' ? 'granted' : status === 'denied' && !canAskAgain ? 'denied' : 'default';
  } catch {
    return 'default';
  }
}

export async function requestNativeNotificationPermission(): Promise<'granted' | 'denied' | 'default'> {
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return 'granted';
    const asked = await Notifications.requestPermissionsAsync();
    return asked.status === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'default';
  }
}

export async function sendNativeLocalNotification(params: { title: string; body: string }): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Ignore notification errors in simulator
  }
}

/** The phone's real position. It throws when the position is not available, so nobody is ever shown an invented one. */
/** Whether the person has already allowed it, without asking. */
export const isLocationAllowed = async () => (await Location.getForegroundPermissionsAsync().catch(() => null))?.granted === true;
export async function getNativeLocation(): Promise<NativeCoords> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') throw new Error('location_denied');
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)), accuracyMeters: Math.round(pos.coords.accuracy ?? 0), source: 'gps' };
}

/** Opens a web page or a phone call. Any other kind of address is ignored. */
export async function openExternalUrl(url: string): Promise<void> {
  if (!isOpenableUrl(url)) return;
  try {
    const can = await Linking.canOpenURL(url);
    if (can) {
      await Linking.openURL(url);
    }
  } catch {
    // Ignore unopenable URL
  }
}
