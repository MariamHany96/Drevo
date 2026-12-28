import { Text, TouchableOpacity, type ViewStyle } from 'react-native';
import type { ButtonProps, ButtonSize, ButtonVariant } from '../core/types/components';
import { colors, radius as radii, type ColorName, type FontSizeName } from '../core/utils/designTokens';
import { useDirection } from '../hooks/useDirection';
import { openExternalUrl } from '../services/nativeBridge';
import { DREVO_SHADOWS, DREVO_TYPE } from '../theme/drevoTheme';
import { textLook } from './AppText';
import { Icon } from './Icon';
import { Loader } from './Loader';

const look = (backgroundColor: string, words: ColorName, borderColor?: string) => ({ words, box: { backgroundColor, ...(borderColor ? { borderColor, borderWidth: 1 } : {}) } as ViewStyle });
const VARIANT: Record<ButtonVariant, ReturnType<typeof look>> = {
  primary: look(colors.cobalt, 'white'),
  secondary: look(colors.cobaltSoft, 'cobalt', colors.cobaltBorder),
  muted: look(colors.surfaceMuted, 'ink', colors.border),
  quiet: look(colors.canvas, 'ink', colors.border),
  outline: look(colors.white, 'ink', colors.border),
  text: look('transparent', 'cobalt'),
  danger: look(colors.crimson, 'white'),
  success: look(colors.emeraldBright, 'white'),
  dark: look(colors.ink, 'white'),
  glass: look('rgba(255,255,255,0.14)', 'white', 'rgba(255,255,255,0.5)'),
  glassSoft: look('rgba(255,255,255,0.16)', 'white', 'rgba(255,255,255,0.35)'),
  accent: look(colors.amber, 'ink'),
  dangerOutline: look(colors.white, 'crimson', 'rgba(180,35,24,0.25)'),
  dangerQuiet: look(colors.white, 'ink', colors.crimsonBorder),
  clear: look(colors.white, 'inkMuted', colors.border),
  soft: look(colors.cobaltSoft, 'cobalt'),
  code: look(colors.canvas, 'inkMuted', colors.border),
};
const SIZE: Record<ButtonSize, { height: number; paddingX: number; paddingY: number; gap: number; text: FontSizeName; icon: number }> = {
  xsmall: { height: 34, paddingX: 10, paddingY: 6, gap: 6, text: 'caption', icon: 14 },
  small: { height: 40, paddingX: 14, paddingY: 6, gap: 6, text: 'body', icon: 14 },
  medium: { height: 46, paddingX: 18, paddingY: 8, gap: 8, text: 'bodyLarge', icon: 16 },
  large: { height: 54, paddingX: 18, paddingY: 12, gap: 8, text: 'bodyXLarge', icon: 16 },
};

/** The payment window. */
const PAYMENT: Partial<Record<ButtonVariant, { height: number; text: FontSizeName; radius: number; paddingX: number; words?: ColorName }>> = {
  primary: { height: 52, text: 'bodyXLarge', radius: 14, paddingX: 20 },
  danger: { height: 52, text: 'bodyLarge', radius: 14, paddingX: 0 },
  dark: { height: 50, text: 'bodyLarge', radius: 14, paddingX: 0 },
  quiet: { height: 44, text: 'label', radius: 12, paddingX: 14, words: 'inkSecondary' },
};

export function Button({ text, onPress, size = 'medium', variant = 'primary', startIcon, endIcon, iconSize, iconColor, loading = false, disabled = false, fullWidth = false, accessibilityLabel, height, radius = 'button', textSize, textWeight, paddingX, glow = false, disabledOpacity = 55, look: buttonLook, url, testId }: ButtonProps) {
  const { row } = useDirection();
  const s = SIZE[size], v = VARIANT[variant], icon = iconSize ?? s.icon, visible = height ?? s.height, off = disabled || loading;
  const reach = Math.max(0, (44 - Math.max(visible, 28)) / 2);
  const press = url ? () => void openExternalUrl(url) : onPress;
  if (variant === 'code') return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityLabel={accessibilityLabel} activeOpacity={0.75} disabled={off} onPress={press} hitSlop={10} style={[row, v.box, { alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.badge }]}>
      <Text style={[textLook('micro', 'regular', v.words), DREVO_TYPE.mono, { writingDirection: 'ltr' }]}>{text}</Text>
      {endIcon ? <Icon name={endIcon} size="tiny" color={iconColor ?? v.words} /> : null}
    </TouchableOpacity>
  );
  const p = buttonLook === 'payment' ? PAYMENT[variant] : undefined;
  if (p) return (
    <TouchableOpacity testID={testId} accessibilityRole={url ? 'link' : 'button'} accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled: off, busy: loading }} activeOpacity={0.85} disabled={off} onPress={press}
      style={[row, v.box, glow && DREVO_SHADOWS.button, { height: p.height, paddingHorizontal: p.paddingX, borderRadius: p.radius, alignItems: 'center', justifyContent: 'center', gap: 8 }, fullWidth && { width: '100%' }, off && { opacity: disabledOpacity / 100 }]}>
      {loading ? <Loader color="white" /> : startIcon ? <Icon name={startIcon} size={icon} color="white" /> : null}
      <Text style={textLook(textSize ?? p.text, 'bold', p.words ?? v.words)}>{text}</Text>
      {endIcon && !loading ? <Icon name={endIcon} size={icon} color="white" /> : null}
    </TouchableOpacity>
  );
  if (buttonLook === 'raised') return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? text} accessibilityState={{ disabled: off, busy: loading }} activeOpacity={0.82} disabled={off} onPress={onPress} hitSlop={{ top: reach, bottom: reach }}
      style={[row, { borderWidth: 1, borderColor: v.box.borderColor ?? v.box.backgroundColor, backgroundColor: v.box.backgroundColor, minHeight: s.height, paddingHorizontal: s.paddingX, borderRadius: radii.button, gap: 8, alignItems: 'center', justifyContent: 'center' }, fullWidth && { width: '100%' }, variant === 'primary' && !off && DREVO_SHADOWS.button, off && { opacity: 0.52 }]}>
      {loading ? <Loader color={v.words} /> : (
        <>
          {startIcon ? <Icon name={startIcon} size={icon} color={iconColor ?? v.words} /> : null}
          <Text style={textLook(s.text, 'extrabold', v.words)} numberOfLines={1}>{text}</Text>
          {endIcon ? <Icon name={endIcon} size={icon} color={iconColor ?? v.words} /> : null}
        </>
      )}
    </TouchableOpacity>
  );
  return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled: off, busy: loading }} activeOpacity={0.85} disabled={off} onPress={onPress} hitSlop={{ top: reach, bottom: reach }}
      style={[row, v.box, glow && DREVO_SHADOWS.button, { minHeight: visible, paddingHorizontal: paddingX ?? s.paddingX, paddingVertical: variant === 'accent' ? 7 : s.paddingY, borderRadius: radii[radius], gap: variant === 'glass' ? 6 : s.gap, alignItems: 'center', justifyContent: 'center' }, fullWidth && { width: '100%' }, off && { opacity: disabledOpacity / 100 }]}>
      {loading ? <Loader color={v.words} /> : startIcon ? <Icon name={startIcon} size={icon} color={iconColor ?? v.words} /> : null}
      <Text style={[textLook(textSize ?? s.text, textWeight ?? (variant === 'accent' ? 'extrabold' : 'bold'), v.words), { flexShrink: 1, textAlign: 'center' }]}>{text}</Text>
      {endIcon && !loading ? <Icon name={endIcon} size={icon} color={iconColor ?? v.words} /> : null}
    </TouchableOpacity>
  );
}
