import { useStudentRegistration } from '../../../core/client/useStudentRegistration';
import { useApp } from '../../../context/MobileAppContext';
import { translate } from '../../../helpers/translate';
import { storageSet, triggerHaptic } from '../../../services/nativeBridge';

export interface StudentFlowActions {
  onComplete: () => void;
  onCancel?: () => void;
  onSwitchToInstructorFlow?: (data: { fullName: string; phone: string }) => void;
  onContinueAsGuest?: () => void;
}
/** Connects the shared student registration to this app's account. */
export function useStudentFlow({ onComplete, onCancel, onSwitchToInstructorFlow }: StudentFlowActions) {
  const app = useApp();
  const registration = useStudentRegistration({
    isRtl: app.isRtl,
    onCodeAccepted: () => triggerHaptic('success'),
    onBecomeCoach: onSwitchToInstructorFlow,
    onSaved: async (student, gender) => {
      app.setStudentProfile((prev) => ({ ...prev, ...student }));
      app.updateStudentGender(gender);
      await app.saveAccountSession(student);
      await storageSet('drivemate_guest_browsing', '0');
      app.setCenterRequests([]);
      app.setPackagePass(null);
      app.setActiveSession(null);
      app.setAuthScreen(null);
      app.setShowBookingSuccessToast(translate('register.studentWelcome', { name: student.name.split(' ')[0] }));
      onComplete();
    },
  });
  return {
    ...registration, isRtl: app.isRtl,
    chooseAccountType: (next: 'student' | 'coach') => { triggerHaptic('light'); registration.changeAccountType(next); },
    openSignIn: () => { app.setAuthScreen('login'); onCancel?.(); },
  };
}
