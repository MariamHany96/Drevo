import { DIRECTIONAL_ICONS, ICON_SIZES, type IconProps } from '@core/types/components';
import { colors } from '@core/utils/designTokens';
import { icons } from '@icons/index';

export function Icon({ name, size = 'medium', color, strokeWidth, turns, label }: IconProps) {
  const Drawing = icons[name], px = typeof size === 'number' ? size : ICON_SIZES[size];
  return (
    <Drawing size={px} strokeWidth={strokeWidth} color={color ? colors[color] : 'currentColor'} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined}
      className={`shrink-0 ${turns || DIRECTIONAL_ICONS.has(name) ? 'yd-flip' : ''}`} />
  );
}
