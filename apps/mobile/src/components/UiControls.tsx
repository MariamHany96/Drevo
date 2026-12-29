import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type KeyboardTypeOptions,
  type ViewStyle,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { DREVO_COLORS, DREVO_RADII, DREVO_SHADOWS, rtlRow, rtlText } from '../theme/drevoTheme';
import { translate } from '../helpers/translate';

interface ButtonProps {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'emerald';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isRtl?: boolean;
  style?: ViewStyle;
}

export const DrevoButton: React.FC<ButtonProps> = ({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  isRtl = false,
  style,
}) => {
  const height = size === 'xs' ? 34 : size === 'sm' ? 40 : size === 'lg' ? 54 : 46;
  const fontSize = size === 'xs' ? 11 : size === 'sm' ? 12 : size === 'lg' ? 15 : 14;
  const isDisabled = disabled || loading;

  const variantStyle =
    variant === 'primary'
      ? { backgroundColor: DREVO_COLORS.cobalt, borderColor: DREVO_COLORS.cobalt, borderWidth: 1 }
      : variant === 'emerald'
      ? { backgroundColor: DREVO_COLORS.emeraldBright, borderColor: DREVO_COLORS.emeraldBright, borderWidth: 1 }
      : variant === 'danger'
      ? { backgroundColor: DREVO_COLORS.crimson, borderColor: DREVO_COLORS.crimson, borderWidth: 1 }
      : variant === 'secondary'
      ? { backgroundColor: DREVO_COLORS.cobaltSoft, borderColor: DREVO_COLORS.cobaltBorder, borderWidth: 1 }
      : variant === 'outline'
      ? { backgroundColor: '#FFFFFF', borderColor: DREVO_COLORS.border, borderWidth: 1 }
      : { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0 };

  const textColor =
    variant === 'primary' || variant === 'emerald' || variant === 'danger'
      ? '#FFFFFF'
      : variant === 'secondary'
      ? DREVO_COLORS.cobalt
      : DREVO_COLORS.ink;

  return (
    <TouchableOpacity accessibilityRole="button"
      activeOpacity={0.82}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.btn,
        rtlRow(isRtl),
        variantStyle,
        {
          minHeight: height,
          paddingHorizontal: size === 'xs' ? 10 : size === 'sm' ? 14 : 18,
          width: fullWidth ? '100%' : undefined,
          opacity: isDisabled ? 0.52 : 1,
        },
        variant === 'primary' && !isDisabled ? DREVO_SHADOWS.button : undefined,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {leftIcon}
          <Text style={[styles.btnText, { color: textColor, fontSize }]} numberOfLines={1}>
            {children}
          </Text>
          {rightIcon}
        </>
      )}
    </TouchableOpacity>
  );
};

interface TextInputFieldProps {
  label?: string;
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  isRtl?: boolean;
  ltrValue?: boolean;
  error?: string;
  helperText?: string;
  multiline?: boolean;
  numberOfLines?: number;
  editable?: boolean;
  /** Hides what is typed, with a button to show it. */
  password?: boolean;
  style?: ViewStyle;
}

export const TextInputField: React.FC<TextInputFieldProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  isRtl = false,
  ltrValue = false,
  error,
  helperText,
  multiline = false,
  editable = true,
  password = false,
  style,
}) => {
  const [shown, setShown] = useState(false);
  return (
  <View style={[styles.inputGroup, style]}>
    {label ? <Text style={[styles.inputLabel, rtlText(isRtl)]}>{label}</Text> : null}
    <View>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#6B7189"
      keyboardType={keyboardType}
      multiline={multiline}
      editable={editable}
      {...(password ? { secureTextEntry: !shown, autoCapitalize: 'none' as const, autoCorrect: false, spellCheck: false } : {})}
      style={[
        styles.inputBox,
        multiline && { minHeight: 88, textAlignVertical: 'top', paddingTop: 12 },
        ltrValue
          ? { textAlign: 'left', writingDirection: 'ltr' }
          : rtlText(isRtl),
        password ? (isRtl ? { paddingLeft: 44 } : { paddingRight: 44 }) : undefined,
        error ? { borderColor: DREVO_COLORS.crimson } : undefined,
      ]}
    />
    {password ? (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={translate('common.togglePassword')}
        activeOpacity={0.75}
        onPress={() => setShown((v) => !v)}
        style={[styles.eyeBtn, isRtl ? { left: 0 } : { right: 0 }]}
      >
        {shown ? <EyeOff size={16} color={DREVO_COLORS.inkMuted} /> : <Eye size={16} color={DREVO_COLORS.inkMuted} />}
      </TouchableOpacity>
    ) : null}
    </View>
    {error ? (
      <Text style={[styles.errorText, rtlText(isRtl)]}>{error}</Text>
    ) : helperText ? (
      <Text style={[styles.helperText, rtlText(isRtl)]}>{helperText}</Text>
    ) : null}
  </View>
  );
};

const styles = StyleSheet.create({
  btn: {
    borderRadius: DREVO_RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontWeight: '800',
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  inputBox: {
    minHeight: 48,
    borderRadius: DREVO_RADII.input,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  eyeBtn: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  helperText: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
});
