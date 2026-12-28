import type { PaymentCheckout } from '@core/client/usePaymentCheckout';
import { AppText, Button } from '@components/index';
import { translate } from '@helpers/translate';

/** The next step: pay, change the way to pay, or see the lessons. */
export function CheckoutFooter({ checkout }: { checkout: PaymentCheckout }) {
  const { step, waiting, total, isPaying, isReady, pay, finish } = checkout;
  return (
    <footer className="bg-white px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-border shrink-0 flex items-center justify-between gap-3">
      {step === 'choose' ? (
        <>
          <div className="shrink-0 pb-px">
            <AppText text={translate('payments.total')} size="caption" color="inkMuted" lineHeight={22} />
            <AppText text={total} size="titleSmall" weight="extrabold" color="ink" lineHeight={22} mono />
          </div>
          <div className="flex flex-1 justify-end">
            <div className="flex flex-1 sm:flex-initial sm:min-w-[170px]"><Button look="payment" fullWidth loading={isPaying} disabled={!isReady} startIcon="lock" endIcon="arrowForward" text={translate(isPaying ? 'payments.connecting' : 'payments.pay')} onPress={pay} testId="process-payment-btn" /></div>
          </div>
        </>
      ) : waiting ? (
        <div className="w-full flex items-center justify-between gap-2">
          <AppText text={translate('payments.listening')} color="inkMuted" lineHeight={22} />
          <Button look="payment" variant="quiet" text={translate('payments.change')} onPress={waiting.change} />
        </div>
      ) : (
        <div className="w-full flex justify-end"><div className="flex w-full sm:w-auto"><Button look="payment" fullWidth text={translate('payments.viewLessons')} onPress={finish} testId="payment-success-done-btn" /></div></div>
      )}
    </footer>
  );
}
