import { StyleSheet, Text, TextInput as NativeInput, View } from 'react-native';
import type { PhoneInputProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { toAsciiDigits } from '../core/validation/egyptianValidation';
import { textLook } from './AppText';
import { FormField } from './FormField';

/** An Egyptian mobile number. Arabic digits are turned into Latin ones, and anything else is dropped. */
export function PhoneInput({ value, onChange, label, error, look, testId }: PhoneInputProps) {
  const inRegistration = look === 'registration';
  return (
    <FormField label={label} error={error} labelSize="bodyLarge" labelGap={inRegistration ? 6 : undefined}>
      <View style={styles.row}>
        <View style={[styles.country, inRegistration && { borderRadius: 14, borderColor: colors.borderStrong }]}>
          {/* Not AppText: in Arabic it would turn +20 into 20+. */}
          <Text style={inRegistration ? textLook('bodyLarge', 'semibold', 'inkMuted') : textLook('label', 'bold', 'inkMuted')}>EG</Text>
          <Text style={textLook(inRegistration ? 'bodyXLarge' : 'bodyLarge', 'bold', 'ink')}>+20</Text>
        </View>
        <NativeInput testID={testId} accessibilityLabel={label} value={value} maxLength={11} keyboardType="phone-pad" autoComplete="tel" placeholder={inRegistration ? '010 1234 5678' : '01012345678'} placeholderTextColor={`${colors.inkMuted}99`}
          onChangeText={(t) => onChange(toAsciiDigits(t).replace(/\D/g, '').slice(0, 11))} style={[styles.input, inRegistration && { borderRadius: 14 }]} />
      </View>
    </FormField>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  country: { height: 52, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: { flex: 1, height: 52, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderStrong, fontSize: 16, fontWeight: '600', color: colors.ink, textAlign: 'left' },
});
