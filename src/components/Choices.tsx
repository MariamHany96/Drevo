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
  const button = { type: 'button', role: 'switch', 'aria-checked': value, 'aria-label': label, 'data-testid': testId, disabled, onClick: () => onChange(!value) } as const;
  if (size === 'large') return (
    <button {...button} className="w-14 h-11 shrink-0 flex items-center cursor-pointer disabled:opacity-50">
      {/* On is always on the right, in Arabic too. */}
      <span dir="ltr" className={`block w-14 h-8 rounded-tile relative transition-colors duration-150 ${value ? 'bg-cobalt' : 'bg-border-strong'}`}>
        <span className={`absolute top-[3px] left-[3px] w-[26px] h-[26px] rounded-[13px] bg-white shadow-[0_1px_3px_rgba(10,18,48,0.3)] transition-transform duration-150 ${value ? 'translate-x-[24px]' : 'translate-x-0'}`} />
      </span>
    </button>
  );
  return (
    <button {...button} className="min-w-[44px] h-11 inline-flex items-center justify-center cursor-pointer disabled:opacity-50">
      <span className={`w-11 h-6 p-0.5 rounded-full flex transition-colors ${value ? 'bg-cobalt justify-end' : 'bg-border-strong justify-start'}`}><span className="w-5 h-5 rounded-full bg-white" /></span>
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
