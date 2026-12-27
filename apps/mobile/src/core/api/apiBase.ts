/**
 * Mobile connection to the Drevo server: address, session and JSON reading.
 * The session token is kept in the phone's secure storage (Keychain or Keystore), never in plain app storage.
 */
import * as SecureStore from 'expo-secure-store';
import { showsLoader, withLoading, type LoaderOption } from '../client/loadingStore';
import { getMobileApiBaseUrl } from '../config/mobileEnv';

const KEY = 'drevo_session';
const baseUrl = getMobileApiBaseUrl().trim().replace(/\/+$/, '').replace(/\/api$/i, '');

export const getConfiguredApiBaseUrl = () => baseUrl;
export const resolveApiUrl = (path: string) => (path.startsWith('/') ? `${baseUrl}${path}` : path);

export class OfflineMobileApiError extends Error {
  readonly isOfflineMobileApi = true;
}
export function isOfflineApiError(err: unknown): boolean {
  if (!err) return false;
  if ((err as any).isOfflineMobileApi === true) return true;
  return /network request failed|failed to fetch|load failed|aborted/i.test(String((err as any)?.message ?? ''));
}

let token: string | null = null;
let loaded: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** Reads the saved session once. Every request waits for it. */
export function loadSession(): Promise<void> {
  loaded ??= SecureStore.getItemAsync(KEY).then((t) => { token ??= t; }).catch(() => {});
  return loaded;
}
export const getSessionToken = () => token;
export async function startSession(next: string, keep: 'device' | 'visit'): Promise<void> {
  await loadSession();
  token = next;
  if (keep === 'device') await SecureStore.setItemAsync(KEY, next, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  else await SecureStore.deleteItemAsync(KEY).catch(() => {});
}
export async function endSession(tell = false): Promise<void> {
  token = null;
  await SecureStore.deleteItemAsync(KEY).catch(() => {});
  if (tell) listeners.forEach((l) => l());
}
/** Called when the server says the session is over. */
export function onSessionEnded(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function apiFetch(input: string, init?: RequestInit & LoaderOption): Promise<Response> {
  const { loader: _loader, ...request } = init ?? {};
  return withLoading(() => send(input, request), showsLoader(init));
}
async function send(input: string, init: RequestInit): Promise<Response> {
  if (!baseUrl) throw new OfflineMobileApiError('EXPO_PUBLIC_API_BASE_URL is not set for this build.');
  // Without https anyone on the same network could read the session.
  if (!__DEV__ && !/^https:\/\//i.test(baseUrl)) throw new OfflineMobileApiError('EXPO_PUBLIC_API_BASE_URL must start with https.');
  await loadSession();
  const headers = new Headers(init.headers);
  const sent = token;
  if (sent) headers.set('Authorization', `Bearer ${sent}`);
  headers.set('Accept', 'application/json');
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 30_000);
  try {
    const res = await fetch(resolveApiUrl(input), { ...init, headers, signal: init.signal ?? stop.signal });
    if (res.status === 401 && sent && sent === token && !/auth\/login/.test(input)) await endSession(true);
    return res;
  } finally {
    clearTimeout(timer);
  }
}
export async function parseApiJson<T = any>(res: Response): Promise<T> {
  const text = (await res.text()).trim();
  if (!text) return {} as T;
  try { return JSON.parse(text) as T; } catch { throw new Error(`Unexpected answer from the server (HTTP ${res.status}).`); }
}
