import { useCoachRegistration } from '../../../core/client/useCoachRegistration';
import { resolveHubCoordinatesForArea } from '../../../services/studentLocation';
import { useApp } from '../../../context/MobileAppContext';
import { translate } from '../../../helpers/translate';
import { triggerHaptic } from '../../../services/nativeBridge';

export interface CoachFlowProps {
  onComplete: () => void;
  onCancel?: () => void;
  initialFullName?: string;
  initialVerifiedPhone?: string;
  initialStep?: 1 | 2 | 3 | 4;
}
/** Connects the shared coach registration to this app's account. */
export function useCoachFlow({ onCancel, initialFullName = '', initialVerifiedPhone = '', initialStep = 1 }: CoachFlowProps) {
  const { isRtl, packages, setInstructorProfile, setPendingInstructors, setShowBookingSuccessToast } = useApp();
  const registration = useCoachRegistration({
    isRtl, initialName: initialFullName, initialPhone: initialVerifiedPhone, initialStep, packages: packages ?? [], centreOf: (area) => resolveHubCoordinatesForArea(area), onCancel,
    onCodeAccepted: () => triggerHaptic('success'),
    onSubmitted: (coach) => {
      setInstructorProfile(coach);
      setPendingInstructors((prev) => [coach, ...prev.filter((c) => c.id !== coach.id)]);
      setShowBookingSuccessToast(translate('register.coachWelcome', { name: coach.name }));
    },
  });
  return { ...registration, isRtl };
}
