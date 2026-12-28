import { useApp } from '../../../context/MobileAppContext';
import { usePaymentHistory } from '../../../core/client/usePaymentHistory';
import { shareText } from '../../../helpers/shareText';

/** The payments of the signed-in student. */
export function useHistory() {
  const { isRtl, ledgerEntries, packagePass } = useApp();
  return usePaymentHistory({ isRtl, entries: ledgerEntries, pass: packagePass, copy: shareText });
}
