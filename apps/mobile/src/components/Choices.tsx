import { useState } from 'react';
import { Pressable, Switch as NativeSwitch, View } from 'react-native';
import type { CheckboxProps, SelectProps, SwitchProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { useDirection } from '../hooks/useDirection';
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
export const Switch = ({ value, onChange, label, disabled, testId }: SwitchProps) => (
  <NativeSwitch testID={testId} accessibilityLabel={label} value={value} onValueChange={onChange} disabled={disabled} trackColor={{ false: colors.borderStrong, true: colors.cobalt }} thumbColor={colors.white} />
);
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
