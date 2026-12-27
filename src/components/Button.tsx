import type { ButtonProps, ButtonSize, ButtonVariant } from '@core/types/components';
import { fontSize, radius as radii, type FontSizeName } from '@core/utils/designTokens';
import { Icon } from './Icon';
import { Loader } from './Loader';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-cobalt hover:bg-cobalt-deep text-white',
  secondary: 'bg-surface-muted hover:bg-border text-ink border border-border',
  muted: 'bg-surface-muted hover:bg-border text-ink border border-border',
  quiet: 'bg-canvas hover:bg-cobalt-soft text-ink border border-border',
  outline: 'bg-white hover:bg-canvas text-ink border border-border hover:border-border-strong',
  text: 'bg-transparent hover:bg-cobalt-soft/40 text-cobalt',
  danger: 'bg-crimson hover:bg-crimson-deep text-white',
  success: 'bg-emerald-bright hover:bg-emerald text-white',
  dark: 'bg-ink hover:bg-navy text-white',
  glass: 'bg-white/12 hover:bg-white/22 text-white border border-white/50',
  accent: 'bg-amber text-ink',
  dangerOutline: 'bg-white hover:bg-rose-50 text-crimson border border-crimson/25',
};
const SIZE: Record<ButtonSize, { height: number; paddingX: number; paddingY: number; gap: number; text: FontSizeName; icon: number }> = {
  xsmall: { height: 38, paddingX: 14, paddingY: 6, gap: 6, text: 'body', icon: 14 },
  small: { height: 42, paddingX: 16, paddingY: 8, gap: 6, text: 'body', icon: 14 },
  medium: { height: 48, paddingX: 20, paddingY: 10, gap: 8, text: 'bodyLarge', icon: 16 },
  large: { height: 52, paddingX: 20, paddingY: 12, gap: 8, text: 'bodyXLarge', icon: 16 },
};

export function Button({ text, onPress, size = 'medium', variant = 'primary', startIcon, endIcon, iconSize, iconColor, loading = false, disabled = false, fullWidth = false, accessibilityLabel, height, radius = 'button', textSize, paddingX, glow = false, disabledOpacity = 50, testId }: ButtonProps) {
  const s = SIZE[size], icon = iconSize ?? s.icon, words = textSize ?? s.text;
  const glass = variant === 'glass', tall = glass || variant === 'quiet', px = fontSize[words];
  return (
    <button type="button" data-testid={testId} disabled={disabled || loading} aria-busy={loading || undefined} aria-label={accessibilityLabel} onClick={onPress}
      className={`inline-flex items-center justify-center text-center break-words max-w-full cursor-pointer dm-press ${VARIANT[variant]} ${fullWidth ? 'w-full' : 'shrink-0'} ${glow ? 'shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)]' : ''}`}
      style={{ minHeight: height ?? s.height, padding: `${s.paddingY}px ${paddingX ?? s.paddingX}px`, gap: glass ? 6 : s.gap, borderRadius: radii[radius], fontSize: px, lineHeight: tall ? '22px' : px <= 12 ? 4 / 3 : 1.375, fontWeight: variant === 'accent' ? 800 : 700, opacity: disabled || loading ? disabledOpacity / 100 : undefined }}>
      {loading ? <Loader /> : startIcon ? <Icon name={startIcon} size={icon} color={iconColor} /> : null}
      <span>{text}</span>
      {endIcon && !loading ? <Icon name={endIcon} size={icon} color={iconColor} /> : null}
    </button>
  );
}
