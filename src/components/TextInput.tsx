import { useId, useState } from 'react';
import type { PasswordInputProps, SearchBarProps, TextInputProps } from '@core/types/components';
import { toAsciiDigits } from '@core/validation/egyptianValidation';
import { translate } from '@helpers/translate';
import { FormField } from './FormField';
import { Icon } from './Icon';

const KEYBOARD = { text: 'text', number: 'numeric', phone: 'tel', email: 'email', url: 'url' } as const;
const frame = (error?: string | null) => `w-full bg-white border text-[15px] font-medium text-ink placeholder:text-ink-muted/75 transition-all focus:outline-none disabled:opacity-60 ${error ? 'border-crimson focus:border-crimson' : 'border-border-strong hover:border-ink-muted focus:border-cobalt focus:ring-4 focus:ring-cobalt-border'}`;
const describe = (id: string, error?: string | null) => ({ 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined });

const LOOK = {
  student: 'w-full min-w-0 box-border h-[52px] px-4 rounded-[14px] bg-white border border-border-strong text-[16px] font-medium text-ink',
  profile: 'w-full min-h-[52px] px-4 rounded-[14px] bg-white border-[1.5px] border-border-strong text-[15px] font-medium text-ink focus:outline-none focus:border-cobalt focus:ring-4 focus:ring-cobalt-border/55',
  report: 'w-full p-3 rounded-medium border border-border-strong text-[16px] leading-[1.4286] focus:outline-none focus:border-cobalt',
  chat: 'w-full block px-3.5 py-2.5 bg-canvas border border-border rounded-tile text-xs text-ink focus:outline-none focus:border-cobalt focus:bg-white transition-all',
  payment: 'w-full block h-[50px] px-3.5 rounded-[14px] bg-canvas border border-border-strong text-ink font-mono text-start text-[15px] focus:bg-white focus:outline-none focus:border-cobalt focus:ring-4 focus:ring-cobalt-border',
  coach: 'w-full min-w-0 box-border h-[52px] px-4 rounded-[14px] bg-white border border-border-strong text-[16px] font-medium text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-cobalt focus:ring-4 focus:ring-cobalt-border/50 transition-colors',
};
/** The labels that go with a look. The others follow `labelSize`. */
const LABEL = { profile: { labelSize: 'label', labelWeight: 'semibold', labelLineHeight: 22 }, report: { labelSize: 'bodyLarge', labelGap: 0 }, payment: { labelSize: 'label', labelLineHeight: 22, hintSize: 'body', hintWeight: 'regular', hintLineHeight: 22 } } as const;

export function TextInput({ value, onChange, label, placeholder, error, hint, startIcon, multiline, disabled, direction = 'auto', keyboard = 'text', maxLength, digitsOnly, range, mono, labelSize, labelEnd, success, required, look, testId }: TextInputProps) {
  const id = useId();
  const change = (typed: string) => onChange(digitsOnly ? toAsciiDigits(typed).replace(/\D/g, '').slice(0, maxLength) : typed);
  const common = { id, value, placeholder, disabled, maxLength, required, 'data-testid': testId, dir: direction === 'ltr' ? 'ltr' : undefined, inputMode: KEYBOARD[keyboard], ...describe(id, error) } as const;
  return (
    <FormField label={label} error={error} hint={hint} inputId={id} labelSize={labelSize} labelEnd={labelEnd} success={success} {...(look === 'profile' || look === 'report' || look === 'payment' ? LABEL[look] : {})}>
      <div className={look === 'report' ? 'text-sm' : look === 'payment' ? undefined : 'relative'}>
        {startIcon && <span className="absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"><Icon name={startIcon} color="inkMuted" /></span>}
        {multiline
          ? <textarea {...common} rows={4} onChange={(e) => change(e.target.value)} className={look ? LOOK[look] : `${frame(error)} px-4 py-2.5 rounded-[14px]`} />
          : <input {...common} type={range ? 'number' : keyboard === 'phone' ? 'tel' : 'text'} min={range?.min} max={range?.max} onChange={(e) => change(e.target.value)} className={`${look ? LOOK[look] : `${frame(error)} min-h-[52px] py-2.5 pe-4 rounded-[14px] ${startIcon ? 'ps-11' : 'ps-4'}`} ${mono ? 'font-mono tabular-nums' : ''}`} />}
      </div>
    </FormField>
  );
}

/** Hides what is typed, with a button to show it. */
export function PasswordInput({ value, onChange, label, placeholder, error, hint, disabled, maxLength, isNew, testId }: PasswordInputProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <FormField label={label} error={error} hint={hint} inputId={id}>
      <div className="relative">
        <input id={id} type={shown ? 'text' : 'password'} dir="ltr" autoComplete={isNew ? 'new-password' : 'current-password'} value={value} placeholder={placeholder} disabled={disabled} maxLength={maxLength} data-testid={testId}
          onChange={(e) => onChange(e.target.value)} className={`${frame(error)} min-h-[52px] py-2.5 ps-4 pe-11 rounded-[14px]`} {...describe(id, error)} />
        <button type="button" aria-label={translate('common.togglePassword')} aria-pressed={shown} onClick={() => setShown((v) => !v)} className="absolute end-0 inset-y-0 w-11 flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer">
          <Icon name={shown ? 'eyeOff' : 'eye'} />
        </button>
      </div>
    </FormField>
  );
}

export function SearchBar({ value, onChange, placeholder, onClear, testId }: SearchBarProps) {
  return (
    <div className="relative w-full">
      <span className="absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"><Icon name="search" color="inkMuted" /></span>
      <input type="text" role="searchbox" aria-label={placeholder} value={value} placeholder={placeholder} data-testid={testId} onChange={(e) => onChange(e.target.value)} className={`${frame()} min-h-[44px] py-2 ps-11 pe-11 rounded-[14px]`} />
      {value && onClear && <button type="button" aria-label={translate('common.clear')} onClick={onClear} className="absolute end-0 inset-y-0 w-11 flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"><Icon name="close" /></button>}
    </div>
  );
}
