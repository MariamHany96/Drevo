import { TouchableOpacity, type ViewStyle } from 'react-native';
import type { IconButtonProps } from '../core/types/components';
import { colors, radius as radii, type ColorName } from '../core/utils/designTokens';
import { Icon } from './Icon';

const VARIANT: Record<NonNullable<IconButtonProps['variant']>, { icon: ColorName; box: ViewStyle }> = {
  muted: { icon: 'inkMuted', box: { backgroundColor: colors.surfaceMuted } },
  outline: { icon: 'ink', box: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border } },
  bordered: { icon: 'ink', box: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border } },
  glass: { icon: 'white', box: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' } },
  plain: { icon: 'inkMuted', box: {} },
};
/** A button without words. The area that can be pressed is always at least 44 by 44, whatever the visible size. */
export function IconButton({ icon, accessibilityLabel, onPress, size = 44, iconSize = 'large', variant = 'muted', radius = 'button', iconColor, disabled, testId }: IconButtonProps) {
  const v = VARIANT[variant];
  return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled }} activeOpacity={0.8} disabled={disabled} onPress={onPress} hitSlop={(44 - size) / 2}
      style={[v.box, { width: size, height: size, borderRadius: radii[radius], alignItems: 'center', justifyContent: 'center' }, disabled && { opacity: 0.55 }]}>
      <Icon name={icon} size={iconSize} color={iconColor ?? v.icon} />
    </TouchableOpacity>
  );
}
