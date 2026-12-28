import { StyleSheet, View } from 'react-native';
import { AppText, Icon, IconButton } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { IconTile } from './IconTile';

/** The title, and how far the booking is. */
export function CheckoutHeader({ isPaid, isTestMode, onClose }: { isPaid: boolean; isTestMode: boolean; onClose: () => void }) {
  const { row } = useDirection();
  return (
    <View style={styles.header}>
      <View style={[row, styles.top]}>
        <View style={[row, styles.start]}>
          <IconTile icon="shieldCheck" tone="filled" size="large" glow />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={[row, styles.title]}>
              <AppText text={translate(isPaid ? 'payments.titlePaid' : 'payments.title')} size="subtitle" weight="extrabold" color="ink" lineHeight={22} headingLevel={3} />
              <View style={[row, styles.safe]}><Icon name="lock" size={11} color="cobalt" /><AppText text={translate(isTestMode ? 'payments.testMode' : 'payments.secure')} size="caption" weight="bold" color="cobalt" direction="content" /></View>
            </View>
            <AppText text={translate('payments.protected')} color="inkMuted" lineHeight={17} />
          </View>
        </View>
        <IconButton variant="canvas" icon="close" accessibilityLabel={translate('common.close')} onPress={onClose} />
      </View>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[row, { gap: 6 }]}>
        {(['cobalt', 'cobalt', isPaid ? 'emerald' : 'border'] as const).map((color, i) => <View key={i} style={[styles.step, { backgroundColor: colors[color] }]} />)}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 10, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  top: { alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  start: { flex: 1, minWidth: 0, alignItems: 'center', gap: 12 },
  title: { alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  safe: { alignItems: 'center', gap: 4 },
  step: { flex: 1, height: 6, borderRadius: 99 },
});
