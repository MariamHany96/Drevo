import { useEffect, useState } from 'react';
import { ApiService } from '../api/apiService';
import { translate } from '../utils/translate';
import { normalizeEgyptianMobile, validateOtpCode } from '../validation/egyptianValidation';

const EMPTY_CODE = ['', '', '', '', '', ''];
const RESEND_AFTER_SECONDS = 45;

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
  const [code, setCode] = useState(EMPTY_CODE);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_AFTER_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasNoAccount, setHasNoAccount] = useState(false);
  const [carrier, setCarrier] = useState('');
  const [isLiveMessage, setIsLiveMessage] = useState(false);
  const [testCode, setTestCode] = useState('');

  useEffect(() => {
    if (step !== 'code' || secondsLeft <= 0) {
      if (step === 'code' && secondsLeft === 0) setCanResend(true);
      return;
    }
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [step, secondsLeft]);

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
      setSecondsLeft(RESEND_AFTER_SECONDS);
      setCanResend(false);
      setCarrier(res.carrier || checked.carrier || '');
      setIsLiveMessage(res.deliveryMode === 'live_gateway');
      setTestCode(res.deliveryMode === 'sandbox' && res.testOtpCode ? res.testOtpCode : '');
      setCode(EMPTY_CODE);
    } catch (e: any) {
      setIsSending(false);
      setError(e?.message || translate('signIn.messageServiceError'));
    }
  };

  const fillTestCode = () => {
    const digits = testCode.replace(/\D/g, '');
    setCode(EMPTY_CODE.map((_, i) => digits[i] ?? ''));
    setError(null);
  };

  const verify = async () => {
    const checkedCode = validateOtpCode(code.join(''));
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
    step, phone, code, secondsLeft, canResend, isSending, isVerifying, error, hasNoAccount, carrier, isLiveMessage, testCode,
    changePhone, changeCode: setCode, sendCode, fillTestCode, verify, editPhone: () => setStep('phone'),
  };
}
export type PhoneSignIn = ReturnType<typeof usePhoneSignIn>;
