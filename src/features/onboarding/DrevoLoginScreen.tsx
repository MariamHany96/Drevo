import React, { useEffect, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import {
  normalizeEgyptianMobile,
  toAsciiDigits,
  validateOtpCode,
} from '@core/validation/egyptianValidation';
import { DrevoLogo } from '@shared/ui';
import { isNativePlatform, triggerHaptic } from '@platform/nativeBridge';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
import markWhiteImg from '@assets/drevo/markWhite.png';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Globe,
  RotateCcw,
  Send,
  Smartphone,
  UserPlus,
} from 'lucide-react';

interface DrevoLoginScreenProps {
  onBack: () => void;
  onCreateNewAccount: () => void;
  onContinueAsGuest: () => void;
  onSuccess: (role: 'student' | 'instructor') => void;
}

export const DrevoLoginScreen: React.FC<DrevoLoginScreenProps> = ({
  onBack,
  onCreateNewAccount,
  onContinueAsGuest,
  onSuccess,
}) => {
  const {
    language,
    setLanguage,
    isRtl,
    loginStudentByPhone,
    loginInstructorByPhone,
  } = useApp();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [timerSeconds, setTimerSeconds] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notFoundPrompt, setNotFoundPrompt] = useState(false);
  const [detectedCarrier, setDetectedCarrier] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'live_gateway' | 'sandbox' | ''>('');
  const [serverOtp, setServerOtp] = useState('');

  useEffect(() => {
    if (step !== 'otp' || timerSeconds <= 0) {
      if (step === 'otp' && timerSeconds === 0) setCanResend(true);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step, timerSeconds]);

  const handleSendOtp = async (overrideDigits?: string) => {
    const phoneCheck = normalizeEgyptianMobile(overrideDigits ?? phoneNumber);
    if (!phoneCheck.valid) {
      setErrorMsg(
        isRtl
          ? phoneCheck.errorAr || 'يرجى إدخال رقم هاتف محمول مصري صحيح'
          : phoneCheck.errorEn || 'Please enter a valid Egyptian mobile number (e.g. 01012345678)'
      );
      return;
    }

    setErrorMsg(null);
    setNotFoundPrompt(false);
    setIsSending(true);
    try {
      const res = await ApiService.sendSmsOtp(phoneCheck.e164, { flow: 'login' });
      setIsSending(false);
      if (!res.success) {
        setErrorMsg(
          isRtl
            ? res.errorAr || res.error || res.message || 'تعذر إرسال رمز التحقق'
            : res.error || res.message || 'Could not dispatch verification SMS'
        );
        return;
      }
      setStep('otp');
      setTimerSeconds(45);
      setCanResend(false);
      setDetectedCarrier(res.carrier || phoneCheck.carrier || '');
      setDeliveryMode(res.deliveryMode || '');
      setServerOtp(res.deliveryMode === 'sandbox' && res.testOtpCode ? res.testOtpCode : '');
      setOtpDigits(['', '', '', '', '', '']);
    } catch (e: any) {
      setIsSending(false);
      setErrorMsg(
        e?.message || (isRtl ? 'حدث خطأ في خدمة الرسائل' : 'SMS Gateway error')
      );
    }
  };

  const handleDigitChange = (index: number, val: string) => {
    const char = toAsciiDigits(val).replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = char;
    setOtpDigits(next);
    if (char && index < 5) {
      document.getElementById(`login-otp-input-${index + 1}`)?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      document.getElementById(`login-otp-input-${index - 1}`)?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = toAsciiDigits(e.clipboardData.getData('text')).replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((c, idx) => {
      if (idx < 6) next[idx] = c;
    });
    setOtpDigits(next);
    document.getElementById(`login-otp-input-${Math.min(pasted.length, 5)}`)?.focus();
  };

  const handleVerifyAndSignIn = async () => {
    const otpCheck = validateOtpCode(otpDigits.join(''));
    if (!otpCheck.valid) {
      setErrorMsg(
        isRtl
          ? otpCheck.errorAr || 'أدخل رمز التحقق المكون من ٦ أرقام'
          : otpCheck.errorEn || 'Enter the full 6-digit verification code'
      );
      return;
    }

    const phoneCheck = normalizeEgyptianMobile(phoneNumber);
    if (!phoneCheck.valid) {
      setErrorMsg(
        isRtl ? phoneCheck.errorAr || 'رقم الموبايل غير صحيح' : phoneCheck.errorEn || 'Invalid Egyptian mobile number'
      );
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);
    setNotFoundPrompt(false);

    try {
      const otpRes = await ApiService.verifySmsOtp(phoneCheck.e164, otpCheck.value);
      if (!otpRes.success && !otpRes.verified) {
        setIsVerifying(false);
        setErrorMsg(
          isRtl
            ? otpRes.errorAr || otpRes.error || 'رمز التحقق غير صحيح'
            : otpRes.error || 'Invalid verification code'
        );
        return;
      }

      // Sign in seamlessly by phone regardless of whether the account is Student or Coach
      const studentRes = await loginStudentByPhone(phoneCheck.e164);
      if (studentRes.success) {
        setIsVerifying(false);
        triggerHaptic('success');
        onSuccess('student');
        return;
      }

      const coachRes = await loginInstructorByPhone(phoneCheck.e164);
      setIsVerifying(false);
      if (coachRes.success) {
        triggerHaptic('success');
        onSuccess('instructor');
        return;
      }

      setNotFoundPrompt(true);
      setErrorMsg(
        isRtl
          ? 'لا يوجد حساب دريفو مسجل بهذا الرقم بعد. يمكنك إنشاء حساب جديد الآن.'
          : 'No Drevo account matches this phone number yet. You can create a new account now.'
      );
    } catch (e: any) {
      setIsVerifying(false);
      setErrorMsg(
        e?.message || (isRtl ? 'فشل تسجيل الدخول' : 'Login failed')
      );
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="yd-push min-h-screen w-full bg-[#F6F7FA] flex flex-col">
      {/* Drevo Cobalt Auth Header with Wave Paths & Mark Watermark */}
      <div className="yd-authhead text-white px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[92px] relative rounded-b-[32px] overflow-hidden shrink-0 min-h-[300px] flex flex-col gap-[22px]">
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 390 300"
          preserveAspectRatio="none"
          fill="none"
        >
          <path d="M-40 250C80 190 220 170 430 120V320H-40Z" fill="#FFFFFF" fillOpacity=".07" />
          <path d="M-40 110C90 70 240 40 430 -20V-40H-40Z" fill="#001E8C" fillOpacity=".22" />
          <path d="M250 -20C300 80 360 170 440 240" stroke="#FFFFFF" strokeOpacity=".35" strokeWidth="1.2" />
        </svg>
        <img
          aria-hidden="true"
          src={markWhiteImg}
          alt=""
          className="pointer-events-none absolute top-[116px] -end-[10px] w-[120px] h-auto opacity-[0.14]"
        />

        <div className="relative z-10 max-w-lg mx-auto w-full flex flex-col gap-[22px]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={step === 'otp' ? () => setStep('phone') : onBack}
              aria-label={isRtl ? 'رجوع' : 'Back'}
              className="yd-press w-11 h-11 rounded-[14px] bg-white/12 hover:bg-white/22 border border-white/40 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-[22px] h-[22px] yd-flip" />
            </button>

            <DrevoLogo variant="light" size="md" />

            <span className="flex-1" />

            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
              aria-label={isRtl ? 'تغيير اللغة' : 'Switch language'}
              className="yd-press h-11 px-[14px] rounded-[22px] bg-white/12 hover:bg-white/22 border border-white/50 text-[14px] font-bold flex items-center gap-[6px] cursor-pointer shrink-0"
            >
              <Globe className="w-[18px] h-[18px]" />
              <span>{language === 'en' ? 'عربي' : 'English'}</span>
            </button>
          </div>

          <div className="flex flex-col gap-2 max-w-[300px]">
            <h1 className="m-0 text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-white">
              {step === 'phone'
                ? isRtl
                  ? 'أهلاً بعودتك'
                  : 'Welcome back'
                : isRtl
                ? 'تأكيد رقم الموبايل'
                : 'Verify your number'}
            </h1>
            <p className="m-0 text-[15px] leading-[22px] font-medium text-[#DCE4FF]">
              {step === 'phone'
                ? isRtl
                  ? 'سجّل دخولك برقم موبايلك، وهنبعتلك كود من ٦ أرقام.'
                  : 'Sign in with your mobile number. We will text you a 6-digit code.'
                : isRtl
                ? `تم إرسال الكود المكوّن من ٦ أرقام إلى +20 ${phoneNumber}`
                : `We dispatched a 6-digit SMS code to +20 ${phoneNumber}`}
            </p>
          </div>
        </div>
      </div>

      {/* Overlapping Form Sheet (-mt-16) */}
      <div className="flex-1 -mt-16 px-5 pb-8 flex flex-col justify-between max-w-lg mx-auto w-full relative z-10">
        <div className="bg-white rounded-[24px] p-6 yd-card-shadow space-y-[18px]">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-[#FDECEA] border border-[#F5C2BE] text-[#B42318] text-xs space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-semibold leading-snug">{errorMsg}</span>
              </div>
              {notFoundPrompt && (
                <button
                  type="button"
                  onClick={onCreateNewAccount}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#B42318]/25 text-[#B42318] font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-rose-50 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>
                    {isRtl ? 'إنشاء حساب دريفو جديد الآن' : 'Create a new Drevo account'}
                  </span>
                </button>
              )}
            </div>
          )}

          {step === 'phone' ? (
            <>
              <div>
                <label className="block text-[14px] leading-[20px] font-bold text-[#0A1230] mb-2">
                  {isRtl ? 'رقم الموبايل' : 'Mobile number'}
                </label>
                <div dir="ltr" className="flex items-center gap-2 w-full min-w-0">
                  <div className="h-[52px] px-3.5 sm:px-4 rounded-xl bg-[#F0F2F7] border border-[#E4E7EF] text-sm font-mono font-bold text-[#0A1230] flex items-center gap-1.5 shrink-0">
                    <span className="text-[#5F6582]">EG</span>
                    <span>+20</span>
                  </div>
                  <input
                    data-testid="login-phone-input"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    dir="ltr"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 11));
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="01012345678"
                    maxLength={11}
                    className="flex-1 min-w-0 w-full box-border h-[52px] px-3.5 sm:px-4 rounded-xl bg-white border border-[#C9CEDB] text-[16px] font-mono tabular-nums text-[#0A1230] placeholder:text-[#5F6582]/60 focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                  />
                </div>
              </div>

              <button
                type="button"
                data-testid="login-send-otp-btn"
                disabled={isSending}
                onClick={() => handleSendOtp()}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] dm-press text-center leading-snug break-words"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>
                  {isSending
                    ? isRtl
                      ? 'جارٍ إرسال الرمز...'
                      : 'Sending code...'
                    : isRtl
                    ? 'إرسال رمز الدخول (رسالة نصية)'
                    : 'Send login code'}
                </span>
              </button>
            </>
          ) : (
            <div className="space-y-4">
              {/* Live SMS or Sandbox autofill banner */}
              {deliveryMode === 'live_gateway' ? (
                <div className="p-3.5 rounded-2xl bg-[#0B7A4B] text-white text-xs flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">
                      {detectedCarrier || (isRtl ? 'شبكة المحمول' : 'Mobile Carrier')} ·{' '}
                      {isRtl ? 'رسالة فورية' : 'LIVE SMS'}
                    </span>
                    <span className="text-white/90 text-[11px]">
                      {isRtl
                        ? 'تم إرسال رسالة نصية برمز التحقق إلى هاتفك.'
                        : 'A live SMS verification code was sent to your phone.'}
                    </span>
                  </div>
                </div>
              ) : serverOtp ? (
                <div
                  data-testid="login-server-otp-display"
                  className="p-3.5 rounded-2xl bg-[#0A1230] text-white text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] text-white/65 block">
                      {detectedCarrier || (isRtl ? 'وضع التجربة (رسالة نصية)' : 'SMS Sandbox')}
                    </span>
                    <span className="text-xs">
                      {isRtl ? 'رمز التجربة: ' : 'Test OTP: '}
                      <strong dir="ltr" className="font-mono text-[#FFB547] font-extrabold">
                        {serverOtp}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="login-autofill-otp-btn"
                    onClick={() => {
                      const chars = serverOtp.replace(/\D/g, '').slice(0, 6).split('');
                      while (chars.length < 6) chars.push('');
                      setOtpDigits(chars);
                      setErrorMsg(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#FFB547] text-[#0A1230] font-extrabold text-[11px] shrink-0 cursor-pointer dm-press"
                  >
                    {isRtl ? 'تعبئة الرمز' : 'Use Code'}
                  </button>
                </div>
              ) : null}

              <div dir="ltr" className="flex justify-center gap-2.5 py-3">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`login-otp-input-${idx}`}
                    data-testid={`login-otp-digit-${idx}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    onPaste={handlePaste}
                    className="w-12 h-14 text-center font-mono tabular-nums font-black text-2xl bg-[#F6F7FA] border border-[#C9CEDB] rounded-xl text-[#0044FC] focus:bg-white focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-[#5F6582]">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="underline hover:text-[#0A1230] cursor-pointer"
                >
                  {isRtl ? 'تغيير الرقم' : 'Change number'}
                </button>
                {canResend ? (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    className="font-bold text-[#0044FC] flex items-center gap-1 cursor-pointer dm-press"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'إعادة الإرسال' : 'Resend code'}</span>
                  </button>
                ) : (
                  <span className="font-mono tabular-nums">
                    {isRtl ? `إعادة الإرسال بعد ${timerSeconds} ث` : `Resend in ${timerSeconds}s`}
                  </span>
                )}
              </div>

              <button
                type="button"
                data-testid="login-verify-btn"
                disabled={isVerifying}
                onClick={handleVerifyAndSignIn}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_-8px_rgba(0,68,252,0.45)] dm-press text-center leading-snug break-words"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {isVerifying
                    ? isRtl
                      ? 'جارٍ الدخول...'
                      : 'Signing in...'
                    : isRtl
                    ? 'تأكيد ودخول الحساب'
                    : 'Verify & Sign in'}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="pt-6 text-center space-y-2.5">
          <p className="text-[15px] leading-[22px] font-medium text-[#3D4466]">
            {isRtl ? 'جديد على دريفو؟ ' : 'New to Drevo? '}
            <button
              type="button"
              onClick={onCreateNewAccount}
              className="text-[15px] font-bold text-[#0044FC] hover:text-[#0030B8] cursor-pointer bg-transparent border-0 px-1"
            >
              {isRtl ? 'أنشئ حساب' : 'Create an account'}
            </button>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-testid="login-guest-btn"
              onClick={onContinueAsGuest}
              className="py-2 px-4 text-[14px] leading-[20px] font-semibold text-[#5F6582] hover:text-[#0A1230] cursor-pointer transition-colors"
            >
              {isRtl ? 'تصفح كزائر' : 'Browse as a guest'}
            </button>
            {!isNativePlatform() && <PWAInstallButton variant="pill" />}
          </div>
        </div>
      </div>
    </div>
  );
};
