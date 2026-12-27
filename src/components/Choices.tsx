import { useId } from 'react';
import type { CheckboxProps, SelectProps, SwitchProps } from '@core/types/components';
import { AppText } from './AppText';
import { FormField } from './FormField';

export function Checkbox({ checked, onChange, label, disabled, testId }: CheckboxProps) {
  return (
    <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer">
      <input type="checkbox" data-testid={testId} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-cobalt cursor-pointer" />
      <AppText text={label} weight="semibold" color="ink" />
    </label>
  );
}

export function Switch({ value, onChange, label, disabled, size = 'medium', testId }: SwitchProps) {
  const [track, thumb] = size === 'large' ? ['w-14 h-8 p-[3px]', 'w-[26px] h-[26px]'] : ['w-11 h-6 p-0.5', 'w-5 h-5'];
  return (
    <button type="button" role="switch" aria-checked={value} aria-label={label} data-testid={testId} disabled={disabled} onClick={() => onChange(!value)} className="min-w-[44px] h-11 inline-flex items-center justify-center cursor-pointer disabled:opacity-50">
      <span className={`${track} rounded-full flex transition-colors ${value ? 'bg-cobalt justify-end' : 'bg-border-strong justify-start'}`}><span className={`${thumb} rounded-full bg-white`} /></span>
    </button>
  );
}

export function Select({ value, options, onChange, label, error, disabled, testId }: SelectProps) {
  const id = useId();
  return (
    <FormField label={label} error={error} inputId={id}>
      <select id={id} data-testid={testId} value={value} disabled={disabled} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} onChange={(e) => onChange(e.target.value)}
        className={`w-full min-h-[52px] px-4 py-2.5 rounded-[14px] bg-white border text-[15px] font-medium text-ink transition-all focus:outline-none ${error ? 'border-crimson' : 'border-border-strong hover:border-ink-muted focus:border-cobalt focus:ring-4 focus:ring-cobalt-border'}`}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
      </select>
    </FormField>
  );
}
