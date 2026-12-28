import { TextInput as NativeInput, View } from 'react-native';
import type { PasswordInputProps, SearchBarProps, TextInputProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { toAsciiDigits } from '../core/validation/egyptianValidation';
import { translate } from '../helpers/translate';
import { useDirection } from '../hooks/useDirection';
import { DREVO_TYPE } from '../theme/drevoTheme';
import { FormField } from './FormField';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { TextInputField } from './UiControls';

const KEYBOARD = { text: 'default', number: 'number-pad', phone: 'phone-pad', email: 'email-address', url: 'url' } as const;
const box = { minHeight: 48, borderRadius: 14, borderWidth: 1.5, backgroundColor: colors.white, paddingHorizontal: 14, fontSize: 14, fontWeight: '600', color: colors.ink } as const;

const registration = { height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.white, paddingHorizontal: 16, fontSize: 16, fontWeight: '500', color: colors.ink } as const;

const chat = { minHeight: 44, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas, paddingHorizontal: 14, fontSize: 12, color: colors.ink } as const;

const payment = { height: 50, borderRadius: 14, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.canvas, paddingHorizontal: 14, fontSize: 15, fontWeight: '600', color: colors.ink, ...DREVO_TYPE.mono } as const;
/** These two forms show examples in full grey. */
const isPlain = (look: TextInputProps['look']) => !look || look === 'chat' || look === 'payment';

export function TextInput({ value, onChange, label, placeholder, error, hint, startIcon, multiline, disabled, direction = 'auto', keyboard = 'text', maxLength, digitsOnly, range, labelSize, labelEnd, success, look, onSubmit, testId }: TextInputProps) {
  const { isRtl, text } = useDirection();
  const longest = range ? String(range.max).length : maxLength;
  const change = (typed: string) => onChange(digitsOnly || range ? toAsciiDigits(typed).replace(/\D/g, '').slice(0, longest) : typed);
  return (
    <FormField label={label} error={error} hint={hint} labelSize={look === 'payment' ? 'label' : labelSize} hintSize={look === 'payment' ? 'body' : undefined} labelGap={look && 6} labelEnd={labelEnd} success={success}>
      <View>
        <NativeInput testID={testId} accessibilityLabel={label ?? placeholder} value={value} onChangeText={change} placeholder={placeholder} placeholderTextColor={isPlain(look) ? '#6B7189' : `${colors.inkMuted}99`} keyboardType={KEYBOARD[keyboard]} multiline={multiline} editable={!disabled} maxLength={longest} returnKeyType={onSubmit && 'send'} onSubmitEditing={onSubmit}
          style={[look === 'chat' ? chat : look === 'payment' ? payment : look ? registration : [box, { borderColor: error ? colors.crimson : colors.border }], multiline && { minHeight: 88, textAlignVertical: 'top', paddingTop: 12 }, direction === 'ltr' || range ? { textAlign: 'left', writingDirection: 'ltr' } : text, startIcon && (isRtl ? { paddingRight: 44 } : { paddingLeft: 44 }), disabled && { opacity: 0.6 }]} />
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
