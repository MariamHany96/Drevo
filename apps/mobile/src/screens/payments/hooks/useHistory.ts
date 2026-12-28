import { useApp } from '../../../context/MobileAppContext';
import { usePaymentHistory } from '../../../core/client/usePaymentHistory';
import { translate } from '../../../helpers/translate';

/** The payments of the signed-in student. */
export function useHistory() {
  const { isRtl, ledgerEntries, packagePass, setShowBookingSuccessToast } = useApp();
  return usePaymentHistory({ isRtl, entries: ledgerEntries, pass: packagePass, copy: (code) => setShowBookingSuccessToast(translate('payments.codeVerified', { code: code.slice(0, 12) })) });
}
