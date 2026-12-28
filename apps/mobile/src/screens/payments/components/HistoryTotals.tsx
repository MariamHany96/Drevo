import { Text, View } from 'react-native';
import { AppText, Card } from '../../../components';
import { textLook } from '../../../components/AppText';
import type { PaymentHistory } from '../../../core/client/usePaymentHistory';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

const COLOR = { muted: 'inkMuted', settled: 'emeraldBright', primary: 'cobalt' } as const;

/** What was paid, what the coach already earned, and what is kept. */
export function HistoryTotals({ totals }: { totals: PaymentHistory['totals'] }) {
  const { row } = useDirection();
  return (
    <View style={[row, { gap: 8 }]}>
      {totals.map(({ tone, title, amount, number, text }) => (
        <View key={tone} style={{ flex: 1 }}>
          <Card look="compact" tone={tone}>
            <AppText text={title} size="micro" weight="extrabold" color={COLOR[tone]} />
            <View style={{ marginTop: 3 }}><AppText text={<>{amount} <Text style={textLook('micro', 'semibold', COLOR[tone])}>{translate('payments.currency')}</Text></>} size="bodyLarge" weight="extrabold" color="ink" mono /></View>
            <View style={{ marginTop: 2 }}><AppText text={<>{number} {text}</>} size="micro" weight="semibold" color={COLOR[tone]} /></View>
          </Card>
        </View>
      ))}
    </View>
  );
}
