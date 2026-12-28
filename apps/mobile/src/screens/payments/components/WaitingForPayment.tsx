import { StyleSheet, View } from 'react-native';
import { AppText, Badge, Button, ErrorState, Icon } from '../../../components';
import type { PaymentCheckout } from '../../../core/client/usePaymentCheckout';
import { colors, radius } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

/** Until the bank, the wallet or our team confirms the payment. */
export function WaitingForPayment({ waiting, error }: { waiting: NonNullable<PaymentCheckout['waiting']>; error: string }) {
  const { row } = useDirection();
  return (
    <>
      <View style={styles.card}>
        <View style={[row, { alignItems: 'center', justifyContent: 'space-between', gap: 8 }]}>
          <View style={[row, { alignItems: 'center', gap: 6 }]}><Icon name="shieldCheck" color="cobalt" /><AppText text={waiting.title} size="bodyXLarge" weight="extrabold" color="ink" direction="content" /></View>
          <Badge tone="waiting" text={waiting.badge} />
        </View>
        <AppText text={waiting.text} size="label" color="inkSecondary" lineHeight={19} />
      </View>
      {waiting.code ? (
        <View style={styles.code}>
          <AppText text={translate('payments.fawryCode').toUpperCase()} weight="bold" color="amberIcon" direction="content" />
          <AppText text={waiting.code} size="code" weight="black" color="ink" direction="content" tracking="widest" mono />
        </View>
      ) : null}
      {waiting.cardUrl ? <Button look="payment" textSize="bodyLarge" startIcon="externalLink" text={translate('payments.openCard')} url={waiting.cardUrl} /> : null}
      {waiting.walletUrl ? <Button look="payment" variant="danger" startIcon="externalLink" text={translate('payments.openWallet')} url={waiting.walletUrl} /> : null}
      {error ? <ErrorState look="payment" message={error} /> : null}
      <Button look="payment" variant="dark" startIcon="refreshCw" iconSize={15} loading={waiting.isChecking} disabledOpacity={100} text={translate('payments.check')} onPress={waiting.checkNow} />
    </>
  );
}
const styles = StyleSheet.create({
  card: { padding: 16, gap: 8, borderRadius: radius.card, borderWidth: 1, borderColor: colors.cobaltBorder, backgroundColor: colors.cobaltSoft },
  code: { padding: 20, gap: 6, alignItems: 'center', borderRadius: radius.card, borderWidth: 2, borderColor: colors.amberBorder, backgroundColor: colors.amberSoft },
});
