import { useRef, type ComponentRef } from 'react';
import { StyleSheet, TextInput as NativeInput, View } from 'react-native';
import type { OTPInputProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { toAsciiDigits } from '../core/validation/egyptianValidation';
import { translate } from '../helpers/translate';

/** One box for each digit of a code. Typing moves on, Backspace in an empty box steps back, and a pasted code fills them all. */
export function OTPInput({ value, onChange, size = 'large', testId }: OTPInputProps) {
  const boxes = useRef<Array<ComponentRef<typeof NativeInput> | null>>([]);
  const last = value.length - 1;
  const type = (index: number, text: string) => {
    const digits = toAsciiDigits(text).replace(/\D/g, '');
    if (digits.length > 1) {
      onChange(value.map((_, i) => digits[i] ?? ''));
      boxes.current[Math.min(digits.length, value.length, last)]?.focus();
      return;
    }
    onChange(value.map((d, i) => (i === index ? digits : d)));
    if (digits && index < last) boxes.current[index + 1]?.focus();
  };
  return (
    <View style={[styles.row, size === 'medium' && { paddingVertical: 8 }]}>
      {value.map((digit, i) => (
        <NativeInput key={i} ref={(el) => { boxes.current[i] = el; }} testID={testId && `${testId}-${i}`} accessibilityLabel={translate('common.digitOf', { number: i + 1, total: value.length })} value={digit} keyboardType="number-pad"
          maxLength={i === 0 ? value.length : 1} onChangeText={(t) => type(i, t)} onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Backspace' && !digit && i > 0) boxes.current[i - 1]?.focus(); }} style={[styles.box, size === 'medium' && styles.medium]} />
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 10 },
  box: { width: 45, height: 56, borderRadius: 12, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.borderStrong, textAlign: 'center', fontSize: 22, fontWeight: '900', color: colors.cobalt },
  medium: { width: 44, borderRadius: 14, fontSize: 20, fontWeight: '800' },
});
