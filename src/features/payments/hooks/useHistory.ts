import { usePaymentHistory } from '@core/client/usePaymentHistory';
import { useApp } from '@core/store/AppContext';

/** The payments of the signed-in student. */
export function useHistory() {
  const { isRtl, ledgerEntries, packagePass } = useApp();
  return usePaymentHistory({ isRtl, entries: ledgerEntries, pass: packagePass, copy: (code) => navigator.clipboard?.writeText(code) });
}
