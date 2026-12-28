import type { AppImageProps, BadgeProps, CardProps, ChipProps, CountBadgeProps, ListGroupProps, ListItemProps, Tone } from '@core/types/components';
import { radius as radii } from '@core/utils/designTokens';
import { AppText } from './AppText';
import { Icon } from './Icon';

const TONE: Record<Tone, string> = {
  neutral: 'bg-white border-border', primary: 'bg-cobalt-soft border-cobalt-border', success: 'bg-emerald-soft-alt border-emerald-border',
  warning: 'bg-amber-soft border-amber-border', danger: 'bg-crimson-soft border-crimson-border',
  muted: 'bg-surface-muted border-border', settled: 'bg-emerald-soft-alt border-emerald-border-light',
};
const TEXT = { neutral: 'inkSecondary', primary: 'cobalt', success: 'emerald', warning: 'amberDark', danger: 'crimson', muted: 'inkSecondary', settled: 'emeraldBright', mutedStrong: 'inkSecondary' } as const;
const BADGE = { ...TONE, settled: 'bg-emerald-soft-alt border-emerald-border', mutedStrong: 'bg-surface-muted border-border-strong' };
const PADDING = { none: '', small: 'p-3.5', medium: 'p-4 sm:p-5', large: 'p-5 sm:p-6' };

export function Card({ children, padding = 'medium', tone = 'neutral', onPress, accessibilityLabel, testId }: CardProps) {
  const look = `block w-full text-start rounded-[20px] border yd-card-subtle ${TONE[tone]} ${PADDING[padding]}`;
  return onPress
    ? <button type="button" data-testid={testId} aria-label={accessibilityLabel} onClick={onPress} className={`${look} hover:border-cobalt/50 hover:shadow-md cursor-pointer dm-press`}>{children}</button>
    : <div data-testid={testId} className={look}>{children}</div>;
}
export function Badge({ text, tone = 'neutral', icon, size = 'medium' }: BadgeProps) {
  if (tone === 'glass') return <span className="inline-block px-2 py-0.5 rounded-badge bg-white/15 border border-white/25"><AppText text={text} size="micro" weight="bold" color="white" lineHeight={22} /></span>;
  if (tone === 'waiting') return <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-soft border border-amber-border"><AppText text={text} size="caption" weight="bold" color="amberDeep" lineHeight={14.66} mono /></span>;
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-badge border ${BADGE[tone]}`}>{icon && <Icon name={icon} size="tiny" color={TEXT[tone]} />}<AppText text={text} size={size === 'small' ? 'micro' : 'caption'} weight="bold" color={TEXT[tone]} lineHeight={size === 'small' ? 22 : undefined} /></span>;
}
const CHIP = {
  small: { box: 'min-h-[36px] px-3 rounded-medium', reach: 4, text: 'body' }, medium: { box: 'h-10 px-3.5 rounded-[20px]', reach: 2, text: 'label' }, large: { box: 'h-11 px-4 rounded-capsule', reach: 0, text: 'bodyLarge' },
} as const;
/** The button is 44 high with the visible chip inside it, so the row around it needs room above and below. */
const SUGGESTION = {
  small: { reach: 'py-1.5', box: 'rounded-badge', text: 'micro', weight: 'regular' }, medium: { reach: 'pt-1 pb-2 dm-press', box: 'rounded-medium shadow-2xs group-hover:border-cobalt', text: 'caption', weight: 'medium' },
} as const;
const CHIP_LOOK = { half: { box: 'min-h-[48px] px-3 py-2 rounded-[14px] yd-press', hover: 'hover:bg-canvas' }, pill: { box: 'min-h-[38px] px-3 rounded-full', hover: 'hover:border-cobalt/50' } };
export function Chip({ text, selected = false, icon, iconColor, onPress, disabled, size = 'small', look, testId }: ChipProps) {
  if (look === 'suggestion') {
    const kind = SUGGESTION[size === 'small' ? 'small' : 'medium'];
    return (
      <button type="button" data-testid={testId} disabled={disabled} onClick={onPress} className={`group shrink-0 cursor-pointer disabled:opacity-50 ${kind.reach}`}>
        <span className={`flex items-center gap-1 px-2.5 py-1 whitespace-nowrap border bg-white border-border text-ink-secondary group-hover:text-cobalt group-hover:bg-cobalt-soft transition-all ${kind.box}`}>
          {icon && <Icon name={icon} size="tiny" color={iconColor} />}
          <AppText text={text} size={kind.text} weight={kind.weight} lineHeight={22} />
        </span>
      </button>
    );
  }
  if (look === 'filter') return (
    <button type="button" data-testid={testId} aria-pressed={selected} disabled={disabled} onClick={onPress} className="group shrink-0 py-[7px] cursor-pointer disabled:opacity-50">
      <span className={`block px-3 py-1.5 rounded-medium border whitespace-nowrap transition-all ${selected ? 'bg-cobalt-soft border-cobalt text-cobalt' : 'bg-surface-muted border-transparent text-ink-muted group-hover:bg-border group-hover:text-ink'}`}><AppText text={text} weight="bold" /></span>
    </button>
  );
  if (look) return (
    <button type="button" data-testid={testId} aria-pressed={selected} disabled={disabled} onClick={onPress} className={`border transition-colors cursor-pointer disabled:opacity-50 ${CHIP_LOOK[look].box} ${selected ? 'bg-cobalt-soft border-cobalt' : `bg-white border-border ${CHIP_LOOK[look].hover}`}`}>
      <AppText text={text} weight="bold" color={selected ? 'cobalt' : 'ink'} align="center" />
    </button>
  );
  const s = CHIP[size];
  return (
    <button type="button" data-testid={testId} aria-pressed={selected} disabled={disabled} onClick={onPress} className={`relative inline-flex items-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-50 dm-press ${s.box} ${selected ? 'bg-selected border-cobalt' : 'bg-white border-border-strong hover:border-cobalt/50'}`}>
      {s.reach > 0 && <span aria-hidden="true" className="absolute inset-x-0" style={{ top: -s.reach, bottom: -s.reach }} />}
      {icon && <Icon name={icon} size="small" color={selected ? 'cobalt' : 'inkMuted'} />}
      <AppText text={text} size={s.text} weight="bold" color={selected ? 'cobalt' : 'ink'} lineHeight={22} />
    </button>
  );
}
export const Divider = () => <hr className="border-0 border-t border-border m-0" />;
export const ListGroup = ({ children }: ListGroupProps) => <div className="bg-white border border-border rounded-card divide-y divide-border overflow-hidden">{children}</div>;
export const CountBadge = ({ count }: CountBadgeProps) => (count > 0 ? <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-cobalt flex items-center justify-center"><AppText text={count} size="caption" weight="bold" color="white" mono /></span> : null);

const ROW = {
  small: { box: 'min-h-[48px] gap-3', hover: { neutral: 'hover:bg-canvas', danger: 'hover:bg-canvas' }, title: { size: 'label' }, subtitle: { size: 'body' } },
  medium: { box: 'min-h-[52px] gap-3.5', hover: { neutral: 'hover:bg-surface-hover', danger: 'hover:bg-surface-hover' }, title: { size: 'bodyXLarge' }, subtitle: { size: 'label', lineHeight: 22 } },
  large: { box: 'min-h-[60px] gap-3.5 transition-colors', hover: { neutral: 'hover:bg-surface-hover', danger: 'hover:bg-crimson-hover' }, title: { size: 'bodyXLarge' }, subtitle: { size: 'label', lineHeight: 22 } },
} as const;
/** One row of a list: a setting, a link or a choice. */
export function ListItem({ title, subtitle, icon, end, onPress, url, size = 'small', tone = 'neutral', numberOfLines, isExpanded, testId }: ListItemProps) {
  const s = ROW[size], color = tone === 'danger' ? 'crimson' : 'cobalt';
  const inside = (
    <>
      {icon && (size === 'large' ? <span className={`w-10 h-10 rounded-medium flex items-center justify-center shrink-0 ${tone === 'danger' ? 'bg-crimson-soft' : 'bg-cobalt-soft'}`}><Icon name={icon} size="large" color={color} /></span> : <Icon name={icon} size="large" color={color} />)}
      <span className="flex-1 min-w-0"><AppText text={title} {...s.title} weight="bold" color={tone === 'danger' ? 'crimson' : 'ink'} numberOfLines={numberOfLines} />{subtitle && <AppText text={subtitle} {...s.subtitle} color="inkMuted" numberOfLines={numberOfLines} />}</span>
      {end !== undefined ? end : (onPress && <Icon name="chevronForward" color="inkMuted" />)}
    </>
  );
  const look = `w-full px-4 py-3 flex items-center text-start ${s.box}`, pressable = `${look} ${s.hover[tone]} cursor-pointer`;
  if (url) return <a href={url} target="_blank" rel="noopener noreferrer" data-testid={testId} className={pressable}>{inside}</a>;
  return onPress ? <button type="button" data-testid={testId} aria-expanded={isExpanded} onClick={onPress} className={pressable}>{inside}</button> : <div data-testid={testId} className={look}>{inside}</div>;
}
export function AppImage({ source, label, width, height, radius, fit = 'cover' }: AppImageProps) {
  return <img src={source as string} alt={label} loading="lazy" referrerPolicy="no-referrer" style={{ width, height, objectFit: fit, borderRadius: radius && radii[radius] }} />;
}
