import { TextInput as NativeInput, View } from 'react-native';
import type { PasswordInputProps, SearchBarProps, TextInputProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { translate } from '../helpers/translate';
import { useDirection } from '../hooks/useDirection';
import { FormField } from './FormField';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { TextInputField } from './UiControls';

const KEYBOARD = { text: 'default', number: 'number-pad', phone: 'phone-pad', email: 'email-address', url: 'url' } as const;
const box = { minHeight: 48, borderRadius: 14, borderWidth: 1.5, backgroundColor: colors.white, paddingHorizontal: 14, fontSize: 14, fontWeight: '600', color: colors.ink } as const;

export function TextInput({ value, onChange, label, placeholder, error, hint, startIcon, multiline, disabled, direction = 'auto', keyboard = 'text', maxLength, testId }: TextInputProps) {
  const { isRtl, text } = useDirection();
  return (
    <FormField label={label} error={error} hint={hint}>
      <View>
        <NativeInput testID={testId} accessibilityLabel={label ?? placeholder} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#6B7189" keyboardType={KEYBOARD[keyboard]} multiline={multiline} editable={!disabled} maxLength={maxLength}
          style={[box, { borderColor: error ? colors.crimson : colors.border }, multiline && { minHeight: 88, textAlignVertical: 'top', paddingTop: 12 }, direction === 'ltr' ? { textAlign: 'left', writingDirection: 'ltr' } : text, startIcon && (isRtl ? { paddingRight: 44 } : { paddingLeft: 44 }), disabled && { opacity: 0.6 }]} />
        {startIcon ? <View pointerEvents="none" style={[{ position: 'absolute', top: 16 }, isRtl ? { right: 14 } : { left: 14 }]}><Icon name={startIcon} color="inkMuted" /></View> : null}
      </View>
    </FormField>
  );
}
/** Hides what is typed, with a button to show it. */
export function PasswordInput({ value, onChange, label, placeholder, error, hint, disabled }: PasswordInputProps) {
  const { isRtl } = useDirection();
  return <TextInputField password ltrValue isRtl={isRtl} label={label} value={value} onChangeText={onChange} placeholder={placeholder} error={error ?? undefined} helperText={hint} editable={!disabled} />;
}
export function SearchBar({ value, onChange, placeholder, onClear, testId }: SearchBarProps) {
  const { isRtl, text } = useDirection();
  return (
    <View>
      <NativeInput testID={testId} accessibilityRole="search" accessibilityLabel={placeholder} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#6B7189" returnKeyType="search" style={[box, { minHeight: 44, borderColor: colors.border, paddingHorizontal: 44 }, text]} />
      <View pointerEvents="none" style={[{ position: 'absolute', top: 14 }, isRtl ? { right: 14 } : { left: 14 }]}><Icon name="search" color="inkMuted" /></View>
      {value && onClear ? <View style={[{ position: 'absolute', top: 0 }, isRtl ? { left: 0 } : { right: 0 }]}><IconButton icon="close" iconSize="medium" variant="plain" accessibilityLabel={translate('common.clear')} onPress={onClear} /></View> : null}
    </View>
  );
}
