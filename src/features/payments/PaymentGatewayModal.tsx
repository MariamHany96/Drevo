import type { CheckoutProps } from '@core/client/usePaymentCheckout';
import { AppText, ErrorState } from '@components/index';
import { translate } from '@helpers/translate';
import { CheckoutFooter } from './components/CheckoutFooter';
import { CheckoutHeader } from './components/CheckoutHeader';
import { MethodDetails } from './components/MethodDetails';
import { MethodPicker } from './components/MethodPicker';
import { PackageSummary } from './components/PackageSummary';
import { Receipt } from './components/Receipt';
import { WaitingForPayment } from './components/WaitingForPayment';
import { useCheckout } from './hooks/useCheckout';

/** Paying for a package, in a window. */
export function PaymentGatewayModal(props: CheckoutProps) {
  const checkout = useCheckout(props);
  const { isRtl, receipt, waiting, error, isTestMode, isUnavailable } = checkout;
  if (!props.isOpen) return null;

  return (
    <div data-testid="payment-gateway-modal" dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/65 backdrop-blur-sm overflow-y-auto selection:bg-cobalt selection:text-white">
      <div role="dialog" aria-modal="true" aria-label={translate(receipt ? 'payments.titlePaid' : 'payments.title')} className="relative w-full max-w-xl bg-canvas border border-border rounded-t-[28px] sm:rounded-card-lg yd-card-shadow text-ink max-h-[94vh] flex flex-col overflow-hidden dm-animate-in">
        <CheckoutHeader isPaid={Boolean(receipt)} isTestMode={isTestMode} onClose={props.onClose} />
        {receipt ? <Receipt receipt={receipt} isRtl={isRtl} /> : waiting ? <WaitingForPayment waiting={waiting} error={error} /> : (
          <div className="flex-1 overflow-y-auto space-y-4 p-5">
            <PackageSummary summary={checkout.summary} />
            <MethodPicker methods={checkout.methods} />
            {isTestMode && <div data-testid="test-mode-notice" className="p-3.5 rounded-tile bg-white border border-border-strong"><AppText text={translate('payments.testNotice')} weight="bold" color="ink" lineHeight={22} /></div>}
            {isUnavailable && <ErrorState look="payment" hideIcon message={translate('payments.unavailable')} />}
            <MethodDetails checkout={checkout} />
            {error && <ErrorState look="payment" message={error} testId="payment-error-banner" />}
          </div>
        )}
        <CheckoutFooter checkout={checkout} />
      </div>
    </div>
  );
}
