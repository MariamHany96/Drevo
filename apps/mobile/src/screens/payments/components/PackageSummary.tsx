import { StyleSheet, View } from 'react-native';
import { AppText, Icon } from '../../../components';
import type { PaymentCheckout } from '../../../core/client/usePaymentCheckout';
import { colors, radius } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { IconTile } from './IconTile';

/** What is being paid for. */
export function PackageSummary({ summary }: { summary: PaymentCheckout['summary'] }) {
  const { row } = useDirection();
  return (
    <View style={styles.card}>
      <View style={[row, styles.top]}>
        <View style={[row, styles.start]}>
          <IconTile icon="calendarCheck" tone="soft" size="large" />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <AppText text={translate('payments.package').toUpperCase()} size="caption" weight="bold" color="cobalt" />
            <AppText text={summary.title} size="bodyXLarge" weight="extrabold" color="ink" headingLevel={4} />
            <View style={[row, { alignItems: 'center', gap: 6, marginTop: 2 }]}><Icon name="car" size={13} color="cobalt" /><View style={{ flex: 1 }}><AppText text={<>{summary.hours} {translate('payments.hours')} ·{' '}{summary.coach} ({summary.car})</>} color="inkMuted" /></View></View>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText text={summary.price} size="titleLarge" weight="extrabold" color="cobalt" direction="content" mono />
          <AppText text={translate('payments.currency')} size="caption" weight="bold" color="inkMuted" direction="content" />
        </View>
      </View>
      <View style={[row, styles.bottom]}>
        {summary.slot ? <View style={[row, styles.fact]}><Icon name="clock" size={13} color="cobalt" /><AppText text={<>{summary.slot.date} · {summary.slot.time}</>} weight="semibold" color="inkSecondary" direction="content" /></View> : null}
        <View style={[row, styles.fact, { flex: 1 }]}><Icon name="mapPin" size={13} color="cobalt" /><AppText text={summary.place} weight="semibold" color="inkSecondary" numberOfLines={1} /></View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  card: { padding: 16, gap: 12, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  top: { alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  start: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 12 },
  bottom: { paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fact: { alignItems: 'center', gap: 6 },
});
