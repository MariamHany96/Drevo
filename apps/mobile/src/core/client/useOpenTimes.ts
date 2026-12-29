import { useCallback, useEffect, useState } from 'react';
import { ApiService, type OpenTime } from '../api/apiService';
import { translate } from '../../helpers/translate';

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
export function openTimesMessage(s: { loading: boolean; failed: boolean; times: OpenTime[] }): string {
  if (s.loading) return translate('common.ui_loading_times');
  if (s.failed) return translate('common.ui_could_not_load_times_try_again');
  if (!s.times.some((t) => t.open)) return translate('common.ui_no_open_times_today');
  return '';
}
export const closedTimeText = (t: OpenTime) => t.reason === 'taken'
  ? translate('common.ui_time_slot_booked')
  : t.reason === 'past'
  ? translate('common.ui_time_slot_passed')
  : translate('common.ui_time_slot_not_working');
