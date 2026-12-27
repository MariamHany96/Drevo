import { expect, it } from 'vitest';
import { cairoClock } from '../src/core/utils/formatWhen.ts';

it('shows world time as Cairo time, in winter and in summer', () => {
  expect(cairoClock('2026-12-26T06:41:00Z')).toBe('08:41');
  expect(cairoClock('2026-07-01T22:05:00.000Z')).toBe('01:05');
  expect(cairoClock('2026-12-26 06:41:00')).toBe('08:41');
  for (const none of ['', null, undefined, 'soon']) expect(cairoClock(none)).toBe('');
});
