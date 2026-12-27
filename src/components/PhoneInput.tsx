import { useId } from 'react';
import type { PhoneInputProps } from '@core/types/components';
import { toAsciiDigits } from '@core/validation/egyptianValidation';
import { FormField } from './FormField';

const SIGN_IN = {
  country: 'rounded-medium border-border font-mono font-bold text-sm sm:px-4', input: 'rounded-medium placeholder:text-ink-muted/60 focus:outline-none focus:border-cobalt focus:ring-4 focus:ring-cobalt-border', placeholder: '01012345678', gap: 8,
};
const REGISTRATION = { country: 'rounded-[14px] border-border-strong font-semibold text-[15px] sm:text-[16px]', input: 'rounded-[14px] font-semibold placeholder:text-ink-muted/60 focus:outline-none focus:border-cobalt', placeholder: '010 1234 5678', gap: 6 };

/** An Egyptian mobile number. Arabic digits are turned into Latin ones, and anything else is dropped. */
export function PhoneInput({ value, onChange, label, error, look, testId }: PhoneInputProps) {
  const id = useId(), style = look === 'registration' ? REGISTRATION : SIGN_IN;
  return (
    <FormField label={label} error={error} inputId={id} labelSize="bodyLarge" labelGap={style.gap}>
      <div dir="ltr" className="flex items-center gap-2 w-full min-w-0">
        <div className={`h-[52px] px-3.5 bg-surface-muted border text-ink flex items-center gap-1.5 shrink-0 ${style.country}`}>
          <span className="text-ink-muted text-[14px]">EG</span>
          <span>+20</span>
        </div>
        <input id={id} data-testid={testId} type="tel" inputMode="numeric" autoComplete="tel-national" dir="ltr" value={value} maxLength={11} placeholder={style.placeholder} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 11))}
          className={`flex-1 min-w-0 w-full box-border h-[52px] px-3.5 sm:px-4 bg-white border border-border-strong text-[16px] font-mono tabular-nums text-ink ${style.input}`} />
      </div>
    </FormField>
  );
}
