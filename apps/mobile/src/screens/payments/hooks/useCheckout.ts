import { Share } from 'react-native';
import { useApp } from '../../../context/MobileAppContext';
import { usePaymentCheckout, type CheckoutProps } from '../../../core/client/usePaymentCheckout';
import { triggerHaptic } from '../../../services/nativeBridge';

/** Offers the text to other apps, such as the bank's. Closing that window is not an error. */
const share = (message: string) => { triggerHaptic('light'); return Share.share({ message }).catch(() => undefined); };

/** Paying on a phone. */
export function useCheckout(props: CheckoutProps) {
  const { isRtl, studentProfile, pendingPaymentPackage, executePaymentCheckout, refreshPayment } = useApp();
  const checkout = usePaymentCheckout(props, {
    isRtl, phone: studentProfile.phone, booking: pendingPaymentPackage, checkout: executePaymentCheckout, refresh: refreshPayment, copy: share, opensCardOutside: true,
  });
  return { ...checkout, methods: checkout.methods.map((m) => ({ ...m, choose: () => { triggerHaptic('light'); m.choose(); } })) };
}
