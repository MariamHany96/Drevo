import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { translate } from '../utils/translate';
import { normalizeEgyptianMobile, toAsciiDigits, validateEgyptianPersonName, validateOtpCode } from '../validation/egyptianValidation';
import { usePhoneCode } from './usePhoneCode';

interface Options {
  isRtl: boolean;
  role: 'student' | 'coach';
  initialName?: string;
  initialPhone?: string;
  /** Runs once the code was right. `phone` is the full number, with +20. */
  onVerified: (person: { fullName: string; phone: string }) => void;
}

/** The first step of both registrations: name, phone number and the texted code. */
export function usePhoneRegistration({ isRtl, role, initialName = '', initialPhone = '', onVerified }: Options) {
  const [step, setStep] = useState<'details' | 'code'>('details');
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone.replace(/^\+?20\s*/, '').replace(/\D/g, ''));
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const { setCode, codeWasSent, enterTestCode, ...sent } = usePhoneCode(step === 'code');
  const words = (checked: { errorEn?: string; errorAr?: string }) => (isRtl ? checked.errorAr : checked.errorEn) ?? null;

  const sendCode = async () => {
    setDetailsError(null);
    const name = validateEgyptianPersonName(fullName, role);
    if (!name.valid) { setDetailsError(words(name)); return; }
    const number = normalizeEgyptianMobile(phone);
    if (!number.valid) { setDetailsError(words(number)); return; }
    setIsSending(true);
    try {
      const res = await ApiService.sendSmsOtp(number.e164, { intentRole: role, flow: 'register' });
      setIsSending(false);
      if (!res.success) { setDetailsError((isRtl && res.errorAr) || res.error || res.message || translate('register.sendFailed')); return; }
      setFullName(name.value);
      codeWasSent(res, number.carrier);
      setCodeError(null);
      setStep('code');
    } catch (e: any) {
      setIsSending(false);
      setDetailsError(e?.message || 'SMS Gateway error');
    }
  };

  const verify = async () => {
    const code = validateOtpCode(sent.code.join(''));
    if (!code.valid) { setCodeError(words(code)); return; }
    const number = normalizeEgyptianMobile(phone);
    if (!number.valid) { setCodeError(words(number)); return; }
    setIsVerifying(true);
    setCodeError(null);
    try {
      const res = await ApiService.verifySmsOtp(number.e164, code.value);
      setIsVerifying(false);
      if (res.success || res.verified) onVerified({ fullName, phone: number.e164 });
      else setCodeError((isRtl && res.errorAr) || res.error || translate('signIn.wrongCode'));
    } catch (e: any) {
      setIsVerifying(false);
      setCodeError(e?.message || translate('register.verifyFailed'));
    }
  };

  const number = normalizeEgyptianMobile(phone);
  return {
    ...sent, step, fullName, phone, detailsError, codeError, isSending, isVerifying, sendCode, verify,
    /** The number as the person should read it, also while it is not complete. */
    phoneText: number.valid ? number.e164 : `+20 ${toAsciiDigits(phone).replace(/\D/g, '')}`.trim(),
    changeName: (value: string) => { setFullName(value); setDetailsError(null); },
    changePhone: (value: string) => { setPhone(value); setDetailsError(null); },
    changeCode: (digits: string[]) => { setCode(digits); setCodeError(null); },
    fillTestCode: () => { enterTestCode(); setCodeError(null); },
    clearDetailsError: () => setDetailsError(null),
    editDetails: () => setStep('details'),
  };
}
export type PhoneRegistration = ReturnType<typeof usePhoneRegistration>;
