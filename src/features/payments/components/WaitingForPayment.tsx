import type { PaymentCheckout } from '@core/client/usePaymentCheckout';
import { isPaymobUrl, isSecureUrl } from '@core/utils/safeUrl';
import { AppText, Badge, Button, ErrorState, Icon } from '@components/index';
import { translate } from '@helpers/translate';

/** Until the bank, the wallet or our team confirms the payment. */
export function WaitingForPayment({ waiting, error }: { waiting: NonNullable<PaymentCheckout['waiting']>; error: string }) {
  return (
    <div className="flex-1 overflow-y-auto space-y-4 p-5 text-xs">
      <div className="p-4 rounded-card bg-cobalt-soft border border-cobalt-border space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Icon name="shieldCheck" color="cobalt" /><AppText text={waiting.title} size="bodyXLarge" weight="bold" color="ink" lineHeight={19.99} /></div>
          <Badge tone="waiting" text={waiting.badge} />
        </div>
        <AppText text={waiting.text} size="label" color="inkSecondary" lineHeight={19} />
      </div>
      {waiting.code && (
        <div className="p-5 rounded-card bg-amber-soft border-2 border-amber-border text-center">
          <div className="uppercase"><AppText text={translate('payments.fawryCode')} weight="bold" color="amberDeep" /></div>
          <AppText text={waiting.code} size="code" weight="black" color="ink" tracking="widest" mono />
        </div>
      )}
      {isPaymobUrl(waiting.cardUrl) && (
        <div className="rounded-card overflow-hidden border border-border-strong bg-white h-96"><iframe src={waiting.cardUrl} title={translate('payments.cardFrame')} className="w-full h-full border-0" allow="payment" /></div>
      )}
      {isSecureUrl(waiting.walletUrl) && <div className="flex"><Button look="payment" variant="danger" fullWidth startIcon="externalLink" text={translate('payments.openWallet')} url={waiting.walletUrl} /></div>}
      {error && <ErrorState look="payment" message={error} lineHeight={52 / 3} />}
      <div className="flex"><Button look="payment" variant="dark" fullWidth startIcon="refreshCw" iconSpins={waiting.isChecking} disabled={waiting.isChecking} text={translate('payments.check')} onPress={waiting.checkNow} /></div>
    </div>
  );
}
