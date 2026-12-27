import { useId } from 'react';
import type { PhoneInputProps } from '@core/types/components';
import { toAsciiDigits } from '@core/validation/egyptianValidation';
import { AppText } from './AppText';
import { FormField } from './FormField';

/** An Egyptian mobile number. Arabic digits are turned into Latin ones, and anything else is dropped. */
export function PhoneInput({ value, onChange, label, error, testId }: PhoneInputProps) {
  const id = useId();
  return (
    <FormField label={label} error={error} inputId={id} labelSize="bodyLarge">
      <div dir="ltr" className="flex items-center gap-2 w-full min-w-0">
        <div className="h-[52px] px-3.5 sm:px-4 rounded-medium bg-surface-muted border border-border font-mono flex items-center gap-1.5 shrink-0">
          <AppText text="EG" size="bodyLarge" weight="bold" color="inkMuted" />
          <AppText text="+20" size="bodyLarge" weight="bold" color="ink" />
        </div>
        <input id={id} data-testid={testId} type="tel" inputMode="numeric" autoComplete="tel-national" dir="ltr" value={value} maxLength={11} placeholder="01012345678" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 11))}
          className="flex-1 min-w-0 w-full box-border h-[52px] px-3.5 sm:px-4 rounded-medium bg-white border border-border-strong text-[16px] font-mono tabular-nums text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-cobalt focus:ring-4 focus:ring-cobalt-border" />
      </div>
    </FormField>
  );
}
