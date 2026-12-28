import { View } from 'react-native';
import type { FormFieldProps } from '../core/types/components';
import { useDirection } from '../hooks/useDirection';
import { AppText } from './AppText';

/** The label above an input, and the error or hint below it. */
export function FormField({ label, error, hint, children, labelSize = 'body', labelWeight = 'bold', labelLineHeight, labelGap, labelEnd, success, hintSize = 'caption' }: FormFieldProps) {
  const { row } = useDirection();
  return (
    <View>
      {label ? (
        <View style={[row, { marginBottom: labelGap ?? (labelSize === 'body' ? 6 : 8), alignItems: 'center', justifyContent: 'space-between' }]}>
          <AppText text={label} size={labelSize} weight={labelWeight} color="ink" lineHeight={labelLineHeight ?? (labelSize === 'bodyLarge' && labelGap === undefined ? 20 : undefined)} />
          {labelEnd ? <AppText text={labelEnd} weight="bold" color="inkMuted" /> : null}
        </View>
      ) : null}
      {children}
      {error ? <View accessibilityLiveRegion="polite" style={{ marginTop: 6 }}><AppText text={error} size="caption" weight="semibold" color="crimson" /></View>
        : success ? <View style={{ marginTop: 6 }}><AppText text={success} weight="semibold" color="emerald" /></View>
        : hint ? <View style={{ marginTop: 6 }}><AppText text={hint} size={hintSize} color="inkMuted" weight="regular" /></View> : null}
    </View>
  );
}
