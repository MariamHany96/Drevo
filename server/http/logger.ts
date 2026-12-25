import { env } from '../config/env.ts';

const LEVELS = ['debug', 'info', 'warn', 'error'];
/** One JSON line per event. Never pass request bodies, tokens, codes or full phone numbers. */
export function log(level: 'debug' | 'info' | 'warn' | 'error', event: string, data: Record<string, unknown> = {}) {
  if (env.APP_ENV === 'test' && level !== 'error') return;
  if (LEVELS.indexOf(level) < LEVELS.indexOf(env.LOG_LEVEL)) return;
  console[level === 'error' ? 'error' : 'log'](JSON.stringify({ time: new Date().toISOString(), level, event, ...data }));
}
