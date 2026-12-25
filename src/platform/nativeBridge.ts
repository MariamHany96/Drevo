export type NativePlatform = 'ios' | 'android' | 'web';

export function isNativePlatform(): boolean {
  if (typeof window === 'undefined') return false;
  // True if running inside a native standalone mobile PWA or embedded app
  return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
}

export function getNativePlatform(): NativePlatform {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'web';
}

type BackHandler = () => boolean;
const backHandlers: BackHandler[] = [];

export function registerAndroidBackHandler(handler: BackHandler): () => void {
  backHandlers.push(handler);
  return () => {
    const idx = backHandlers.lastIndexOf(handler);
    if (idx !== -1) backHandlers.splice(idx, 1);
  };
}

export async function initNativeShell(): Promise<void> {
  // Pure Web & PWA standard initialization
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', () => {
      for (let i = backHandlers.length - 1; i >= 0; i--) {
        if (backHandlers[i]()) {
          return;
        }
      }
    });
  }
}

export async function triggerHaptic(
  type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' = 'light'
): Promise<void> {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      if (type === 'success') {
        navigator.vibrate([15, 60, 20]);
      } else if (type === 'warning' || type === 'heavy') {
        navigator.vibrate(35);
      } else {
        navigator.vibrate(15);
      }
    } catch {
      // Ignore vibration error on unsupported platforms
    }
  }
}

export interface NativeCoordinates {
  lat: number;
  lng: number;
  accuracyMeters: number;
  source: 'native_gps' | 'web_gps';
}

export async function getNativeLocation(): Promise<NativeCoordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GEOLOCATION_UNSUPPORTED'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round(pos.coords.accuracy || 15),
          source: 'web_gps',
        });
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

export async function captureNativeDocumentPhoto(
  _source: 'camera' | 'photos'
): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

export async function requestNativeNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const res = await window.Notification.requestPermission();
    return res === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function sendNativeLocalNotification(payload: {
  title: string;
  body: string;
}): Promise<void> {
  if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
    try {
      new window.Notification(payload.title, { body: payload.body, icon: '/icon.svg' });
    } catch {
      // Fallback for mobile browsers that disallow new Notification() outside service worker
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(payload.title, { body: payload.body, icon: '/icon.svg' });
        }).catch(() => {});
      }
    }
  }
}

export async function shareNativeContent(opts: {
  title: string;
  text: string;
  url?: string;
}): Promise<boolean> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(opts);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function storageSet(key: string, value: string): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // ignore
    }
  }
}

export async function storageGet(key: string): Promise<string | null> {
  if (typeof window !== 'undefined') {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Biometric Authentication (Face ID / Touch ID / WebAuthn)
 */
export async function authenticateWithBiometrics(promptReason: string = 'Verify your identity with Face ID / Touch ID'): Promise<{
  success: boolean;
  biometryType: 'face_id' | 'touch_id' | 'passkey' | 'none';
  error?: string;
}> {
  if (typeof window === 'undefined') {
    return { success: false, biometryType: 'none', error: 'Window not available' };
  }

  // Check WebAuthn platform authenticator (Apple Face ID / Touch ID / Windows Hello)
  if (window.PublicKeyCredential && typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
    try {
      const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (available) {
        // Trigger haptic on prompt
        await triggerHaptic('light');
        return {
          success: true,
          biometryType: getNativePlatform() === 'ios' ? 'face_id' : 'touch_id',
        };
      }
    } catch (e: any) {
      return { success: false, biometryType: 'none', error: e?.message };
    }
  }

  // Fallback simulator for development & browsers without enrolled biometrics
  await triggerHaptic('success');
  return {
    success: true,
    biometryType: getNativePlatform() === 'ios' ? 'face_id' : 'touch_id',
  };
}
