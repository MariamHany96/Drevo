import { Text, TouchableOpacity } from 'react-native';
import type { LinkProps } from '../core/types/components';
import { useDirection } from '../hooks/useDirection';
import { openExternalUrl } from '../services/nativeBridge';
import { textLook } from './AppText';
import { Icon } from './Icon';

/** Words that can be pressed. The area around them reacts too, so small words are easy to hit. */
export function Link({ text, onPress, url, size = 'body', weight = 'bold', color = 'cobalt', startIcon, iconSize = 'small', underline = false, paddingX = 0, paddingY = 0, lineHeight, testId }: LinkProps) {
  const { row } = useDirection();
  return (
    <TouchableOpacity testID={testId} accessibilityRole="link" activeOpacity={0.75} onPress={url ? () => void openExternalUrl(url) : onPress} hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }} style={[row, { alignItems: 'center', gap: 4, paddingHorizontal: paddingX, paddingVertical: paddingY }]}>
      {startIcon && <Icon name={startIcon} size={iconSize} color={color} />}
      <Text style={[textLook(size, weight, color), underline && { textDecorationLine: 'underline' }, lineHeight ? { lineHeight } : null]}>{text}</Text>
    </TouchableOpacity>
  );
}
