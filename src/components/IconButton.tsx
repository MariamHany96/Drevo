import type { IconButtonProps } from '@core/types/components';
import { radius as radii } from '@core/utils/designTokens';
import { Icon } from './Icon';

const VARIANT = {
  canvas: 'bg-canvas hover:bg-canvas-hover text-ink border border-border transition-colors',
  blue: 'bg-transparent text-cobalt hover:text-cobalt-deep transition-colors',
  primary: 'bg-cobalt hover:bg-cobalt-deep text-white shadow-sm transition-all disabled:opacity-100 disabled:bg-border disabled:text-ink-muted disabled:cursor-not-allowed',
  muted: 'bg-surface-muted hover:bg-border text-ink-muted hover:text-ink',
  outline: 'bg-white hover:bg-canvas text-ink border border-border',
  bordered: 'bg-white hover:bg-surface-muted text-ink border border-border',
  glass: 'bg-white/12 hover:bg-white/22 text-white border border-white/40',
  onColor: 'bg-transparent hover:bg-white/15 text-white/80 hover:text-white',
  plain: 'bg-transparent text-ink-muted hover:text-ink',
};
/** A button without words. The area that can be pressed is always at least 44 by 44, whatever the visible size. */
export function IconButton({ icon, accessibilityLabel, onPress, size = 44, iconSize = 'large', variant = 'muted', radius = 'button', iconColor, iconSpins, iconTurns, tooltip, submits, disabled, testId }: IconButtonProps) {
  const reach = (44 - size) / 2;
  return (
    <button type={submits ? 'submit' : 'button'} data-testid={testId} aria-label={accessibilityLabel} title={tooltip ? accessibilityLabel : undefined} disabled={disabled} onClick={onPress} style={{ width: size, height: size, borderRadius: radii[radius] }}
      className={`relative inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 dm-press ${VARIANT[variant]}`}>
      {reach > 0 && <span aria-hidden="true" className="absolute" style={{ inset: -reach }} />}
      {iconSpins ? <span className="inline-flex animate-spin"><Icon name={icon} size={iconSize} color={iconColor} /></span> : <Icon name={icon} size={iconSize} color={iconColor} turns={iconTurns} />}
    </button>
  );
}
