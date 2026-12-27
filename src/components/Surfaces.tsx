import type { AppImageProps, BadgeProps, CardProps, ChipProps, ListItemProps, Tone } from '@core/types/components';
import { radius as radii } from '@core/utils/designTokens';
import { AppText } from './AppText';
import { Icon } from './Icon';

const TONE: Record<Tone, string> = {
  neutral: 'bg-white border-border', primary: 'bg-cobalt-soft border-cobalt-border', success: 'bg-emerald-soft-alt border-emerald-border',
  warning: 'bg-amber-soft border-amber-border', danger: 'bg-crimson-soft border-crimson-border',
};
const TEXT = { neutral: 'inkSecondary', primary: 'cobalt', success: 'emerald', warning: 'amberDark', danger: 'crimson' } as const;
const PADDING = { none: '', small: 'p-3.5', medium: 'p-4 sm:p-5', large: 'p-5 sm:p-6' };

export function Card({ children, padding = 'medium', tone = 'neutral', onPress, accessibilityLabel, testId }: CardProps) {
  const look = `block w-full text-start rounded-[20px] border yd-card-subtle ${TONE[tone]} ${PADDING[padding]}`;
  return onPress
    ? <button type="button" data-testid={testId} aria-label={accessibilityLabel} onClick={onPress} className={`${look} hover:border-cobalt/50 hover:shadow-md cursor-pointer dm-press`}>{children}</button>
    : <div data-testid={testId} className={look}>{children}</div>;
}
export function Badge({ text, tone = 'neutral', icon }: BadgeProps) {
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-badge border ${TONE[tone]}`}>{icon && <Icon name={icon} size="tiny" color={TEXT[tone]} />}<AppText text={text} size="caption" weight="bold" color={TEXT[tone]} /></span>;
}
export function Chip({ text, selected = false, icon, onPress, disabled, testId }: ChipProps) {
  return (
    <button type="button" data-testid={testId} aria-pressed={selected} disabled={disabled} onClick={onPress} className={`relative inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-medium border cursor-pointer disabled:opacity-50 dm-press ${selected ? 'bg-cobalt-soft border-cobalt' : 'bg-white border-border hover:border-border-strong'}`}>
      <span aria-hidden="true" className="absolute inset-x-0 -inset-y-1" />
      {icon && <Icon name={icon} size="small" color={selected ? 'cobalt' : 'inkMuted'} />}
      <AppText text={text} weight="bold" color={selected ? 'cobalt' : 'ink'} />
    </button>
  );
}
export const Divider = () => <hr className="border-0 border-t border-border m-0" />;
export function ListItem({ title, subtitle, icon, end, onPress, testId }: ListItemProps) {
  const inside = (
    <>
      {icon && <Icon name={icon} size="large" color="cobalt" />}
      <span className="flex-1 min-w-0"><AppText text={title} size="label" weight="bold" color="ink" />{subtitle && <AppText text={subtitle} color="inkMuted" />}</span>
      {end ?? (onPress && <Icon name="chevronForward" color="inkMuted" />)}
    </>
  );
  const look = 'w-full min-h-[48px] px-4 py-3 flex items-center gap-3 text-start';
  return onPress ? <button type="button" data-testid={testId} onClick={onPress} className={`${look} hover:bg-canvas cursor-pointer`}>{inside}</button> : <div data-testid={testId} className={look}>{inside}</div>;
}
export function AppImage({ source, label, width, height, radius, fit = 'cover' }: AppImageProps) {
  return <img src={source as string} alt={label} loading="lazy" referrerPolicy="no-referrer" style={{ width, height, objectFit: fit, borderRadius: radius && radii[radius] }} />;
}
