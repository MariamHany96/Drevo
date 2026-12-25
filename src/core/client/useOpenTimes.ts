import { useCallback, useEffect, useState } from 'react';
import { ApiService, type OpenTime } from '../api/apiService';

/** The coach's real open times for one day, as the server will accept them. */
export function useOpenTimes(instructorId: string | undefined, isoDate: string | undefined, durationMinutes: number, enabled = true) {
  const [state, setState] = useState<{ key: string; times: OpenTime[]; failed: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${instructorId}|${isoDate}|${durationMinutes}`;
  useEffect(() => {
    if (!enabled || !instructorId || !isoDate) return;
    let live = true;
    void ApiService.getOpenTimes(instructorId, isoDate, durationMinutes).then((r) => {
      if (live) setState({ key, times: r.times ?? [], failed: !r.success });
    });
    return () => { live = false; };
  }, [enabled, instructorId, isoDate, durationMinutes, key, attempt]);
  const current = state?.key === key ? state : null;
  return { times: current?.times ?? [], loading: enabled && Boolean(instructorId && isoDate) && !current, failed: Boolean(current?.failed), retry: useCallback(() => { setState(null); setAttempt((n) => n + 1); }, []) };
}
export function openTimesMessage(s: { loading: boolean; failed: boolean; times: OpenTime[] }, ar: boolean): string {
  if (s.loading) return ar ? 'جارٍ تحميل المواعيد...' : 'Loading times...';
  if (s.failed) return ar ? 'تعذر تحميل المواعيد. اضغط للمحاولة مرة أخرى.' : 'Could not load the times. Tap to try again.';
  if (!s.times.some((t) => t.open)) return ar ? 'لا توجد مواعيد متاحة في هذا اليوم. اختر يوماً آخر.' : 'No open times on this day. Choose another day.';
  return '';
}
export const closedTimeText = (t: OpenTime, ar: boolean) => (t.reason === 'taken' ? (ar ? 'محجوز' : 'Booked') : t.reason === 'past' ? (ar ? 'انتهى' : 'Passed') : ar ? 'غير متاح' : 'Not working');
