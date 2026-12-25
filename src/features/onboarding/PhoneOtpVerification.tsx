import React, { useState, useEffect } from 'react';
import { Smartphone, CheckCircle2, RotateCcw, Send } from 'lucide-react';
import { ApiService } from '@core/api/apiService';

interface PhoneOtpVerificationProps {
  initialPhone?: string;
  userType: 'student' | 'instructor';
  language: 'en' | 'ar';
  onVerified: (verifiedPhone: string) => void;
  onBack?: () => void;
}

export const PhoneOtpVerification: React.FC<PhoneOtpVerificationProps> = ({
  initialPhone = '',
  language,
  onVerified,
  onBack,
}) => {
  const isRtl = language === 'ar';
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [carrierPrefix] = useState('+20');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState( ['', '', '', '', '', '']);
  const [timerSeconds, setTimerSeconds] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [detectedCarrier, setDetectedCarrier] = useState('');
  const [smsProvider, setSmsProvider] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'live_gateway' | 'sandbox' | ''>('');
  const [serverDispatchedOtp, setServerDispatchedOtp] = useState('');

  // Timer countdown
  useEffect(() => {
    let interval: any = null;
    if (otpSent && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [otpSent, timerSeconds]);

  const handleSendOtp = async () => {
    if (!phoneNumber || phoneNumber.length < 9) {
      setErrorMsg(
        isRtl
          ? 'يرجى إدخال رقم هاتف محمول مصري صحيح مكون من ١٠ أو ١١ رقماً'
          : 'Please enter a valid Egyptian mobile number (e.g. 10xxxxxxxx)'
      );
      return;
    }
    setErrorMsg('');
    setIsSending(true);

    try {
      const res = await ApiService.sendSmsOtp(`${carrierPrefix}${phoneNumber}`);
      setIsSending(false);
      if (!res.success) {
        setErrorMsg(
          isRtl
            ? res.errorAr || res.error || res.message || 'تعذر إرسال رسالة التحقق'
            : res.error || res.message || 'SMS Gateway error'
        );
        return;
      }

      setOtpSent(true);
      setTimerSeconds(45);
      setCanResend(false);

      if (res.carrier) setDetectedCarrier(res.carrier);
      if (res.provider) setSmsProvider(res.provider);
      if (res.deliveryMode) setDeliveryMode(res.deliveryMode);

      if (res.deliveryMode === 'sandbox' && res.testOtpCode) {
        setServerDispatchedOtp(res.testOtpCode);
      } else {
        setServerDispatchedOtp('');
        setOtpDigits(['', '', '', '', '', '']);
      }
    } catch (e: any) {
      setIsSending(false);
      setErrorMsg(
        e.message || (isRtl ? 'حدث خطأ في بوابة الرسائل' : 'SMS Gateway error')
      );
    }
  };

  const handleDigitChange = (index: number, val: string) => {
    if (val.length > 1) {
      val = val.slice(-1);
    }
    const newDigits = [...otpDigits];
    newDigits[index] = val;
    setOtpDigits(newDigits);

    // Auto-advance focus if digit entered
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const newDigits = [...otpDigits];
    pasted.split('').forEach((ch, idx) => {
      if (idx < 6) newDigits[idx] = ch;
    });
    setOtpDigits(newDigits);
    const nextIdx = Math.min(pasted.length, 5);
    document.getElementById(`otp-input-${nextIdx}`)?.focus();
  };

  const handleVerifyOtp = async () => {
    const enteredCode = otpDigits.join('');
    if (enteredCode.length < 6) {
      setErrorMsg(isRtl ? 'يرجى إدخال رمز التحقق المكون من ٦ أرقام' : 'Please enter the complete 6-digit code');
      return;
    }
    setIsVerifying(true);
    setErrorMsg('');

    try {
      const res = await ApiService.verifySmsOtp(`${carrierPrefix}${phoneNumber}`, enteredCode);
      setIsVerifying(false);

      if (res.success || res.verified) {
        onVerified(`${carrierPrefix} ${phoneNumber}`);
      } else {
        setErrorMsg(
          isRtl
            ? res.errorAr || res.error || 'كود التحقق غير صحيح'
            : res.error || 'Invalid verification code'
        );
      }
    } catch (e: any) {
      setIsVerifying(false);
      setErrorMsg(
        e.message || (isRtl ? 'تعذر التحقق من الرمز' : 'Verification failed')
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Title & Context */}
      <div>
        <h3 className="text-[20px] leading-[26px] font-extrabold text-[#0A1230] tracking-[-0.015em]">
          {!otpSent
            ? isRtl
              ? 'رقم الموبايل'
              : 'Mobile number'
            : isRtl
            ? 'أدخل كود التحقق'
            : 'Enter verification code'}
        </h3>
        <p className="text-[13px] text-[#5F6582] mt-1 leading-relaxed">
          {!otpSent
            ? isRtl
              ? 'سنرسل لك كود تأكيد من ٦ أرقام عبر رسالة نصية'
              : "We'll send a 6-digit SMS code to verify your number"
            : isRtl
            ? `تم إرسال الكود إلى ${carrierPrefix} ${phoneNumber}`
            : `Code sent to ${carrierPrefix} ${phoneNumber}`}
        </p>
      </div>

      {!otpSent ? (
        /* Phone Input Screen */
        <div className="space-y-3.5" data-testid="phone-input-container">
          <div>
            <label className="block text-[#0A1230] font-semibold text-[13px] mb-1.5">
              {isRtl ? 'رقم الموبايل' : 'Mobile number'}
            </label>
            <div dir="ltr" className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3.5 min-h-[52px] bg-[#F6F7FA] border-[1.5px] border-[#C9CEDB] rounded-[14px] text-[#0A1230] text-[13px] shrink-0 font-mono font-bold">
                <span className="text-[11px] text-[#5F6582]">EG</span>
                <span>+20</span>
              </div>
              <input
                data-testid="phone-input"
                type="tel"
                dir="ltr"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="10 1234 5678"
                maxLength={11}
                className="flex-1 min-w-0 min-h-[52px] px-4 bg-white border-[1.5px] border-[#C9CEDB] rounded-[14px] text-[#0A1230] font-mono tabular-nums text-[15px] placeholder:text-[#5F6582]/55 focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]/55 transition-all"
              />
            </div>
          </div>

          {errorMsg && (
            <p data-testid="phone-error-msg" className="text-xs text-[#B42318] font-semibold">
              {errorMsg}
            </p>
          )}

          <div className="pt-1 flex items-center gap-2">
            {onBack && (
              <button
                data-testid="phone-back-btn"
                type="button"
                onClick={onBack}
                className="min-h-[52px] px-4 rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] text-[#0A1230] text-[14px] font-bold border border-[#E4E7EF] transition-colors cursor-pointer yd-press"
              >
                {isRtl ? 'رجوع' : 'Back'}
              </button>
            )}
            <button
              data-testid="send-otp-btn"
              type="button"
              disabled={isSending}
              onClick={handleSendOtp}
              className="flex-1 min-h-[52px] px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press transition-colors cursor-pointer text-center leading-snug break-words"
            >
              {isSending ? (
                <span>{isRtl ? 'جاري الإرسال...' : 'Sending code...'}</span>
              ) : (
                <>
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'إرسال كود التحقق' : 'Send code'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* OTP Digit Input Screen */
        <div className="space-y-4" data-testid="otp-verify-container">
          {deliveryMode === 'live_gateway' ? (
            <div
              data-testid="live-sms-sent-banner"
              className="p-3.5 rounded-2xl bg-[#0B8A4E] text-white text-xs shadow-sm flex items-start gap-2.5"
            >
              <div className="w-7 h-7 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Smartphone className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] text-white/85">
                  <span className="font-bold">
                    {detectedCarrier || (isRtl ? 'شبكة المحمول' : 'Mobile Carrier')} · {smsProvider.toUpperCase()}
                  </span>
                  <span className="font-mono text-[10px]">
                    {isRtl ? 'رسالة فورية' : 'LIVE SMS'}
                  </span>
                </div>
                <p className="text-xs text-white/95 mt-0.5 leading-snug">
                  {isRtl
                    ? 'تم إرسال رسالة نصية فعلية برمز التحقق إلى هاتفك. أدخل الكود المكون من ٦ أرقام أدناه.'
                    : 'A live SMS verification code was dispatched to your phone. Enter the 6-digit code below.'}
                </p>
              </div>
            </div>
          ) : serverDispatchedOtp ? (
            <div
              data-testid="server-otp-display"
              className="p-3.5 rounded-2xl bg-[#0A1230] text-white text-xs shadow-md flex items-start gap-2.5 border border-[#19234D] dm-animate-in"
            >
              <div className="w-7 h-7 rounded-xl bg-[#0044FC] text-white flex items-center justify-center shrink-0 mt-0.5">
                <Smartphone className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] text-white/70">
                  <span className="font-bold text-white">
                    {detectedCarrier || (isRtl ? 'رسائل تجريبية' : 'SMS Sandbox')}
                  </span>
                  <span className="font-mono text-[10px]">{isRtl ? 'وضع التجربة' : 'Sandbox'}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1 flex-wrap">
                  <p className="text-xs text-white/90 leading-snug">
                    {isRtl ? `رمز تأكيد دريفو الخاص بك هو: ` : `Your Drevo verification code is: `}
                    <strong className="font-mono text-[#FFB547] font-extrabold text-sm tracking-wider px-1.5 py-0.5 bg-white/10 rounded">
                      {serverDispatchedOtp}
                    </strong>
                  </p>
                  <button
                    type="button"
                    data-testid="autofill-sandbox-otp-btn"
                    onClick={() => {
                      const chars = serverDispatchedOtp.replace(/\D/g, '').slice(0, 6).split('');
                      while (chars.length < 6) chars.push('');
                      setOtpDigits(chars);
                      setErrorMsg('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFB547] hover:bg-[#ffc46b] text-[#0A1230] font-extrabold text-[11px] shrink-0 transition-colors cursor-pointer"
                  >
                    {isRtl ? 'تعبئة الرمز التجريبي' : 'Use Test Code'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <div className="p-5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] text-center">
            <span className="text-xs text-[#5F6582] font-semibold block mb-3">
              {isRtl ? 'أدخل الرمز المكون من ٦ خانات:' : 'Enter 6-digit code:'}
            </span>
            <div dir="ltr" className="flex justify-center gap-2 sm:gap-2.5 my-2">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  id={`otp-input-${idx}`}
                  data-testid={`otp-digit-${idx}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="w-10 h-12 sm:w-12 sm:h-13 text-center font-mono tabular-nums font-extrabold text-lg sm:text-xl bg-white border border-[#C9CEDB] rounded-xl sm:rounded-2xl text-[#0044FC] focus:outline-none focus:border-[#0044FC] focus:ring-2 focus:ring-[#D6E0FF]"
                />
              ))}
            </div>
          </div>

          {/* Resend & Timer */}
          <div className="flex items-center justify-between text-xs text-[#5F6582] px-1">
            <button
              data-testid="change-phone-btn"
              type="button"
              onClick={() => setOtpSent(false)}
              className="text-[#5F6582] hover:text-[#0A1230] underline text-[11px] cursor-pointer"
            >
              {isRtl ? 'تغيير رقم الهاتف' : 'Change phone number'}
            </button>

            {canResend ? (
              <button
                data-testid="resend-otp-btn"
                type="button"
                onClick={handleSendOtp}
                className="text-[#0044FC] font-bold flex items-center gap-1 hover:underline text-[11px] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isRtl ? 'إعادة إرسال الرمز' : 'Resend Code'}</span>
              </button>
            ) : (
              <span className="font-mono tabular-nums text-[11px] text-[#5F6582]">
                {isRtl ? `إعادة الإرسال بعد ${timerSeconds} ثانية` : `Resend in ${timerSeconds}s`}
              </span>
            )}
          </div>

          {errorMsg && (
            <p data-testid="otp-error-msg" className="text-xs text-[#B42318] font-semibold text-center">
              {errorMsg}
            </p>
          )}

          {/* Verify CTA */}
          <div className="pt-2">
            <button
              data-testid="verify-otp-btn"
              type="button"
              disabled={isVerifying}
              onClick={handleVerifyOtp}
              className="w-full min-h-[52px] px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm dm-press transition-colors cursor-pointer text-center"
            >
              {isVerifying ? (
                <span>{isRtl ? 'جارِ التحقق...' : 'Verifying...'}</span>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>{isRtl ? 'تأكيد' : 'Verify'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
