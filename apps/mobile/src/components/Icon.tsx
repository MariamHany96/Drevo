import { View } from 'react-native';
import { DIRECTIONAL_ICONS, ICON_SIZES, type IconProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { useDirection } from '../hooks/useDirection';
import { icons } from '../icons';

export function Icon({ name, size = 'medium', color = 'ink', strokeWidth, turns, label }: IconProps) {
  const { isRtl, flip } = useDirection();
  const Drawing = icons[name];
  const drawing = (
    <Drawing size={typeof size === 'number' ? size : ICON_SIZES[size]} color={colors[color]} strokeWidth={strokeWidth}
      accessible={Boolean(label)} accessibilityLabel={label} accessibilityRole={label ? 'image' : undefined} importantForAccessibility={label ? 'yes' : 'no-hide-descendants'} />
  );
  return isRtl && (turns || DIRECTIONAL_ICONS.has(name)) ? <View style={flip}>{drawing}</View> : drawing;
}
