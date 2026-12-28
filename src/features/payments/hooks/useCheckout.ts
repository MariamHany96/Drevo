import { usePaymentCheckout, type CheckoutProps } from '@core/client/usePaymentCheckout';
import { useApp } from '@core/store/AppContext';

/** Paying in the browser. */
export function useCheckout(props: CheckoutProps) {
  const { isRtl, studentProfile, pendingPaymentPackage, executePaymentCheckout, refreshPayment } = useApp();
  return usePaymentCheckout(props, {
    isRtl, phone: studentProfile.phone, booking: pendingPaymentPackage, checkout: executePaymentCheckout, refresh: refreshPayment, copy: (text) => navigator.clipboard?.writeText(text),
  });
}
