import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { translate } from '../utils/translate';
import { normalizeEgyptianMobile, validateOtpCode } from '../validation/egyptianValidation';
import { usePhoneCode } from './usePhoneCode';

interface Options {
  isRtl: boolean;
  signInStudent: (phone: string) => Promise<{ success: boolean }>;
  signInCoach: (phone: string) => Promise<{ success: boolean }>;
  /** Runs after a successful sign-in. */
  onSuccess: (role: 'student' | 'instructor') => void;
}

/** Sign-in with a phone number and a texted code. Both apps use it: it holds no screen and no platform code. */
export function usePhoneSignIn({ isRtl, signInStudent, signInCoach, onSuccess }: Options) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const { setCode, codeWasSent, enterTestCode, ...sent } = usePhoneCode(step === 'code');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasNoAccount, setHasNoAccount] = useState(false);

  const changePhone = (digits: string) => { setPhone(digits); if (error) setError(null); };

  const sendCode = async () => {
    const checked = normalizeEgyptianMobile(phone);
    if (!checked.valid) { setError((isRtl ? checked.errorAr : checked.errorEn) || translate('signIn.badPhone')); return; }
    setError(null);
    setHasNoAccount(false);
    setIsSending(true);
    try {
      const res = await ApiService.sendSmsOtp(checked.e164, { flow: 'login' });
      setIsSending(false);
      if (!res.success) { setError((isRtl && res.errorAr) || res.error || res.message || translate('signIn.sendFailed')); return; }
      setStep('code');
      codeWasSent(res, checked.carrier);
    } catch (e: any) {
      setIsSending(false);
      setError(e?.message || translate('signIn.messageServiceError'));
    }
  };

  const fillTestCode = () => { enterTestCode(); setError(null); };

  const verify = async () => {
    const checkedCode = validateOtpCode(sent.code.join(''));
    if (!checkedCode.valid) { setError((isRtl ? checkedCode.errorAr : checkedCode.errorEn) || translate('signIn.badCode')); return; }
    const checked = normalizeEgyptianMobile(phone);
    if (!checked.valid) { setError((isRtl ? checked.errorAr : checked.errorEn) || translate('signIn.badPhoneShort')); return; }
    setIsVerifying(true);
    setError(null);
    setHasNoAccount(false);
    try {
      const res = await ApiService.verifySmsOtp(checked.e164, checkedCode.value);
      if (!res.success && !res.verified) {
        setIsVerifying(false);
        setError((isRtl && res.errorAr) || res.error || translate('signIn.wrongCode'));
        return;
      }
      // One phone number belongs to a student or to a coach. Nobody has to say which.
      if ((await signInStudent(checked.e164)).success) { setIsVerifying(false); onSuccess('student'); return; }
      const coach = await signInCoach(checked.e164);
      setIsVerifying(false);
      if (coach.success) { onSuccess('instructor'); return; }
      setHasNoAccount(true);
      setError(translate('signIn.noAccount'));
    } catch (e: any) {
      setIsVerifying(false);
      setError(e?.message || translate('signIn.signInFailed'));
    }
  };

  return {
    ...sent, step, phone, isSending, isVerifying, error, hasNoAccount,
    changePhone, changeCode: setCode, sendCode, fillTestCode, verify, editPhone: () => setStep('phone'),
  };
}
export type PhoneSignIn = ReturnType<typeof usePhoneSignIn>;
