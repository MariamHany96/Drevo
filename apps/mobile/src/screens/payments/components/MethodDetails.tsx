import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, IconButton, TextInput } from '../../../components';
import type { PaymentCheckout } from '../../../core/client/usePaymentCheckout';
import type { IconName } from '../../../core/types/components';
import { colors, radius } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { IconTile } from './IconTile';

interface PanelProps { icon: IconName; tone: 'soft' | 'softRed' | 'softAmber'; title: string; end?: ReactNode; children: ReactNode }
function Panel({ icon, tone, title, end, children }: PanelProps) {
  const { row } = useDirection();
  return (
    <View style={styles.panel}>
      <View style={[row, styles.panelTop]}>
        <View style={[row, { alignItems: 'center', gap: 10 }]}><IconTile icon={icon} tone={tone} size="small" /><AppText text={title} size="bodyLarge" weight="bold" color="ink" /></View>
        {end}
      </View>
      {children}
    </View>
  );
}
const Label = ({ text }: { text: string }) => <View style={{ marginBottom: 4 }}><AppText text={text} weight="semibold" color="inkMuted" /></View>;

function InstapayDetails({ instapay, price }: { instapay: PaymentCheckout['instapay']; price: string }) {
  const { row } = useDirection();
  return (
    <Panel icon="zap" tone="soft" title={translate('payments.instapayTitle')}>
      <View>
        <Label text={translate('payments.instapayAddress')} />
        <View style={[row, styles.box, styles.address]}>
          <View style={{ flex: 1 }}><AppText text={instapay.address} weight="bold" color="cobalt" direction="content" numberOfLines={1} mono /></View>
          <View style={{ margin: -2 }}><IconButton size={28} variant="blue" iconSize="medium" icon={instapay.isCopied ? 'checkCircle2' : 'copy'} iconColor={instapay.isCopied ? 'emerald' : undefined} accessibilityLabel={translate('payments.copyAddress')} onPress={instapay.copy} /></View>
        </View>
        <View style={{ marginTop: 8 }}><Label text={translate('payments.instapayAmount')} /></View>
        <View style={[row, styles.box, { paddingVertical: 10 }]}>
          <AppText text={<>{price} {translate('payments.currency')}</>} size="label" weight="extrabold" color="ink" direction="content" mono />
          <AppText text={instapay.perLesson} size="caption" color="inkMuted" direction="content" />
        </View>
      </View>
      <View style={styles.reference}>
        <TextInput look="payment" direction="ltr" label={translate('payments.reference')} hint={translate('payments.referenceHint')} placeholder={translate('payments.referenceExample')} value={instapay.reference} onChange={instapay.setReference} />
      </View>
    </Panel>
  );
}

/** What the chosen way to pay needs. */
export function MethodDetails({ checkout: { method, instapay, wallet, summary } }: { checkout: PaymentCheckout }) {
  if (method === 'instapay') return <InstapayDetails instapay={instapay} price={summary.price} />;
  if (method === 'paymob_card') return (
    <Panel icon="creditCard" tone="soft" title={translate('payments.cardTitle')} end={<AppText text={translate('payments.cardBy')} size="caption" weight="bold" color="cobalt" direction="content" />}>
      <AppText text={translate('payments.cardHint')} size="label" color="inkSecondary" lineHeight={20} />
    </Panel>
  );
  if (method === 'vodafone_cash') return (
    <Panel icon="smartphone" tone="softRed" title={translate('payments.walletTitle')}>
      <TextInput look="payment" direction="ltr" keyboard="phone" label={translate('payments.walletNumber')} hint={translate('payments.walletHint')} placeholder={translate('payments.walletExample')} value={wallet.phone} onChange={wallet.setPhone} />
    </Panel>
  );
  return (
    <Panel icon="building2" tone="softAmber" title={translate('payments.fawryTitle')} end={<AppText text={translate('payments.fawryBadge')} size="caption" weight="bold" color="amberIcon" direction="content" mono />}>
      <AppText text={translate('payments.fawryHint')} size="label" color="inkSecondary" lineHeight={20} />
    </Panel>
  );
}
const styles = StyleSheet.create({
  panel: { padding: 16, gap: 14, borderRadius: radius.card, borderWidth: 1, borderColor: colors.cobaltBorder, backgroundColor: colors.surface },
  panelTop: { alignItems: 'center', justifyContent: 'space-between', paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  box: { paddingHorizontal: 10, borderRadius: radius.medium, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'space-between' },
  address: { paddingVertical: 8, gap: 6, borderColor: colors.cobaltBorder },
  reference: { paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
