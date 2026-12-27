import type { LinkProps } from '@core/types/components';
import { fontSize, fontWeight } from '@core/utils/designTokens';
import { Icon } from './Icon';
import { lineHeights } from './lineHeights';

const COLOR = { cobalt: 'text-cobalt hover:text-cobalt-deep', inkMuted: 'text-ink-muted hover:text-ink', white: 'text-white/90 hover:text-white' };
/** Words that can be pressed. */
export function Link({ text, onPress, url, size = 'body', weight = 'bold', color = 'cobalt', startIcon, iconSize = 'small', underline = false, paddingX = 0, paddingY = 0, lineHeight, testId }: LinkProps) {
  const look = {
    'data-testid': testId, className: `bg-transparent cursor-pointer transition-colors ${COLOR[color]} ${underline ? 'underline' : ''} ${startIcon ? 'inline-flex items-center gap-1' : 'inline-block'}`,
    style: { fontSize: fontSize[size], fontWeight: Number(fontWeight[weight]), padding: `${paddingY}px ${paddingX}px`, lineHeight: `${lineHeight ?? lineHeights[size]}px` },
  };
  const inside = <>{startIcon && <Icon name={startIcon} size={iconSize} />}{text}</>;
  return url ? <a {...look} href={url} target="_blank" rel="noopener noreferrer">{inside}</a> : <button {...look} type="button" onClick={onPress}>{inside}</button>;
}
