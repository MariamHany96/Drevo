import type { ReactNode } from 'react';
import type { PaymentCheckout } from '@core/client/usePaymentCheckout';
import { AppText, IconButton, TextInput } from '@components/index';
import type { IconName } from '@core/types/components';
import { translate } from '@helpers/translate';
import { IconTile } from './IconTile';

interface PanelProps { icon: IconName; tone: 'soft' | 'softRed' | 'softAmber'; title: string; end?: ReactNode; look: string; children: ReactNode }
function Panel({ icon, tone, title, end, look, children }: PanelProps) {
  return (
    <div className={`p-4 rounded-card bg-white border border-cobalt-border ${look}`}>
      <div className="flex items-center justify-between pb-2.5 border-b border-border">
        <div className="flex items-center gap-2.5"><IconTile icon={icon} tone={tone} size="small" /><AppText text={title} size="bodyLarge" weight="bold" color="ink" lineHeight={22} /></div>
        {end}
      </div>
      {children}
    </div>
  );
}
const Label = ({ text }: { text: string }) => <div className="mb-1"><AppText text={text} weight="semibold" color="inkMuted" lineHeight={22} /></div>;

function InstapayDetails({ instapay, total }: { instapay: PaymentCheckout['instapay']; total: string }) {
  return (
    <Panel icon="zap" tone="soft" title={translate('payments.instapayTitle')} look="space-y-3.5 yd-card-subtle">
      <div className="space-y-2.5">
        <div>
          <Label text={translate('payments.instapayAddress')} />
          <div className="flex items-center justify-between px-3 py-2.5 rounded-medium bg-canvas border border-cobalt-border">
            <div className="min-w-0"><AppText text={instapay.address} size="label" weight="bold" color="cobalt" direction="ltr" lineHeight={22} numberOfLines={1} mono /></div>
            <IconButton size={28} variant="blue" iconSize="medium" icon={instapay.isCopied ? 'checkCircle2' : 'copy'} iconColor={instapay.isCopied ? 'emerald' : undefined} tooltip accessibilityLabel={translate('payments.copyAddress')} onPress={instapay.copy} />
          </div>
        </div>
        <div>
          <Label text={translate('payments.instapayAmount')} />
          <div className="px-3 py-2.5 rounded-medium bg-canvas border border-border flex justify-between items-center">
            <AppText text={total} size="label" weight="extrabold" color="ink" lineHeight={22} mono />
            <AppText text={instapay.perLesson} size="caption" color="inkMuted" lineHeight={22} mono />
          </div>
        </div>
      </div>
      <div className="pt-3 border-t border-border">
        <TextInput look="payment" direction="ltr" label={translate('payments.reference')} hint={translate('payments.referenceHint')} placeholder={translate('payments.referenceExample')} value={instapay.reference} onChange={instapay.setReference} testId="instapay-reference-input" />
      </div>
    </Panel>
  );
}

/** What the chosen way to pay needs. */
export function MethodDetails({ checkout: { method, instapay, wallet, total } }: { checkout: PaymentCheckout }) {
  if (method === 'instapay') return <InstapayDetails instapay={instapay} total={total} />;
  if (method === 'paymob_card') return (
    <Panel icon="creditCard" tone="soft" title={translate('payments.cardTitle')} look="space-y-3.5" end={<AppText text={translate('payments.cardBy')} size="caption" weight="bold" color="cobalt" lineHeight={22} />}>
      <AppText text={translate('payments.cardHint')} size="bodyLarge" color="inkSecondary" />
    </Panel>
  );
  if (method === 'vodafone_cash') return (
    <Panel icon="smartphone" tone="softRed" title={translate('payments.walletTitle')} look="space-y-3">
      <TextInput look="payment" mono direction="ltr" keyboard="phone" label={translate('payments.walletNumber')} hint={translate('payments.walletHint')} placeholder={translate('payments.walletExample')} value={wallet.phone} onChange={wallet.setPhone} testId="wallet-phone-input" />
    </Panel>
  );
  return (
    <Panel icon="building2" tone="softAmber" title={translate('payments.fawryTitle')} look="space-y-3" end={<AppText text={translate('payments.fawryBadge')} size="caption" weight="bold" color="amberDeep" lineHeight={22} mono />}>
      <AppText text={translate('payments.fawryHint')} size="label" color="inkSecondary" lineHeight={20} />
    </Panel>
  );
}
