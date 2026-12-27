import type { FormFieldProps } from '@core/types/components';
import { AppText } from './AppText';

/** The label above an input, and the error or hint below it. */
export function FormField({ label, error, hint, children, inputId, labelSize = 'body' }: FormFieldProps) {
  return (
    <div className="w-full">
      {label && <label htmlFor={inputId} className={labelSize === 'body' ? 'block mb-1.5' : 'block mb-2'}><AppText text={label} size={labelSize} weight="bold" color="ink" /></label>}
      {children}
      {error ? <div id={inputId && `${inputId}-error`} role="alert" className="mt-1.5"><AppText text={error} weight="semibold" color="crimson" /></div>
        : hint ? <div className="mt-1.5"><AppText text={hint} size="caption" color="inkMuted" /></div> : null}
    </div>
  );
}
