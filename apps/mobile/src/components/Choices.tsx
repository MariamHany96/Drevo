import { useState } from 'react';
import { Pressable, Switch as NativeSwitch, TouchableOpacity, View } from 'react-native';
import type { CheckboxProps, SelectProps, SwitchProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { useDirection } from '../hooks/useDirection';
import { DREVO_SHADOWS } from '../theme/drevoTheme';
import { AppText } from './AppText';
import { FormField } from './FormField';
import { Icon } from './Icon';
import { BottomSheet } from './Overlays';
import { ListItem } from './Surfaces';

export function Checkbox({ checked, onChange, label, disabled, testId }: CheckboxProps) {
  const { row } = useDirection();
  return (
    <Pressable testID={testId} accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked, disabled }} disabled={disabled} onPress={() => onChange(!checked)} style={[row, { alignItems: 'center', gap: 8, minHeight: 44 }]}>
      <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', borderColor: checked ? colors.cobalt : colors.borderStrong, backgroundColor: checked ? colors.cobalt : colors.white }}>{checked ? <Icon name="check" size="small" color="white" /> : null}</View>
      <AppText text={label} weight="semibold" color="ink" />
    </Pressable>
  );
}
export const Switch = ({ value, onChange, label, disabled, size, testId }: SwitchProps) => (size === 'large' ? (
  <TouchableOpacity testID={testId} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} activeOpacity={0.85} disabled={disabled} onPress={() => onChange(!value)} style={{ width: 56, height: 44, justifyContent: 'center' }}>
    <View style={{ width: 56, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center', backgroundColor: value ? colors.cobalt : colors.borderStrong }}>
      <View style={[{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.white, transform: [{ translateX: value ? 24 : 0 }] }, DREVO_SHADOWS.soft]} />
    </View>
  </TouchableOpacity>
) : (
  <NativeSwitch testID={testId} accessibilityLabel={label} value={value} onValueChange={onChange} disabled={disabled} trackColor={{ false: colors.borderStrong, true: colors.cobalt }} thumbColor={colors.white} />
));
/** Opens the choices in a sheet from the bottom. */
export function Select({ value, options, onChange, label, error, disabled, testId }: SelectProps) {
  const { row } = useDirection();
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.value === value)?.text ?? '';
  return (
    <FormField label={label} error={error}>
      <Pressable testID={testId} accessibilityRole="combobox" accessibilityLabel={label} accessibilityValue={{ text: chosen }} accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={() => setOpen(true)}
        style={[row, { minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: error ? colors.crimson : colors.border, backgroundColor: colors.white, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'space-between' }]}>
        <AppText text={chosen} size="bodyLarge" weight="semibold" color="ink" />
        <Icon name="chevronDown" color="inkMuted" />
      </Pressable>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} title={label ?? ''}>
        {options.map((o) => <ListItem key={o.value} title={o.text} end={o.value === value ? <Icon name="check" color="cobalt" /> : <View />} onPress={() => { setOpen(false); onChange(o.value); }} />)}
      </BottomSheet>
    </FormField>
  );
}
