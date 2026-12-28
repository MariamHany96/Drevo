import { Platform, StyleSheet, View } from 'react-native';
import { AppText, Button } from '../../../components';
import type { PaymentCheckout } from '../../../core/client/usePaymentCheckout';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

/** The next step: pay, change the way to pay, or see the lessons. */
export function CheckoutFooter({ checkout }: { checkout: PaymentCheckout }) {
  const { step, waiting, summary, isPaying, isReady, pay, finish } = checkout, { row } = useDirection();
  return (
    <View style={[row, styles.footer]}>
      {step === 'choose' ? (
        <>
          <View style={{ flexShrink: 0 }}>
            <AppText text={translate('payments.total')} size="caption" color="inkMuted" />
            <AppText text={<>{summary.price} {translate('payments.currency')}</>} size="titleSmall" weight="extrabold" color="ink" direction="content" mono />
          </View>
          <View style={{ flex: 1 }}><Button look="payment" glow loading={isPaying} disabled={!isReady} startIcon="lock" endIcon="arrowForward" text={translate(isPaying ? 'payments.connecting' : 'payments.pay')} onPress={pay} /></View>
        </>
      ) : waiting ? (
        <View style={[row, styles.waiting]}>
          <View style={{ flex: 1 }}><AppText text={translate('payments.listening')} color="inkMuted" /></View>
          <Button look="payment" variant="quiet" text={translate('payments.change')} onPress={waiting.change} />
        </View>
      ) : <Button look="payment" glow fullWidth text={translate('payments.viewLessons')} onPress={finish} />}
    </View>
  );
}
const styles = StyleSheet.create({
  footer: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: Platform.OS === 'ios' ? 28 : 16, gap: 12, alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
