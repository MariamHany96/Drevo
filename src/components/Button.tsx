import type { ButtonProps, ButtonSize, ButtonVariant } from '@core/types/components';
import { fontSize, fontWeight, radius as radii, type FontSizeName } from '@core/utils/designTokens';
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
  glassSoft: 'bg-white/14 hover:bg-white/24 text-white border border-white/35',
  accent: 'bg-amber text-ink',
  dangerOutline: 'bg-white hover:bg-rose-50 text-crimson border border-crimson/25',
  dangerQuiet: 'bg-white hover:bg-canvas text-ink border border-crimson-border',
  clear: 'bg-white hover:bg-crimson-soft text-ink-muted hover:text-crimson border border-border hover:border-crimson-border transition-colors',
  soft: 'bg-cobalt-soft hover:bg-cobalt-border text-cobalt [&>svg]:shrink',
};
const SIZE: Record<ButtonSize, { height: number; paddingX: number; paddingY: number; gap: number; text: FontSizeName; icon: number }> = {
  xsmall: { height: 38, paddingX: 14, paddingY: 6, gap: 6, text: 'body', icon: 14 },
  small: { height: 42, paddingX: 16, paddingY: 8, gap: 6, text: 'body', icon: 14 },
  medium: { height: 48, paddingX: 20, paddingY: 10, gap: 8, text: 'bodyLarge', icon: 16 },
  large: { height: 52, paddingX: 20, paddingY: 12, gap: 8, text: 'bodyXLarge', icon: 16 },
};

const FILLED_OFF = 'disabled:bg-border disabled:border-border disabled:text-ink-muted';
const RAISED: Partial<Record<ButtonVariant, string>> = {
  primary: `border border-cobalt shadow-[0_8px_20px_-6px_rgba(0,68,252,0.4)] disabled:shadow-none ${FILLED_OFF}`,
  dark: `border border-ink shadow-xs ${FILLED_OFF}`,
  success: `border border-emerald-bright shadow-xs ${FILLED_OFF}`,
  outline: 'shadow-2xs disabled:opacity-50',
  danger: 'border border-crimson shadow-xs disabled:opacity-50',
  secondary: 'disabled:opacity-50',
};
const RAISED_SIZE: Record<ButtonSize, string> = {
  xsmall: 'min-h-[38px] px-3.5 py-2 text-xs rounded-medium gap-1.5', small: 'min-h-[42px] px-4 py-2 text-xs rounded-button gap-1.5',
  medium: 'min-h-[48px] px-5 py-2.5 text-sm rounded-button gap-2', large: 'min-h-[52px] px-6 py-3 text-[15px] sm:text-[16px] rounded-button gap-2',
};

export function Button({ text, onPress, size = 'medium', variant = 'primary', startIcon, endIcon, iconSize, iconColor, loading = false, disabled = false, fullWidth = false, accessibilityLabel, height, radius = 'button', textSize, textWeight, iconSpins, paddingX, glow = false, disabledOpacity = 50, look, submits, testId }: ButtonProps) {
  const s = SIZE[size], icon = iconSize ?? s.icon, words = textSize ?? s.text;
  const glass = variant === 'glass', tall = glass || variant === 'glassSoft' || variant === 'quiet', px = fontSize[words];
  const type = submits ? 'submit' : 'button';
  if (look === 'raised') return (
    <button type={type} data-testid={testId} disabled={disabled || loading} aria-busy={loading || undefined} aria-label={accessibilityLabel} onClick={onPress}
      className={`inline-flex items-center justify-center font-bold text-center leading-snug break-words max-w-full box-border transition-all duration-150 dm-press cursor-pointer disabled:cursor-not-allowed [&>svg]:shrink ${VARIANT[variant]} ${RAISED[variant] ?? ''} ${RAISED_SIZE[size]} ${fullWidth ? 'w-full' : ''}`}>
      {loading ? <Loader /> : startIcon ? <Icon name={startIcon} size={icon} color={iconColor} /> : null}
      <span className="min-w-0 break-words">{text}</span>
      {endIcon && !loading ? <Icon name={endIcon} size={icon} color={iconColor} /> : null}
    </button>
  );
  return (
    <button type={type} data-testid={testId} disabled={disabled || loading} aria-busy={loading || undefined} aria-label={accessibilityLabel} onClick={onPress}
      className={`inline-flex items-center justify-center text-center break-words max-w-full cursor-pointer dm-press ${VARIANT[variant]} ${fullWidth ? 'w-full' : variant === 'soft' ? '' : 'shrink-0'} ${glow ? 'shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)]' : ''}`}
      style={{ minHeight: height ?? s.height, padding: `${variant === 'soft' ? 4 : s.paddingY}px ${paddingX ?? s.paddingX}px`, gap: glass ? 6 : s.gap, borderRadius: radii[radius], fontSize: px, lineHeight: tall ? '22px' : px <= 12 ? 4 / 3 : 1.375, fontWeight: textWeight ? Number(fontWeight[textWeight]) : variant === 'accent' ? 800 : 700, opacity: disabled || loading ? disabledOpacity / 100 : undefined }}>
      {loading ? <Loader /> : startIcon ? (iconSpins ? <span className="inline-flex animate-spin"><Icon name={startIcon} size={icon} color={iconColor} /></span> : <Icon name={startIcon} size={icon} color={iconColor} />) : null}
      <span>{text}</span>
      {endIcon && !loading ? <Icon name={endIcon} size={icon} color={iconColor} /> : null}
    </button>
  );
}
