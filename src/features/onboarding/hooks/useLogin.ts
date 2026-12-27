import { usePhoneSignIn } from '@core/client/usePhoneSignIn';
import { useApp } from '@core/store/AppContext';
import { triggerHaptic } from '@platform/nativeBridge';

/** Connects the shared sign-in to this app's account and vibration. */
export function useLogin(onSuccess: (role: 'student' | 'instructor') => void) {
  const { isRtl, loginStudentByPhone, loginInstructorByPhone } = useApp();
  return usePhoneSignIn({ isRtl, signInStudent: loginStudentByPhone, signInCoach: loginInstructorByPhone, onSuccess: (role) => { triggerHaptic('success'); onSuccess(role); } });
}
