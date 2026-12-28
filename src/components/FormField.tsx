import type { FormFieldProps } from '@core/types/components';
import { AppText } from './AppText';

/** The label above an input, and the error or hint below it. */
export function FormField({ label, error, hint, children, inputId, labelSize = 'body', labelWeight = 'bold', labelLineHeight, labelGap = 6, labelEnd, success, hintSize = 'caption', hintWeight, hintLineHeight }: FormFieldProps) {
  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between" style={{ marginBottom: labelGap }}>
          <label htmlFor={inputId}><AppText text={label} size={labelSize} weight={labelWeight} color="ink" lineHeight={labelLineHeight} /></label>
          {labelEnd && <span className="font-mono tabular-nums"><AppText text={labelEnd} weight="bold" color="inkMuted" lineHeight={22} /></span>}
        </div>
      )}
      {children}
      {error ? <div id={inputId && `${inputId}-error`} role="alert" className="mt-1.5"><AppText text={error} weight="semibold" color="crimson" /></div>
        : success ? <div className="mt-1.5"><AppText text={success} weight="semibold" color="emerald" lineHeight={22} /></div>
        : hint ? <div className="mt-1.5"><AppText text={hint} size={hintSize} weight={hintWeight} color="inkMuted" lineHeight={hintLineHeight} /></div> : null}
    </div>
  );
}
