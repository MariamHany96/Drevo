import { useApp } from '../context/MobileAppContext';
import { rtlFlip, rtlRow, rtlText } from '../theme/drevoTheme';

/** The styles that turn a component around in Arabic. They change at once with the language, without a restart. */
export function useDirection() {
  const { isRtl } = useApp();
  return { isRtl, row: rtlRow(isRtl), text: rtlText(isRtl), flip: rtlFlip(isRtl) };
}
