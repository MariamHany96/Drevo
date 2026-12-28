import { useApp } from '../../../context/MobileAppContext';
import { usePaymentCheckout, type CheckoutProps } from '../../../core/client/usePaymentCheckout';
import { shareText } from '../../../helpers/shareText';
import { triggerHaptic } from '../../../services/nativeBridge';

/** Paying on a phone. */
export function useCheckout(props: CheckoutProps) {
  const { isRtl, studentProfile, pendingPaymentPackage, executePaymentCheckout, refreshPayment } = useApp();
  const checkout = usePaymentCheckout(props, {
    isRtl, phone: studentProfile.phone, booking: pendingPaymentPackage, checkout: executePaymentCheckout, refresh: refreshPayment, copy: shareText, opensCardOutside: true,
  });
  return { ...checkout, methods: checkout.methods.map((m) => ({ ...m, choose: () => { triggerHaptic('light'); m.choose(); } })) };
}
