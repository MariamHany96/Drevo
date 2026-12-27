/** A stored timestamp as a date, or null for any other text. The server stores world time. */
function readStamp(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) return null;
  const iso = value.includes('T') ? value : value.replace(' ', 'T');
  const date = new Date(/[Zz]|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}
/** Only the time of a stored timestamp, in Cairo, such as 09:41. */
export const cairoClock = (value: string | null | undefined): string => readStamp(value ?? '')?.toLocaleTimeString('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) ?? '';
/** Shows a stored timestamp in Cairo time; text that is not a timestamp is returned as it is. */
export function formatWhen(value: string | null | undefined, isRtl = false): string {
  if (!value) return '';
  const date = readStamp(value);
  if (!date) return value;
  return date.toLocaleString(isRtl ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}
