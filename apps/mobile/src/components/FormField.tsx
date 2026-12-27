import { View } from 'react-native';
import type { FormFieldProps } from '../core/types/components';
import { AppText } from './AppText';

/** The label above an input, and the error or hint below it. */
export function FormField({ label, error, hint, children, labelSize = 'body' }: FormFieldProps) {
  return (
    <View>
      {label ? <View style={{ marginBottom: labelSize === 'body' ? 6 : 8 }}><AppText text={label} size={labelSize} weight="bold" color="ink" lineHeight={labelSize === 'bodyLarge' ? 20 : undefined} /></View> : null}
      {children}
      {error ? <View accessibilityLiveRegion="polite" style={{ marginTop: 6 }}><AppText text={error} size="caption" weight="semibold" color="crimson" /></View>
        : hint ? <View style={{ marginTop: 6 }}><AppText text={hint} size="caption" color="inkMuted" weight="regular" /></View> : null}
    </View>
  );
}
