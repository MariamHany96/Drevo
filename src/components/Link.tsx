import type { LinkProps } from '@core/types/components';
import { fontSize, fontWeight } from '@core/utils/designTokens';
import { Icon } from './Icon';
import { lineHeights } from './lineHeights';

const COLOR = { cobalt: 'text-cobalt hover:text-cobalt-deep', inkMuted: 'text-ink-muted hover:text-ink' };
/** Words that can be pressed. */
export function Link({ text, onPress, size = 'body', weight = 'bold', color = 'cobalt', startIcon, iconSize = 'small', underline = false, paddingX = 0, paddingY = 0, lineHeight, testId }: LinkProps) {
  return (
    <button type="button" data-testid={testId} onClick={onPress} className={`bg-transparent cursor-pointer transition-colors ${COLOR[color]} ${underline ? 'underline' : ''} ${startIcon ? 'inline-flex items-center gap-1' : ''}`}
      style={{ fontSize: fontSize[size], fontWeight: Number(fontWeight[weight]), padding: `${paddingY}px ${paddingX}px`, lineHeight: `${lineHeight ?? lineHeights[size]}px` }}>
      {startIcon && <Icon name={startIcon} size={iconSize} />}
      {text}
    </button>
  );
}
