import * as LocalAuthentication from 'expo-local-authentication';

/** Asks the phone to confirm its owner. Anything other than a clear success counts as a failure. */
export async function authenticateWithBiometrics(promptMessage: string): Promise<{ success: boolean; error?: string }> {
  try {
    if (!(await LocalAuthentication.hasHardwareAsync()) || !(await LocalAuthentication.isEnrolledAsync())) return { success: false, error: 'not_available' };
    const r = await LocalAuthentication.authenticateAsync({ promptMessage, disableDeviceFallback: false });
    return r.success ? { success: true } : { success: false, error: r.error };
  } catch {
    return { success: false, error: 'failed' };
  }
}
