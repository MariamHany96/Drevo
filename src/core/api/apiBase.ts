/**
 * Web connection to the Drevo server: address, session and JSON reading.
 * Students and coaches stay signed in on this browser. Staff sessions end when the tab is closed.
 */
import { showsLoader, withLoading, type LoaderOption } from '../client/loadingStore';

const KEY = 'drevo_session';

export function getConfiguredApiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/i, '');
}
export const resolveApiUrl = (path: string) => (path.startsWith('/') ? `${getConfiguredApiBaseUrl()}${path}` : path);

const read = (s: () => Storage) => { try { return s().getItem(KEY); } catch { return null; } };
let token: string | null = typeof window === 'undefined' ? null : read(() => sessionStorage) ?? read(() => localStorage);
const listeners = new Set<() => void>();

export const getSessionToken = () => token;
export async function startSession(next: string, keep: 'device' | 'visit'): Promise<void> {
  await endSession(false);
  token = next;
  try { (keep === 'device' ? localStorage : sessionStorage).setItem(KEY, next); } catch { /* private mode: the session lasts until reload */ }
}
export async function endSession(tell = false): Promise<void> {
  token = null;
  try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch { /* nothing stored */ }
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
  const headers = new Headers(init.headers);
  const sent = token;
  if (sent) headers.set('Authorization', `Bearer ${sent}`);
  headers.set('Accept', 'application/json');
  const res = await fetch(resolveApiUrl(input), { ...init, headers, signal: init.signal ?? AbortSignal.timeout(30_000) });
  if (res.status === 401 && sent && sent === token && !/auth\/login|webhook/.test(input)) await endSession(true);
  return res;
}
export async function parseApiJson<T = any>(res: Response): Promise<T> {
  const text = (await res.text()).trim();
  if (!text) return {} as T;
  try { return JSON.parse(text) as T; } catch { throw new Error(`Unexpected answer from the server (HTTP ${res.status}).`); }
}
