import { StyleSheet, Text, View } from 'react-native';
import { AppText, Badge, Button } from '../../../components';
import { textLook } from '../../../components/AppText';
import type { PaymentHistory } from '../../../core/client/usePaymentHistory';
import { colors, radius } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

/** One movement of money, with the code that proves it. */
export function HistoryEntry({ entry }: { entry: PaymentHistory['entries'][number] }) {
  const { row } = useDirection();
  return (
    <View style={styles.card}>
      <View style={[row, styles.top]}>
        <View style={[row, styles.badges]}>
          <Badge size="small" {...entry.badge} />
          {entry.lesson ? <View style={styles.lesson}><AppText text={entry.lesson} size="micro" weight="bold" color="inkSecondary" direction="content" mono /></View> : null}
        </View>
        <AppText text={<>{entry.amount} <Text style={textLook('micro', 'semibold', 'inkMuted')}>{translate('payments.currency')}</Text></>} size="label" weight="extrabold" color={entry.isPaidOut ? 'emeraldBright' : 'ink'} direction="ltr" mono />
      </View>
      <AppText text={entry.text} color="inkSecondary" lineHeight={18} />
      <View style={[row, styles.bottom]}>
        <AppText text={entry.time} size="micro" weight="regular" color="inkMuted" direction="ltr" mono />
        <Button variant="code" text={entry.code} endIcon={entry.isCopied ? 'check' : 'copy'} iconColor={entry.isCopied ? 'emeraldBright' : undefined} onPress={entry.copy} />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  card: { padding: 12, gap: 8, borderRadius: radius.tile, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  top: { alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  badges: { flex: 1, flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  lesson: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.surfaceMuted },
  bottom: { paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border, alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
