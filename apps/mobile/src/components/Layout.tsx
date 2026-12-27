import { TouchableOpacity, View } from 'react-native';
import type { HeaderProps, ScreenContainerProps, TabsProps, TermsAndConditionsProps, TitleProps } from '../core/types/components';
import { colors, radius } from '../core/utils/designTokens';
import { translate } from '../helpers/translate';
import { useDirection } from '../hooks/useDirection';
import { openExternalUrl } from '../services/nativeBridge';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Link } from './Link';

/** The frame of a whole screen. `entrance` and `fitWindow` are for the web only: here a screen always fills the phone. */
export const ScreenContainer = ({ children, background = 'canvas', testId }: ScreenContainerProps) => <View testID={testId} style={{ flex: 1, backgroundColor: colors[background] }}>{children}</View>;
export const Title = ({ title, subTitle }: TitleProps) => (
  <View style={{ gap: 4 }}><AppText text={title} size="titleMedium" weight="extrabold" color="ink" headingLevel={2} />{subTitle ? <AppText text={subTitle} size="label" color="inkMuted" /> : null}</View>
);
export function Header({ title, subtitle, onBack, end }: HeaderProps) {
  const { row } = useDirection();
  return (
    <View style={[row, { minHeight: 60, paddingHorizontal: 16, paddingVertical: 8, gap: 12, alignItems: 'center', backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      {onBack ? <IconButton icon="arrowBack" accessibilityLabel={translate('common.back')} variant="outline" onPress={onBack} /> : null}
      <View style={{ flex: 1 }}><AppText text={title} size="subtitle" weight="extrabold" color="ink" numberOfLines={1} headingLevel={1} />{subtitle ? <AppText text={subtitle} color="inkMuted" numberOfLines={1} /> : null}</View>
      {end}
    </View>
  );
}
export function Tabs<T extends string>({ tabs, activeTab, onChange, label }: TabsProps<T>) {
  const { row } = useDirection();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[row, { gap: 4, padding: 4, borderRadius: radius.pillSegmentWrap, backgroundColor: colors.surfaceMuted }]}>
      {tabs.map((t) => {
        const active = t.value === activeTab;
        return (
          <TouchableOpacity key={t.value} accessibilityRole="tab" accessibilityState={{ selected: active }} activeOpacity={0.8} onPress={() => onChange(t.value)} style={[row, { flex: 1, minHeight: 44, borderRadius: radius.pillSegment, alignItems: 'center', justifyContent: 'center', gap: 6 }, active && { backgroundColor: colors.white }]}>
            {t.icon ? <Icon name={t.icon} size="small" color={active ? 'cobalt' : 'inkMuted'} /> : null}
            <AppText text={t.text} weight="bold" color={active ? 'cobalt' : 'inkMuted'} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
/** Shows only the links that are set. */
export function TermsAndConditions({ termsUrl, privacyUrl }: TermsAndConditionsProps) {
  const { row } = useDirection();
  if (!termsUrl && !privacyUrl) return null;
  return (
    <View style={[row, { flexWrap: 'wrap', justifyContent: 'center', gap: 16 }]}>
      {termsUrl ? <Link text={translate('common.termsOfUse')} weight="semibold" underline onPress={() => void openExternalUrl(termsUrl)} /> : null}
      {privacyUrl ? <Link text={translate('common.privacyPolicy')} weight="semibold" underline onPress={() => void openExternalUrl(privacyUrl)} /> : null}
    </View>
  );
}
