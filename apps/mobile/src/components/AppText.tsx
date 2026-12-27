import { Text, type TextStyle } from 'react-native';
import type { AppTextProps } from '../core/types/components';
import { colors, fontSize, fontWeight, type ColorName, type FontSizeName } from '../core/utils/designTokens';
import { useDirection } from '../hooks/useDirection';
import { DREVO_TYPE } from '../theme/drevoTheme';

/** Only these sizes have a fixed line height. The others follow the typeface of the phone, as they always did. */
const LINE_HEIGHT: Partial<Record<FontSizeName, number>> = { heading: 34, display: 37 };
const TRACKING: Partial<Record<FontSizeName, number>> = { heading: -0.5, display: -0.6 };
const sizeOf = (size: FontSizeName) => (size === 'display' ? 31 : fontSize[size]);
const seeThrough = (color: ColorName, percent: number) => `rgba(${[1, 3, 5].map((i) => parseInt(colors[color].slice(i, i + 2), 16)).join(',')},${percent / 100})`;

/** The look of a size, for the few places that need a Text of their own. */
export const textLook = (size: FontSizeName, weight: keyof typeof fontWeight, color?: ColorName): TextStyle => ({
  fontSize: sizeOf(size), fontWeight: fontWeight[weight], lineHeight: LINE_HEIGHT[size], letterSpacing: TRACKING[size], ...(color ? { color: colors[color] } : {}),
});

/** All words on the screen. Without a colour it takes the one of the text around it. */
export function AppText({ text, size = 'body', weight = 'medium', color, align = 'start', numberOfLines, lineHeight, opacity, tracking, direction, mono, headingLevel, testId }: AppTextProps) {
  const { text: language } = useDirection();
  return (
    <Text testID={testId} numberOfLines={numberOfLines} accessibilityRole={headingLevel ? 'header' : undefined}
      style={[textLook(size, weight, color), mono && DREVO_TYPE.mono, direction === 'ltr' ? { writingDirection: 'ltr', textAlign: language.textAlign } : direction !== 'content' && language, align === 'center' && { textAlign: 'center' }, align === 'end' && { textAlign: language.textAlign === 'right' ? 'left' : 'right' }, lineHeight ? { lineHeight } : null, tracking && { letterSpacing: tracking === 'wide' ? 0.5 : undefined }, color && opacity !== undefined ? { color: seeThrough(color, opacity) } : null]}>
      {text}
    </Text>
  );
}
