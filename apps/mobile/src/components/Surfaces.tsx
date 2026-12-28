import { Children, Fragment, type ReactNode } from 'react';
import { Image, TouchableOpacity, View, type ImageSourcePropType } from 'react-native';
import type { AppImageProps, BadgeProps, CardProps, ChipProps, CountBadgeProps, ListGroupProps, ListItemProps, Tone } from '../core/types/components';
import { resolveImageSource } from '../assets/drevoAssets';
import { colors, radius as radii } from '../core/utils/designTokens';
import { seeThrough } from '../helpers/seeThrough';
import { useDirection } from '../hooks/useDirection';
import { openExternalUrl } from '../services/nativeBridge';
import { DREVO_SHADOWS } from '../theme/drevoTheme';
import { AppText } from './AppText';
import { Icon } from './Icon';

const TONE = {
  neutral: { backgroundColor: colors.white, borderColor: colors.border }, primary: { backgroundColor: colors.cobaltSoft, borderColor: colors.cobaltBorder },
  success: { backgroundColor: colors.emeraldSoft, borderColor: colors.emeraldBorder }, warning: { backgroundColor: colors.amberSoft, borderColor: colors.amberBorder },
  danger: { backgroundColor: colors.crimsonSoft, borderColor: colors.crimsonBorder },
  muted: { backgroundColor: colors.surfaceMuted, borderColor: colors.border }, settled: { backgroundColor: colors.emeraldSoftAlt, borderColor: colors.emeraldBorder },
} satisfies Record<Tone, object>;
const TEXT = { neutral: 'inkSecondary', primary: 'cobalt', success: 'emerald', warning: 'amberDark', danger: 'crimson', muted: 'inkSecondary', settled: 'emeraldBright', mutedStrong: 'inkSecondary' } as const;
const BADGE = { ...TONE, mutedStrong: { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong } };
const PADDING = { none: 0, small: 14, medium: 16, large: 20 };

/** No shadow either. */
const COMPACT = { flexGrow: 1, borderRadius: 14, padding: 10, elevation: 0, shadowOpacity: 0 };

export function Card({ children, padding = 'medium', tone = 'neutral', onPress, accessibilityLabel, look, testId }: CardProps) {
  const style = [TONE[tone], DREVO_SHADOWS.cardSubtle, { borderWidth: 1, borderRadius: radii.card, padding: PADDING[padding] }, look === 'compact' && COMPACT];
  return onPress
    ? <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityLabel={accessibilityLabel} activeOpacity={0.85} onPress={onPress} style={style}>{children}</TouchableOpacity>
    : <View testID={testId} style={style}>{children}</View>;
}
export function Badge({ text, tone = 'neutral', icon, size = 'medium' }: BadgeProps) {
  const { row } = useDirection();
  if (tone === 'glass') return <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderRadius: radii.badge, backgroundColor: seeThrough('white', 16), borderColor: seeThrough('white', 25) }}><AppText text={text} size="micro" weight="bold" color="white" direction="content" /></View>;
  if (tone === 'waiting') return <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderRadius: radii.full, backgroundColor: colors.amberSoft, borderColor: colors.amberBorder }}><AppText text={text} size="caption" weight="bold" color="amberIcon" direction="content" /></View>;
  const isSmall = size === 'small';
  return <View style={[BADGE[tone], row, { alignSelf: 'flex-start', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderRadius: radii.badge }]}>{icon ? <Icon name={icon} size="tiny" color={TEXT[tone]} /> : null}<AppText text={text} size={isSmall ? 'micro' : 'caption'} weight={isSmall ? 'extrabold' : 'bold'} color={TEXT[tone]} direction={isSmall ? 'content' : undefined} /></View>;
}
const CHIP = { small: { height: 36, paddingX: 12, radius: 12, text: 'body' }, medium: { height: 40, paddingX: 14, radius: 20, text: 'label' }, large: { height: 44, paddingX: 18, radius: 22, text: 'bodyLarge' } } as const;
/** The button is 44 high, with the smaller visible chip inside it. */
const SUGGESTION = { small: { paddingVertical: 5, borderRadius: radii.badge }, medium: { paddingVertical: 6, borderRadius: radii.medium } };
const CHIP_LOOK = { half: { flex: 1, minHeight: 48, borderRadius: 14 }, pill: { minHeight: 38, borderRadius: radii.full } };
export function Chip({ text, selected = false, icon, iconColor, onPress, disabled, size = 'small', look, testId }: ChipProps) {
  const { row } = useDirection();
  if (look === 'suggestion') return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityState={{ disabled }} activeOpacity={0.85} disabled={disabled} onPress={onPress} style={[{ minHeight: 44, justifyContent: 'center' }, disabled && { opacity: 0.55 }]}>
      <View style={[row, SUGGESTION[size === 'small' ? 'small' : 'medium'], { paddingHorizontal: 10, borderWidth: 1, alignItems: 'center', gap: 5, backgroundColor: colors.white, borderColor: colors.border }]}>
        {icon ? <Icon name={icon} size="tiny" color={iconColor ?? 'inkMuted'} /> : null}
        <AppText text={text} size={size === 'small' ? 'micro' : 'caption'} weight="semibold" color="inkSecondary" direction="content" />
      </View>
    </TouchableOpacity>
  );
  if (look === 'filter') return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityState={{ selected, disabled }} activeOpacity={0.8} disabled={disabled} onPress={onPress} hitSlop={{ top: 7, bottom: 7 }}
      style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.medium, borderWidth: 1, backgroundColor: selected ? colors.cobaltSoft : colors.surfaceMuted, borderColor: selected ? colors.cobalt : 'transparent' }}>
      <AppText text={text} weight="bold" color={selected ? 'cobalt' : 'inkMuted'} direction="content" />
    </TouchableOpacity>
  );
  if (look) return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityState={{ selected, disabled }} activeOpacity={0.82} disabled={disabled} onPress={onPress} hitSlop={look === 'pill' ? 3 : undefined}
      style={[CHIP_LOOK[look], { paddingHorizontal: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.cobaltSoft : colors.white, borderColor: selected ? colors.cobalt : colors.border }, disabled && { opacity: 0.55 }]}>
      <AppText text={text} weight="bold" color={selected ? 'cobalt' : 'ink'} direction="content" />
    </TouchableOpacity>
  );
  const s = CHIP[size], reach = (44 - s.height) / 2;
  return (
    <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityState={{ selected, disabled }} activeOpacity={0.82} disabled={disabled} onPress={onPress} hitSlop={{ top: reach, bottom: reach }}
      style={[row, { minHeight: s.height, paddingHorizontal: s.paddingX, borderRadius: s.radius, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: selected ? colors.selected : colors.white, borderColor: selected ? colors.cobalt : colors.borderStrong }, disabled && { opacity: 0.55 }]}>
      {icon ? <Icon name={icon} size="small" color={selected ? 'cobalt' : 'inkMuted'} /> : null}
      <AppText text={text} size={s.text} weight="bold" color={selected ? 'cobalt' : 'ink'} />
    </TouchableOpacity>
  );
}
export const Divider = () => <View style={{ height: 1, backgroundColor: colors.border }} />;
export const ListGroup = ({ children }: ListGroupProps) => (
  <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radii.card, overflow: 'hidden' }}>
    {Children.toArray(children).map((row, i) => <Fragment key={i}>{i > 0 ? <Divider /> : null}{row}</Fragment>)}
  </View>
);
export const CountBadge = ({ count }: CountBadgeProps) => (count > 0 ? <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: colors.cobalt, alignItems: 'center', justifyContent: 'center' }}><AppText text={count} size="caption" weight="bold" color="white" direction="content" mono /></View> : null);

const ROW = {
  small: { height: 48, gap: 12, title: { size: 'label' }, subtitle: { size: 'body' } }, medium: { height: 52, gap: 14, title: { size: 'bodyXLarge' }, subtitle: { size: 'label' } }, large: { height: 60, gap: 14, title: { size: 'bodyXLarge' }, subtitle: { size: 'label' } },
} as const;
/** One row of a list: a setting, a link or a choice. */
export function ListItem({ title, subtitle, icon, end, onPress, url, size = 'small', tone = 'neutral', numberOfLines, isExpanded, testId }: ListItemProps) {
  const { row } = useDirection();
  const s = ROW[size], isDanger = tone === 'danger', color = isDanger ? 'crimson' : 'cobalt', press = url ? () => void openExternalUrl(url) : onPress;
  const inside: ReactNode = (
    <>
      {icon ? (size === 'large' ? <View style={{ width: 40, height: 40, borderRadius: radii.medium, backgroundColor: isDanger ? colors.crimsonSoft : colors.cobaltSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size="large" color={color} /></View> : <Icon name={icon} size="large" color={color} />) : null}
      <View style={{ flex: 1 }}>
        <AppText text={title} {...s.title} weight="bold" color={isDanger ? 'crimson' : 'ink'} numberOfLines={numberOfLines} />
        {subtitle ? <View style={size === 'small' ? null : { marginTop: 1 }}><AppText text={subtitle} {...s.subtitle} color="inkMuted" numberOfLines={numberOfLines} /></View> : null}
      </View>
      {end !== undefined ? end : (press ? <Icon name="chevronForward" color="inkMuted" /> : null)}
    </>
  );
  const style = [row, { minHeight: s.height, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' as const, gap: s.gap }];
  return press ? <TouchableOpacity testID={testId} accessibilityRole={url ? 'link' : 'button'} accessibilityState={isExpanded === undefined ? undefined : { expanded: isExpanded }} activeOpacity={0.8} onPress={press} style={style}>{inside}</TouchableOpacity> : <View testID={testId} style={style}>{inside}</View>;
}
export function AppImage({ source, label, width, height, radius, fit = 'cover' }: AppImageProps) {
  return <Image source={resolveImageSource(source as string | ImageSourcePropType)} accessible={Boolean(label)} accessibilityLabel={label || undefined} resizeMode={fit} style={{ width, height, borderRadius: radius ? radii[radius] : undefined }} />;
}
