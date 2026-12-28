import { StyleSheet, View } from 'react-native';
import { AppText, BottomSheet, Button, Chip, EmptyState, Icon, SideScroll } from '../../components';
import { colors, radius } from '../../core/utils/designTokens';
import { translate } from '../../helpers/translate';
import { useDirection } from '../../hooks/useDirection';
import { HistoryEntry } from './components/HistoryEntry';
import { HistoryTotals } from './components/HistoryTotals';
import { useHistory } from './hooks/useHistory';

/** Every payment, lesson and refund of a student. */
export function PaymentHistoryWindow({ onClose }: { onClose: () => void }) {
  const { totals, filters, entries } = useHistory(), { row } = useDirection();
  return (
    <BottomSheet isOpen onClose={onClose} title={translate('payments.history')} subtitle={translate('payments.historyText')} footer={
      <View style={[row, styles.footer]}>
        <View style={[row, styles.protection]}><Icon name="building" size="small" color="cobalt" /><AppText text={translate('payments.protection')} size="caption" weight="semibold" color="inkMuted" /></View>
        <Button look="raised" variant="secondary" size="small" text={translate('common.close')} onPress={onClose} />
      </View>}>
      <HistoryTotals totals={totals} />
      <View style={[row, styles.guarantee]}>
        <View style={{ marginTop: 2 }}><Icon name="shieldCheck" color="emeraldBright" /></View>
        <View style={{ flex: 1 }}><AppText text={translate('payments.guarantee')} size="caption" weight="semibold" color="ink" lineHeight={17} /></View>
      </View>
      <View style={styles.filters}><SideScroll>{filters.map((f) => <Chip key={f.id} look="filter" text={f.text} selected={f.isSelected} onPress={f.select} />)}</SideScroll></View>
      <View style={{ gap: 10 }}>
        {entries.length === 0 ? <EmptyState look="framed" icon="receiptText" title={translate('payments.noEntries')} description={translate('payments.noEntriesText')} />
          : entries.map((entry) => <HistoryEntry key={entry.id} entry={entry} />)}
      </View>
    </BottomSheet>
  );
}
const styles = StyleSheet.create({
  footer: { alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  protection: { flex: 1, alignItems: 'center', gap: 6 },
  guarantee: { alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: radius.button, borderWidth: 1, borderColor: colors.emeraldBorder, backgroundColor: colors.emeraldSoftAlt },
  filters: { paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
});
