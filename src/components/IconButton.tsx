import type { IconButtonProps } from '@core/types/components';
import { radius as radii } from '@core/utils/designTokens';
import { Icon } from './Icon';

const VARIANT = {
  muted: 'bg-surface-muted hover:bg-border text-ink-muted hover:text-ink',
  outline: 'bg-white hover:bg-canvas text-ink border border-border',
  bordered: 'bg-white hover:bg-surface-muted text-ink border border-border',
  glass: 'bg-white/12 hover:bg-white/22 text-white border border-white/40',
  plain: 'bg-transparent text-ink-muted hover:text-ink',
};
/** A button without words. The area that can be pressed is always at least 44 by 44, whatever the visible size. */
export function IconButton({ icon, accessibilityLabel, onPress, size = 44, iconSize = 'large', variant = 'muted', radius = 'button', iconColor, disabled, testId }: IconButtonProps) {
  const reach = (44 - size) / 2;
  return (
    <button type="button" data-testid={testId} aria-label={accessibilityLabel} disabled={disabled} onClick={onPress} style={{ width: size, height: size, borderRadius: radii[radius] }}
      className={`relative inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 dm-press ${VARIANT[variant]}`}>
      {reach > 0 && <span aria-hidden="true" className="absolute" style={{ inset: -reach }} />}
      <Icon name={icon} size={iconSize} color={iconColor} />
    </button>
  );
}
