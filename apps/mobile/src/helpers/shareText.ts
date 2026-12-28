import { Share } from 'react-native';
import { triggerHaptic } from '../services/nativeBridge';

/** Opens the share window of the phone, which can also copy. It never says that the text was copied, because Android does not tell. */
export async function shareText(message: string): Promise<false> {
  triggerHaptic('light');
  await Share.share({ message }).catch(() => undefined);
  return false;
}
