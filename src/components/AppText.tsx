import { createElement } from 'react';
import type { AppTextProps } from '@core/types/components';
import { lineHeights } from './lineHeights';
import { colors, fontSize, fontWeight, type FontSizeName } from '@core/utils/designTokens';

/** The big sizes sit a little tighter. */
const TRACKING: Partial<Record<FontSizeName, string>> = { heading: '-0.02em', display: '-0.025em' };

/** All words on the screen. The typeface follows the language by itself. */
export function AppText({ text, size = 'body', weight = 'medium', color, align, numberOfLines, lineHeight, opacity, headingLevel, testId }: AppTextProps) {
  return createElement(headingLevel ? `h${headingLevel}` : 'span', {
    'data-testid': testId,
    style: {
      display: numberOfLines ? '-webkit-box' : 'block',
      fontSize: fontSize[size], fontWeight: Number(fontWeight[weight]), lineHeight: `${lineHeight ?? lineHeights[size]}px`, letterSpacing: TRACKING[size],
      color: color && (opacity === undefined ? colors[color] : `color-mix(in oklab, ${colors[color]} ${opacity}%, transparent)`), textAlign: align,
      ...(numberOfLines ? { WebkitLineClamp: numberOfLines, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : {}),
    },
  }, text);
}
