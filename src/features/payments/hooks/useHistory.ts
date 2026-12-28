import { usePaymentHistory } from '@core/client/usePaymentHistory';
import { useApp } from '@core/store/AppContext';
import { copyText } from '@helpers/copyText';

/** The payments of the signed-in student. */
export function useHistory() {
  const { isRtl, ledgerEntries, packagePass } = useApp();
  return usePaymentHistory({ isRtl, entries: ledgerEntries, pass: packagePass, copy: copyText });
}
