import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import type { OTPInputProps } from '@core/types/components';
import { toAsciiDigits } from '@core/validation/egyptianValidation';
import { translate } from '@helpers/translate';

const SIZE = {
  large: { row: 'gap-2.5 py-3', box: 'w-12 font-black text-2xl rounded-medium focus:bg-white focus:outline-none focus:border-cobalt focus:ring-4 focus:ring-cobalt-border' },
  medium: { row: 'gap-2 py-2', box: 'w-11 sm:w-12 font-extrabold text-xl rounded-[14px]' },
};
const digitsOf = (text: string) => toAsciiDigits(text).replace(/\D/g, '');
/** One box for each digit of a code. Typing moves on, Backspace in an empty box steps back, and a pasted code fills them all. */
export function OTPInput({ value, onChange, error, size = 'large', testId }: OTPInputProps) {
  const boxes = useRef<Array<HTMLInputElement | null>>([]);
  const last = value.length - 1;
  const type = (index: number, text: string) => {
    const digit = digitsOf(text).slice(-1);
    onChange(value.map((d, i) => (i === index ? digit : d)));
    if (digit && index < last) boxes.current[index + 1]?.focus();
  };
  const stepBack = (index: number, e: KeyboardEvent) => { if (e.key === 'Backspace' && !value[index] && index > 0) boxes.current[index - 1]?.focus(); };
  const paste = (e: ClipboardEvent) => {
    e.preventDefault();
    const pasted = digitsOf(e.clipboardData.getData('text')).slice(0, value.length);
    if (!pasted) return;
    onChange(value.map((_, i) => pasted[i] ?? ''));
    boxes.current[Math.min(pasted.length, last)]?.focus();
  };
  return (
    <div dir="ltr" role="group" className={`flex justify-center ${SIZE[size].row}`}>
      {value.map((digit, i) => (
        <input key={i} ref={(el) => { boxes.current[i] = el; }} data-testid={testId && `${testId}-${i}`} type="text" inputMode="numeric" maxLength={1} value={digit} aria-label={translate('common.digitOf', { number: i + 1, total: value.length })} aria-invalid={error || undefined}
          onChange={(e) => type(i, e.target.value)} onKeyDown={(e) => stepBack(i, e)} onPaste={paste}
          className={`h-14 text-center font-mono tabular-nums bg-canvas border border-border-strong text-cobalt ${SIZE[size].box}`} />
      ))}
    </div>
  );
}
