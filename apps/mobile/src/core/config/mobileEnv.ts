import Constants from 'expo-constants';
import { Platform } from 'react-native';

function readCleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getExpoExtra(): Record<string, any> {
  const fromExpoConfig = (Constants as any)?.expoConfig?.extra;
  if (fromExpoConfig && typeof fromExpoConfig === 'object') return fromExpoConfig;
  const fromManifest2 = (Constants as any)?.manifest2?.extra?.expoClient?.extra;
  if (fromManifest2 && typeof fromManifest2 === 'object') return fromManifest2;
  const fromManifest = (Constants as any)?.manifest?.extra;
  if (fromManifest && typeof fromManifest === 'object') return fromManifest;
  return {};
}

function getDevelopmentApiBaseUrl(): string {
  if (!__DEV__) return '';

  const hostUri = readCleanString(Constants.expoConfig?.hostUri).replace(/^https?:\/\//i, '');
  const host = /^(\[[\da-f:.]+\]|[^:/]+)(?::\d+)?$/i.exec(hostUri)?.[1];
  if (!host || /\.exp\.direct$/i.test(host)) return '';

  return `http://${host}:3000`;
}

export function getMobileApiBaseUrl(): string {
  const fromEnv =
    typeof process !== 'undefined'
      ? readCleanString(process.env?.EXPO_PUBLIC_API_BASE_URL)
      : '';
  const fromExtra = readCleanString(getExpoExtra().apiBaseUrl);
  return (fromEnv || fromExtra || getDevelopmentApiBaseUrl())
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '')
    .replace(/\/+$/, '');
}

/**
 * Android's react-native-maps uses Google Maps SDK by default and throws a fatal native
 * RuntimeException ("API key not found") if `com.google.android.geo.API_KEY` was not
 * injected into AndroidManifest.xml at build time.
 *
 * Returns true ONLY when an Android Google Maps API key is actually baked into a native
 * dev-client / EAS build (not Expo Go, where custom manifest meta-data is not applied).
 */
export function canUseAndroidNativeGoogleMaps(): boolean {
  if (Platform.OS !== 'android') return false;

  // Expo Go does not apply custom AndroidManifest googleMaps API keys from app.config.js
  const appOwnership = readCleanString((Constants as any)?.appOwnership).toLowerCase();
  const executionEnv = readCleanString((Constants as any)?.executionEnvironment).toLowerCase();
  if (appOwnership === 'expo' || executionEnv === 'storeclient') {
    return false;
  }

  const extra = getExpoExtra();
  const androidManifestKey = readCleanString(
    (Constants as any)?.expoConfig?.android?.config?.googleMaps?.apiKey
  );

  return Boolean(extra.googleMapsAndroidConfigured || androidManifestKey);
}

export function getEasProjectId(): string {
  const extra = getExpoExtra();
  const fromEnv =
    typeof process !== 'undefined'
      ? readCleanString(process.env?.EXPO_PUBLIC_EAS_PROJECT_ID)
      : '';
  const fromExtra = readCleanString(extra?.eas?.projectId);
  return fromEnv || fromExtra;
}
