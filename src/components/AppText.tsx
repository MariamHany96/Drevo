import { createElement } from 'react';
import type { AppTextProps } from '@core/types/components';
import { lineHeights } from './lineHeights';
import { colors, fontSize, fontWeight, type FontSizeName } from '@core/utils/designTokens';

/** The big sizes sit a little tighter. */
const TRACKING: Partial<Record<FontSizeName, string>> = { heading: '-0.02em', display: '-0.025em' };

/** All words on the screen. The typeface follows the language by itself. */
export function AppText({ text, size = 'body', weight = 'medium', color, align, numberOfLines, lineHeight, opacity, tracking, direction, mono, headingLevel, testId }: AppTextProps) {
  return createElement(headingLevel ? `h${headingLevel}` : 'span', {
    'data-testid': testId,
    dir: direction && { language: undefined, content: 'auto', ltr: 'ltr' }[direction],
    className: mono ? 'font-mono tabular-nums' : undefined,
    style: {
      display: numberOfLines && numberOfLines > 1 ? '-webkit-box' : 'block',
      fontSize: fontSize[size], fontWeight: Number(fontWeight[weight]), lineHeight: `${lineHeight ?? lineHeights[size]}px`, letterSpacing: tracking ? { normal: undefined, wide: '0.05em', widest: '0.1em' }[tracking] : TRACKING[size],
      color: color && (opacity === undefined ? colors[color] : `color-mix(in oklab, ${colors[color]} ${opacity}%, transparent)`), textAlign: align,
      ...(numberOfLines === 1 ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : numberOfLines ? { WebkitLineClamp: numberOfLines, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : {}),
    },
  }, text);
}
