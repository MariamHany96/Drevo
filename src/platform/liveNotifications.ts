import type { PartnerNotification } from '@core/types';
import { apiFetch, getSessionToken, resolveApiUrl } from '@core/api/apiBase';

/** Opens the signed-in person's live notification stream and keeps it open. Returns a function that closes it. */
export function openNotificationStream(onNotification: (n: PartnerNotification) => void): () => void {
  let source: EventSource | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  let failures = 0;
  const retry = () => {
    source?.close();
    source = null;
    if (!closed) timer = setTimeout(() => void connect(), Math.min(60_000, 2_000 * 2 ** failures++));
  };
  const connect = async () => {
    if (closed || !getSessionToken()) return;
    try {
      // The stream takes a one-use ticket. A sign-in token must never appear in an address.
      const res = await apiFetch('/api/notifications/stream-ticket', { method: 'POST', loader: false });
      if (!res.ok) { if (res.status !== 401) retry(); return; }
      const { ticket } = await res.json();
      if (closed) return;
      source = new EventSource(resolveApiUrl(`/api/notifications/stream?ticket=${encodeURIComponent(ticket)}`));
      source.onopen = () => { failures = 0; };
      source.onerror = retry;
      source.addEventListener('notification', (ev) => {
        try { onNotification(JSON.parse((ev as MessageEvent).data)); } catch { /* skip a damaged message */ }
      });
    } catch { retry(); }
  };
  void connect();
  return () => { closed = true; clearTimeout(timer); source?.close(); };
}
