import { DIRECTIONAL_ICONS, ICON_SIZES, type IconProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { useDirection } from '../hooks/useDirection';
import { icons } from '../icons';

export function Icon({ name, size = 'medium', color = 'ink', strokeWidth, label }: IconProps) {
  const { flip } = useDirection();
  const Drawing = icons[name];
  return (
    <Drawing size={typeof size === 'number' ? size : ICON_SIZES[size]} color={colors[color]} strokeWidth={strokeWidth} style={DIRECTIONAL_ICONS.has(name) ? flip : undefined}
      accessible={Boolean(label)} accessibilityLabel={label} accessibilityRole={label ? 'image' : undefined} importantForAccessibility={label ? 'yes' : 'no-hide-descendants'} />
  );
}
