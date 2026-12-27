import type { ReactNode } from 'react';
import { Image, TouchableOpacity, View, type ImageSourcePropType } from 'react-native';
import type { AppImageProps, BadgeProps, CardProps, ChipProps, ListItemProps, Tone } from '../core/types/components';
import { resolveImageSource } from '../assets/drevoAssets';
import { colors, radius as radii } from '../core/utils/designTokens';
import { useDirection } from '../hooks/useDirection';
import { DREVO_SHADOWS } from '../theme/drevoTheme';
import { AppText } from './AppText';
import { Icon } from './Icon';

const TONE = {
  neutral: { backgroundColor: colors.white, borderColor: colors.border }, primary: { backgroundColor: colors.cobaltSoft, borderColor: colors.cobaltBorder },
  success: { backgroundColor: colors.emeraldSoft, borderColor: colors.emeraldBorder }, warning: { backgroundColor: colors.amberSoft, borderColor: colors.amberBorder },
  danger: { backgroundColor: colors.crimsonSoft, borderColor: colors.crimsonBorder },
} satisfies Record<Tone, object>;
const TEXT = { neutral: 'inkSecondary', primary: 'cobalt', success: 'emerald', warning: 'amberDark', danger: 'crimson' } as const;
const PADDING = { none: 0, small: 14, medium: 16, large: 20 };

export function Card({ children, padding = 'medium', tone = 'neutral', onPress, accessibilityLabel, testId }: CardProps) {
  const style = [TONE[tone], DREVO_SHADOWS.cardSubtle, { borderWidth: 1, borderRadius: radii.card, padding: PADDING[padding] }];
  return onPress
    ? <TouchableOpacity testID={testId} accessibilityRole="button" accessibilityLabel={accessibilityLabel} activeOpacity={0.85} onPress={onPress} style={style}>{children}</TouchableOpacity>
    : <View testID={testId} style={style}>{children}</View>;
}
export function Badge({ text, tone = 'neutral', icon }: BadgeProps) {
  const { row } = useDirection();
  return <View style={[TONE[tone], row, { alignSelf: 'flex-start', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderRadius: radii.badge }]}>{icon ? <Icon name={icon} size="tiny" color={TEXT[tone]} /> : null}<AppText text={text} size="caption" weight="bold" color={TEXT[tone]} /></View>;
}
const CHIP = { small: { height: 36, paddingX: 12, radius: 12, text: 'body' }, medium: { height: 40, paddingX: 14, radius: 20, text: 'label' }, large: { height: 44, paddingX: 18, radius: 22, text: 'bodyLarge' } } as const;
export function Chip({ text, selected = false, icon, onPress, disabled, size = 'small', testId }: ChipProps) {
  const { row } = useDirection();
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
export function ListItem({ title, subtitle, icon, end, onPress, testId }: ListItemProps) {
  const { row } = useDirection();
  const inside: ReactNode = (
    <>
      {icon ? <Icon name={icon} size="large" color="cobalt" /> : null}
      <View style={{ flex: 1 }}><AppText text={title} size="label" weight="bold" color="ink" />{subtitle ? <AppText text={subtitle} color="inkMuted" /> : null}</View>
      {end ?? (onPress ? <Icon name="chevronForward" color="inkMuted" /> : null)}
    </>
  );
  const style = [row, { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' as const, gap: 12 }];
  return onPress ? <TouchableOpacity testID={testId} accessibilityRole="button" activeOpacity={0.8} onPress={onPress} style={style}>{inside}</TouchableOpacity> : <View testID={testId} style={style}>{inside}</View>;
}
export function AppImage({ source, label, width, height, radius, fit = 'cover' }: AppImageProps) {
  return <Image source={resolveImageSource(source as string | ImageSourcePropType)} accessible={Boolean(label)} accessibilityLabel={label || undefined} resizeMode={fit} style={{ width, height, borderRadius: radius ? radii[radius] : undefined }} />;
}
